import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { createVaultV2Service, PASSKEEP_V2_STORAGE_KEYS } from '../src/crypto/vault-v2-runtime.mjs';

function memoryStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
    has: key => data.has(key),
    raw: key => data.get(key)
  };
}
async function testKdf({ password, salt }) {
  const input = new TextEncoder().encode(password + ':' + Array.from(salt).join(','));
  return new Uint8Array(await webcrypto.subtle.digest('SHA-256', input));
}
const phrase = 'Une phrase maître longue et robuste 2026 !';
const sample = [{ id: 'a1', site: 'example.com', username: 'user', password: 'secret', custom: [] }];

test('runtime v2 crée, verrouille, déverrouille et persiste un coffre chiffré', async () => {
  const storage = memoryStorage();
  const service = createVaultV2Service({ storage, cryptoImpl: webcrypto, argon2id: testKdf });
  const created = await service.create(sample, phrase);
  assert.equal(service.hasV2Vault(), true);
  assert.equal(storage.getItem(PASSKEEP_V2_STORAGE_KEYS.VERSION_KEY), '2');
  assert.ok(created.recoveryCode.length === 64);
  const cloud = service.getCloudSnapshot();
  assert.deepEqual(Object.keys(cloud).sort(), ['appId', 'crypto', 'recoveryEnvelope', 'schema', 'vault']);
  service.lock();
  const opened = await service.unlock(phrase);
  assert.deepEqual(opened.records, sample);
  const updated = [...opened.records, { id: 'a2', site: 'example.net', username: 'u2', password: 'p2' }];
  await opened.save(updated);
  service.lock();
  assert.deepEqual((await service.unlock(phrase)).records, updated);
});

test('runtime v2 refuse un mauvais secret maître et restaure avec la clé de secours', async () => {
  const storage = memoryStorage();
  const service = createVaultV2Service({ storage, cryptoImpl: webcrypto, argon2id: testKdf });
  const { recoveryCode } = await service.create(sample, phrase);
  service.lock();
  await assert.rejects(() => service.unlock('mauvaise phrase maître 2026'), /operation|decrypt|authentication/i);
  const recovered = await service.recover(recoveryCode);
  assert.deepEqual(recovered.records, sample);
});


test('appliquer un snapshot Cloud V2 conserve exactement son ciphertext et sa révision locale', async () => {
  const source = memoryStorage();
  const sourceService = createVaultV2Service({ storage: source, cryptoImpl: webcrypto, argon2id: testKdf });
  await sourceService.create(sample, phrase);
  const target = memoryStorage({
    [PASSKEEP_V2_STORAGE_KEYS.LOCAL_KEY]: source.getItem(PASSKEEP_V2_STORAGE_KEYS.LOCAL_KEY),
    [PASSKEEP_V2_STORAGE_KEYS.CLOUD_KEY]: source.getItem(PASSKEEP_V2_STORAGE_KEYS.CLOUD_KEY),
    [PASSKEEP_V2_STORAGE_KEYS.VERSION_KEY]: '2'
  });
  const targetService = createVaultV2Service({ storage: target, cryptoImpl: webcrypto, argon2id: testKdf });
  await targetService.unlock(phrase);
  const updatedRecords = [...sample, { id: 'cloud-new', site: 'Cloud Example', username: 'user2', password: 'secret2' }];
  await sourceService.saveRecords(updatedRecords);
  const remoteSnapshot = sourceService.getCloudSnapshot();
  assert.deepEqual(await targetService.applyCloudSnapshot(remoteSnapshot), updatedRecords);
  assert.deepEqual(targetService.getCloudSnapshot(), remoteSnapshot, 'remote ciphertext and envelope are preserved byte-for-byte');
  assert.deepEqual(await targetService.openCloudSnapshot(remoteSnapshot), updatedRecords);
});

test('rotation du secret maître, rotation de secours et restauration Cloud v2 sur un appareil vierge', async () => {
  const source = memoryStorage();
  const service = createVaultV2Service({ storage: source, cryptoImpl: webcrypto, argon2id: testKdf });
  const created = await service.create(sample, phrase);
  await service.changeMasterPassword('Une nouvelle phrase maître robuste 2026 !');
  service.lock();
  await assert.rejects(() => service.unlock(phrase));
  assert.deepEqual((await service.unlock('Une nouvelle phrase maître robuste 2026 !')).records, sample);
  const newRecoveryCode = await service.rotateRecoveryKey();
  service.lock();
  await assert.rejects(() => service.recover(created.recoveryCode));
  assert.deepEqual((await service.recover(newRecoveryCode)).records, sample);

  const cloudSnapshot = service.getCloudSnapshot();
  assert.deepEqual(await service.openCloudSnapshot(cloudSnapshot), sample, 'an unlocked device can decrypt its shared V2 Cloud snapshot');
  const target = memoryStorage();
  const targetService = createVaultV2Service({ storage: target, cryptoImpl: webcrypto, argon2id: testKdf });
  const restored = await targetService.restoreFromCloud(
    cloudSnapshot, newRecoveryCode, 'Secret maître du nouvel appareil 2026 !'
  );
  assert.deepEqual(restored.records, sample);
  targetService.lock();
  assert.deepEqual((await targetService.unlock('Secret maître du nouvel appareil 2026 !')).records, sample);
});


test('une rotation de clé de secours Cloud est adoptée sur un autre appareil sans remplacer ses données locales', async () => {
  const source = memoryStorage();
  const sourceService = createVaultV2Service({ storage: source, cryptoImpl: webcrypto, argon2id: testKdf });
  await sourceService.create(sample, phrase);
  const target = memoryStorage({
    [PASSKEEP_V2_STORAGE_KEYS.LOCAL_KEY]: source.getItem(PASSKEEP_V2_STORAGE_KEYS.LOCAL_KEY),
    [PASSKEEP_V2_STORAGE_KEYS.CLOUD_KEY]: source.getItem(PASSKEEP_V2_STORAGE_KEYS.CLOUD_KEY),
    [PASSKEEP_V2_STORAGE_KEYS.VERSION_KEY]: '2'
  });
  const targetService = createVaultV2Service({ storage: target, cryptoImpl: webcrypto, argon2id: testKdf });
  assert.deepEqual((await targetService.unlock(phrase)).records, sample);
  const newRecoveryCode = await sourceService.rotateRecoveryKey();
  const remoteSnapshot = sourceService.getCloudSnapshot();
  assert.equal(await targetService.adoptCloudRecoveryEnvelope(remoteSnapshot, newRecoveryCode), true);
  assert.deepEqual(await targetService.openCloudSnapshot(remoteSnapshot), sample);
  assert.deepEqual((await targetService.unlock(phrase)).records, sample);
  const nextCode = await targetService.rotateRecoveryKey();
  targetService.lock();
  await assert.rejects(() => targetService.recover(newRecoveryCode));
  assert.deepEqual((await targetService.recover(nextCode)).records, sample);
});

test('une écriture locale partielle est annulée sans perdre le coffre précédent', async () => {
  const storage = memoryStorage();
  const service = createVaultV2Service({ storage, cryptoImpl: webcrypto, argon2id: testKdf });
  await service.create(sample, phrase);
  const beforeLocal = storage.getItem(PASSKEEP_V2_STORAGE_KEYS.LOCAL_KEY);
  const beforeCloud = storage.getItem(PASSKEEP_V2_STORAGE_KEYS.CLOUD_KEY);
  const originalSet = storage.setItem;
  let failOnce = true;
  storage.setItem = (key, value) => {
    if (key === PASSKEEP_V2_STORAGE_KEYS.LOCAL_KEY && failOnce) {
      failOnce = false;
      throw new Error('Quota de stockage simulé');
    }
    originalSet(key, value);
  };
  await assert.rejects(() => service.saveRecords([...sample, { id: 'failed', site: 'failure', password: 'never-written' }]), /Quota de stockage simulé/);
  storage.setItem = originalSet;
  assert.equal(storage.getItem(PASSKEEP_V2_STORAGE_KEYS.LOCAL_KEY), beforeLocal);
  assert.equal(storage.getItem(PASSKEEP_V2_STORAGE_KEYS.CLOUD_KEY), beforeCloud);
  service.lock();
  assert.deepEqual((await service.unlock(phrase)).records, sample);
});

test('migration exige une sauvegarde v1 vérifiée et conserve les anciennes données', async () => {
  const storage = memoryStorage({ passkeep_vault: '{"legacy":"ciphertext"}', passkeep_auth: 'legacy' });
  const service = createVaultV2Service({ storage, cryptoImpl: webcrypto, argon2id: testKdf });
  await assert.rejects(() => service.migrateUnlockedV1({
    records: sample, masterPassword: phrase, encryptedV1Backup: null, verifyBackup: async () => true
  }), /sauvegarde chiffrée v1 (est )?obligatoire/i);
  const result = await service.migrateUnlockedV1({
    records: sample,
    masterPassword: phrase,
    encryptedV1Backup: { encrypted: true, bytes: 'backup' },
    verifyBackup: async backup => backup.encrypted === true
  });
  assert.equal(result.legacyBackupPreserved, true);
  assert.equal(storage.getItem('passkeep_vault'), '{"legacy":"ciphertext"}');
  assert.equal(storage.getItem('passkeep_auth'), 'legacy');
  assert.equal(service.hasV2Vault(), true);
});


test('sauvegarde locale v2 exportée chiffrée, inspectée et restaurée sans secret en clair', async () => {
  const source = memoryStorage();
  const sourceService = createVaultV2Service({ storage: source, cryptoImpl: webcrypto, argon2id: testKdf });
  await sourceService.create(sample, phrase);
  const backup = sourceService.exportEncryptedBackup();
  assert.equal(backup.kind, 'PasskeepBackupV2');
  assert.equal(backup.version, 2);
  assert.ok(!JSON.stringify(backup).includes('"password":"secret"'));
  const target = memoryStorage();
  const targetService = createVaultV2Service({ storage: target, cryptoImpl: webcrypto, argon2id: testKdf });
  assert.deepEqual(await targetService.inspectEncryptedBackup(backup, phrase), sample);
  await assert.rejects(() => targetService.restoreEncryptedBackup(backup, 'mauvaise phrase maître 2026'));
  assert.equal(targetService.hasV2Vault(), false, 'A failed restore must not write a vault');
  assert.deepEqual(await targetService.restoreEncryptedBackup(backup, phrase), sample);
  targetService.lock();
  assert.deepEqual((await targetService.unlock(phrase)).records, sample);
});

test('une sauvegarde v2 altérée est refusée sans modifier le coffre local existant', async () => {
  const storage = memoryStorage();
  const service = createVaultV2Service({ storage, cryptoImpl: webcrypto, argon2id: testKdf });
  await service.create(sample, phrase);
  const before = storage.getItem(PASSKEEP_V2_STORAGE_KEYS.LOCAL_KEY);
  const backup = service.exportEncryptedBackup();
  backup.state.vault.ciphertext = 'tampered';
  await assert.rejects(() => service.restoreEncryptedBackup(backup, phrase));
  assert.equal(storage.getItem(PASSKEEP_V2_STORAGE_KEYS.LOCAL_KEY), before);
});
