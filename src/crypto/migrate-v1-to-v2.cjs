'use strict';
const {
  KDF_POLICY, deriveMasterWrappingKey, createVaultKeyMaterial,
  encryptVault, wrapDek, createRecoveryKey, recoveryKeyToCode,
  importRecoveryKey, publicKdfMetadata
} = require('./vault-v2.js');
const { buildCloudSnapshotV2 } = require('../../cloud/snapshot-v2.js');

/**
 * Migrate an already-unlocked v1 vault. This function performs no storage writes.
 * The caller must preserve a verified encrypted v1 backup before committing localState.
 */
async function migrateUnlockedVaultV1ToV2({ records, masterPassword, argon2id, cryptoImpl = globalThis.crypto }) {
  if (!Array.isArray(records)) throw new Error('Le coffre déchiffré doit être une liste.');
  if (records.length > 100000) throw new Error('Le coffre dépasse la limite de migration.');
  const crypto = cryptoImpl;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const dek = await createVaultKeyMaterial(crypto);
  let recoveryRaw;
  let recoveryCode;
  try {
    const masterKey = await deriveMasterWrappingKey({
      password: masterPassword,
      salt,
      params: KDF_POLICY,
      argon2id,
      cryptoImpl: crypto
    });
    const masterEnvelope = await wrapDek(dek.raw, masterKey, 'master', crypto);
    recoveryRaw = createRecoveryKey(crypto);
    recoveryCode = recoveryKeyToCode(recoveryRaw);
    const recoveryKey = await crypto.subtle.importKey('raw', recoveryRaw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    const recoveryEnvelope = await wrapDek(dek.raw, recoveryKey, 'recovery', crypto);
    const encryptedVault = await encryptVault(records, dek.key, crypto);
    const localState = {
      version: 2,
      kdf: publicKdfMetadata(salt, KDF_POLICY),
      masterEnvelope,
      recoveryEnvelope,
      vault: encryptedVault
    };
    return {
      localState,
      cloudSnapshot: buildCloudSnapshotV2(encryptedVault, recoveryEnvelope),
      recoveryCode
    };
  } finally {
    dek.raw.fill(0);
    if (recoveryRaw) recoveryRaw.fill(0);
    salt.fill(0);
  }
}

module.exports = { migrateUnlockedVaultV1ToV2 };
