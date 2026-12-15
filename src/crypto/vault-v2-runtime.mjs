import {
  KDF_POLICY, deriveMasterWrappingKey, createVaultKeyMaterial,
  encryptVault, decryptVault, wrapDek, unwrapDek, unwrapDekRaw,
  createRecoveryKey, recoveryKeyToCode, importRecoveryKey,
  publicKdfMetadata, unb64
} from './vault-v2.mjs';
import { argon2idWasm } from './argon2id-wasm.mjs';
import { buildCloudSnapshotV2, validateCloudSnapshotV2 } from '../../cloud/snapshot-v2.mjs';

const LOCAL_KEY = 'passkeep_vault_v2';
const CLOUD_KEY = 'passkeep_cloud_snapshot_v2';
const PENDING_KEY = 'passkeep_vault_v2_pending';
const VERSION_KEY = 'passkeep_crypto_version';

function requireStorage(storage) {
  for (const method of ['getItem', 'setItem', 'removeItem']) {
    if (typeof storage?.[method] !== 'function') throw new Error('Stockage local compatible requis.');
  }
  return storage;
}
function json(value) { return JSON.stringify(value); }
function parseStored(storage, key) {
  const raw = storage.getItem(key);
  if (!raw) return null;
  const value = JSON.parse(raw);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Données locales Passkeep corrompues.');
  return value;
}
function canonical(value) { if (Array.isArray(value)) return value.map(canonical); if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])); return value; }
function sameRecords(a, b) { return json(canonical(a)) === json(canonical(b)); }
function kdfParamsOf(metadata) { const { salt, ...params } = metadata || {}; return params; }
function writeStateAtomically(store, next, snapshot) {
  const previousLocal = store.getItem(LOCAL_KEY), previousCloud = store.getItem(CLOUD_KEY), previousVersion = store.getItem(VERSION_KEY);
  store.setItem(PENDING_KEY, json(next));
  try {
    store.setItem(LOCAL_KEY, json(next));
    if (snapshot) store.setItem(CLOUD_KEY, json(snapshot));
    store.setItem(VERSION_KEY, '2');
    store.removeItem(PENDING_KEY);
  } catch (error) {
    try {
      if (previousLocal === null) store.removeItem(LOCAL_KEY); else store.setItem(LOCAL_KEY, previousLocal);
      if (previousCloud === null) store.removeItem(CLOUD_KEY); else store.setItem(CLOUD_KEY, previousCloud);
      if (previousVersion === null) store.removeItem(VERSION_KEY); else store.setItem(VERSION_KEY, previousVersion);
      store.removeItem(PENDING_KEY);
    } catch (rollbackError) {
      throw new Error('Échec d’écriture et de restauration atomique du coffre. Ne fermez pas l’application; exportez les données locales si elles restent accessibles.', { cause: error });
    }
    throw error;
  }
}

/**
 * Runtime orchestration for the v2 vault.
 * The v1 keys are intentionally never deleted by this service.
 */
export function createVaultV2Service({
  storage = globalThis.localStorage,
  cryptoImpl = globalThis.crypto,
  argon2id = argon2idWasm
} = {}) {
  const store = requireStorage(storage);
  let active = null;

  async function makeState(records, masterPassword) {
    if (!Array.isArray(records)) throw new Error('Le coffre doit être une liste d’accès.');
    if (records.length > 100000) throw new Error('Le coffre dépasse la limite autorisée.');
    const salt = cryptoImpl.getRandomValues(new Uint8Array(16));
    const material = await createVaultKeyMaterial(cryptoImpl);
    const recoveryRaw = createRecoveryKey(cryptoImpl);
    try {
      const masterKey = await deriveMasterWrappingKey({
        password: masterPassword, salt, params: KDF_POLICY, argon2id, cryptoImpl
      });
      const recoveryKey = await cryptoImpl.subtle.importKey(
        'raw', recoveryRaw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']
      );
      const [masterEnvelope, recoveryEnvelope, vault] = await Promise.all([
        wrapDek(material.raw, masterKey, 'master', cryptoImpl),
        wrapDek(material.raw, recoveryKey, 'recovery', cryptoImpl),
        encryptVault(records, material.key, cryptoImpl)
      ]);
      return {
        localState: {
          version: 2,
          kdf: publicKdfMetadata(salt, KDF_POLICY),
          masterEnvelope,
          recoveryEnvelope,
          vault
        },
        cloudSnapshot: buildCloudSnapshotV2(vault, recoveryEnvelope),
        recoveryCode: recoveryKeyToCode(recoveryRaw),
        dek: material.key,
        masterKey
      };
    } finally {
      material.raw.fill(0);
      recoveryRaw.fill(0);
      salt.fill(0);
    }
  }

  async function commitState(state, expectedRecords) {
    const serialized = json(state);
    store.setItem(PENDING_KEY, serialized);
    const staged = parseStored(store, PENDING_KEY);
    const checkRecords = await decryptVault(staged.vault, active.dek, cryptoImpl);
    if (!sameRecords(checkRecords, expectedRecords)) throw new Error('Contrôle après chiffrement échoué.');
    store.removeItem(PENDING_KEY);
    writeStateAtomically(store, staged, buildCloudSnapshotV2(staged.vault, staged.recoveryEnvelope));
  }

  async function create(records, masterPassword) {
    if (store.getItem(LOCAL_KEY)) throw new Error('Un coffre v2 existe déjà.');
    const built = await makeState(records, masterPassword);
    const previous = active;
    active = { dek: built.dek, masterPassword, masterKey: built.masterKey };
    try {
      await commitState(built.localState, records);
      return { recoveryCode: built.recoveryCode, cloudSnapshot: built.cloudSnapshot };
    } catch (error) {
      active = previous;
      store.removeItem(PENDING_KEY);
      throw error;
    }
  }

  async function migrateUnlockedV1({ records, masterPassword, encryptedV1Backup, verifyBackup }) {
    if (store.getItem(LOCAL_KEY)) throw new Error('Un coffre v2 existe déjà.');
    if (typeof verifyBackup !== 'function' || !(await verifyBackup(encryptedV1Backup))) {
      throw new Error('Migration annulée : sauvegarde chiffrée v1 non vérifiée.');
    }
    if (!encryptedV1Backup) throw new Error('Une sauvegarde chiffrée v1 est obligatoire avant migration.');
    const built = await makeState(records, masterPassword);
    const previous = active;
    active = { dek: built.dek, masterPassword, masterKey: built.masterKey };
    try {
      await commitState(built.localState, records);
      return { recoveryCode: built.recoveryCode, cloudSnapshot: built.cloudSnapshot, legacyBackupPreserved: true };
    } catch (error) {
      active = previous;
      store.removeItem(PENDING_KEY);
      throw error;
    }
  }

  async function unlock(masterPassword) {
    const state = parseStored(store, LOCAL_KEY);
    if (!state || state.version !== 2 || state.kdf?.name !== 'argon2id') {
      throw new Error('Aucun coffre v2 valide sur cet appareil.');
    }
    const key = await deriveMasterWrappingKey({
      password: masterPassword,
      salt: unb64(state.kdf.salt),
      params: kdfParamsOf(state.kdf),
      argon2id,
      cryptoImpl
    });
    const dek = await unwrapDek(state.masterEnvelope, key, cryptoImpl);
    const records = await decryptVault(state.vault, dek, cryptoImpl);
    active = { dek, masterPassword, masterKey: key };
    return { records, save: saveRecords, lock };
  }

  async function recover(recoveryCode, snapshot = null) {
    const state = parseStored(store, LOCAL_KEY);
    const cloud = snapshot || parseStored(store, CLOUD_KEY);
    const envelope = state?.recoveryEnvelope || cloud?.recoveryEnvelope;
    const vault = state?.vault || cloud?.vault;
    if (!envelope || !vault) throw new Error('Aucune enveloppe de secours v2 disponible.');
    const recoveryKey = await importRecoveryKey(recoveryCode, cryptoImpl);
    const dek = await unwrapDek(envelope, recoveryKey, cryptoImpl);
    const records = await decryptVault(vault, dek, cryptoImpl);
    active = { dek, masterPassword: null, recoveryKey };
    return { records, save: saveRecords, lock };
  }


  async function changeMasterPassword(newPassword) {
    if (!active?.dek) throw new Error('Coffre verrouillé.');
    const old = parseStored(store, LOCAL_KEY);
    const salt = cryptoImpl.getRandomValues(new Uint8Array(16));
    const masterKey = await deriveMasterWrappingKey({ password: newPassword, salt, params: KDF_POLICY, argon2id, cryptoImpl });
    let raw;
    if (active.masterKey) raw = await unwrapDekRaw(old.masterEnvelope, active.masterKey, cryptoImpl);
    else if (active.recoveryKey) raw = await unwrapDekRaw(old.recoveryEnvelope, active.recoveryKey, cryptoImpl);
    else throw new Error('Aucune clé de déverrouillage disponible pour changer le secret maître.');
    try {
      const masterEnvelope = await wrapDek(raw, masterKey, 'master', cryptoImpl);
      const next = { ...old, kdf: publicKdfMetadata(salt, KDF_POLICY), masterEnvelope };
      const verifyRaw = await unwrapDekRaw(masterEnvelope, masterKey, cryptoImpl);
      try { if (verifyRaw.length !== 32) throw new Error('Validation de la nouvelle enveloppe impossible.'); }
      finally { verifyRaw.fill(0); }
      writeStateAtomically(store, next, buildCloudSnapshotV2(next.vault, next.recoveryEnvelope));
      active.masterPassword = newPassword;
      active.masterKey = masterKey;
      return true;
    } finally { raw.fill(0); salt.fill(0); }
  }

  async function rotateRecoveryKey() {
    if (!active?.dek) throw new Error('Coffre verrouillé.');
    const old = parseStored(store, LOCAL_KEY);
    let raw;
    if (active.masterKey) raw = await unwrapDekRaw(old.masterEnvelope, active.masterKey, cryptoImpl);
    else if (active.recoveryKey) raw = await unwrapDekRaw(old.recoveryEnvelope, active.recoveryKey, cryptoImpl);
    else throw new Error('Aucune clé de déverrouillage disponible pour renouveler la clé de secours.');
    const recoveryRaw = createRecoveryKey(cryptoImpl);
    try {
      const recoveryKey = await cryptoImpl.subtle.importKey('raw', recoveryRaw, { name: 'AES-GCM' }, false, ['encrypt','decrypt']);
      const recoveryEnvelope = await wrapDek(raw, recoveryKey, 'recovery', cryptoImpl);
      const next = { ...old, recoveryEnvelope };
      writeStateAtomically(store, next, buildCloudSnapshotV2(next.vault, recoveryEnvelope));
      active.recoveryKey = recoveryKey;
      return recoveryKeyToCode(recoveryRaw);
    } finally { raw.fill(0); recoveryRaw.fill(0); }
  }

  async function applyCloudSnapshot(snapshot) {
    validateCloudSnapshotV2(snapshot);
    if (!active?.dek) throw new Error('Coffre verrouillé.');
    const old = parseStored(store, LOCAL_KEY);
    if (json(old.recoveryEnvelope) !== json(snapshot.recoveryEnvelope)) throw new Error('La clé de secours Cloud doit être vérifiée et adoptée avant cette restauration.');
    const records = await decryptVault(snapshot.vault, active.dek, cryptoImpl);
    if (!Array.isArray(records) || records.length > 100000) throw new Error('Le contenu du snapshot Cloud est invalide.');
    const next = { ...old, vault: snapshot.vault };
    writeStateAtomically(store, next, snapshot);
    return records;
  }

  async function adoptCloudRecoveryEnvelope(snapshot, recoveryCode) {
    validateCloudSnapshotV2(snapshot);
    if (!active?.dek) throw new Error('Coffre verrouillé.');
    const activeRecords = await decryptVault(snapshot.vault, active.dek, cryptoImpl);
    if (!Array.isArray(activeRecords) || activeRecords.length > 100000) throw new Error('Snapshot Cloud incompatible avec le coffre actif.');
    const recoveryKey = await importRecoveryKey(recoveryCode, cryptoImpl);
    const raw = await unwrapDekRaw(snapshot.recoveryEnvelope, recoveryKey, cryptoImpl);
    try {
      const candidateDek = await cryptoImpl.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
      const recoveryRecords = await decryptVault(snapshot.vault, candidateDek, cryptoImpl);
      if (!sameRecords(activeRecords, recoveryRecords)) throw new Error('La clé de secours ne correspond pas à la copie Cloud.');
      const old = parseStored(store, LOCAL_KEY);
      const next = { ...old, recoveryEnvelope: snapshot.recoveryEnvelope };
      const localSnapshot = buildCloudSnapshotV2(old.vault, next.recoveryEnvelope);
      writeStateAtomically(store, next, localSnapshot);
      active.recoveryKey = recoveryKey;
      return true;
    } finally { raw.fill(0); }
  }

  async function openCloudSnapshot(snapshot) {
    validateCloudSnapshotV2(snapshot);
    if (!active?.dek) throw new Error('Coffre verrouillé. Déverrouillez Passkeep avant de lire une copie Cloud.');
    const records = await decryptVault(snapshot.vault, active.dek, cryptoImpl);
    if (!Array.isArray(records) || records.length > 100000) throw new Error('Le contenu du snapshot Cloud est invalide.');
    return records;
  }

  async function restoreFromCloud(snapshot, recoveryCode, newMasterPassword = active?.masterPassword) {
    validateCloudSnapshotV2(snapshot);
    if (typeof newMasterPassword !== 'string' || newMasterPassword.length < 14 || newMasterPassword.length > 1024) throw new Error('Un secret maître de 14 caractères minimum est requis pour restaurer le Cloud.');
    const recoveryKey = await importRecoveryKey(recoveryCode, cryptoImpl);
    const raw = await unwrapDekRaw(snapshot.recoveryEnvelope, recoveryKey, cryptoImpl);
    const salt = cryptoImpl.getRandomValues(new Uint8Array(16));
    try {
      const masterKey = await deriveMasterWrappingKey({ password: newMasterPassword, salt, params: KDF_POLICY, argon2id, cryptoImpl });
      const masterEnvelope = await wrapDek(raw, masterKey, 'master', cryptoImpl);
      const localState = {
        version: 2, kdf: publicKdfMetadata(salt, KDF_POLICY), masterEnvelope,
        recoveryEnvelope: snapshot.recoveryEnvelope, vault: snapshot.vault
      };
      const dek = await cryptoImpl.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt','decrypt']);
      const records = await decryptVault(snapshot.vault, dek, cryptoImpl);
      writeStateAtomically(store, localState, snapshot);
      active = { dek, masterPassword: newMasterPassword, masterKey, recoveryKey };
      return { records, save: saveRecords, lock };
    } finally { raw.fill(0); salt.fill(0); }
  }

  async function saveRecords(records) {
    if (!active?.dek) throw new Error('Coffre verrouillé.');
    const old = parseStored(store, LOCAL_KEY);
    const vault = await encryptVault(records, active.dek, cryptoImpl);
    const next = { ...old, vault };
    const snapshot = buildCloudSnapshotV2(vault, next.recoveryEnvelope);
    writeStateAtomically(store, next, snapshot);
    return snapshot;
  }

  function exportEncryptedBackup() {
    const state = parseStored(store, LOCAL_KEY);
    if (!state || state.version !== 2) throw new Error('Aucun coffre v2 local à sauvegarder.');
    return { kind: 'PasskeepBackupV2', version: 2, createdAt: new Date().toISOString(), state };
  }
  async function openEncryptedBackup(backup, masterPassword) {
    if (!backup || backup.kind !== 'PasskeepBackupV2' || backup.version !== 2 || !backup.state || backup.state.version !== 2) throw new Error('Format de sauvegarde Passkeep v2 non reconnu.');
    const state = backup.state;
    if (state.kdf?.name !== 'argon2id' || !state.kdf.salt || !state.masterEnvelope || !state.recoveryEnvelope || !state.vault) throw new Error('Sauvegarde chiffrée v2 incomplète ou invalide.');
    if (typeof masterPassword !== 'string' || masterPassword.length < 14 || masterPassword.length > 1024) throw new Error('Saisissez le secret maître associé à cette sauvegarde (14 caractères minimum).');
    const masterKey = await deriveMasterWrappingKey({ password: masterPassword, salt: unb64(state.kdf.salt), params: kdfParamsOf(state.kdf), argon2id, cryptoImpl });
    const dek = await unwrapDek(state.masterEnvelope, masterKey, cryptoImpl);
    const records = await decryptVault(state.vault, dek, cryptoImpl);
    if (!Array.isArray(records) || records.length > 100000) throw new Error('Contenu de sauvegarde invalide.');
    return { state, masterKey, dek, records };
  }
  async function inspectEncryptedBackup(backup, masterPassword) {
    const opened = await openEncryptedBackup(backup, masterPassword);
    return opened.records;
  }
  async function restoreEncryptedBackup(backup, masterPassword) {
    const opened = await openEncryptedBackup(backup, masterPassword);
    writeStateAtomically(store, opened.state, buildCloudSnapshotV2(opened.state.vault, opened.state.recoveryEnvelope));
    active = { dek: opened.dek, masterPassword, masterKey: opened.masterKey };
    return opened.records;
  }
  function lock() { active = null; }
  function getCloudSnapshot() { return parseStored(store, CLOUD_KEY); }
  function hasV2Vault() { return !!store.getItem(LOCAL_KEY); }

  return Object.freeze({ create, migrateUnlockedV1, unlock, recover, openCloudSnapshot, applyCloudSnapshot, adoptCloudRecoveryEnvelope, restoreFromCloud, exportEncryptedBackup, inspectEncryptedBackup, restoreEncryptedBackup, changeMasterPassword, rotateRecoveryKey, lock, saveRecords, getCloudSnapshot, hasV2Vault });
}

export const PASSKEEP_V2_STORAGE_KEYS = Object.freeze({ LOCAL_KEY, CLOUD_KEY, PENDING_KEY, VERSION_KEY });
