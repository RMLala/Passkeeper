'use strict';
const TOP = ['schema','appId','crypto','vault','recoveryEnvelope'];
const CRYPTO = ['cipher','version'];
const VAULT = ['version','cipher','iv','ciphertext'];
const RECOVERY = ['version','cipher','purpose','iv','ciphertext'];
function exactKeys(value, allowed) { return value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).sort().join('|') === [...allowed].sort().join('|'); }
function buildCloudSnapshotV2(v, recoveryEnvelope) {
  if (v?.version !== 2 || v?.cipher !== 'AES-256-GCM' || typeof v.iv !== 'string' || typeof v.ciphertext !== 'string' || !v.iv || !v.ciphertext) throw Error('Coffre chiffré v2 invalide.');
  if (recoveryEnvelope?.version !== 2 || recoveryEnvelope?.cipher !== 'AES-256-GCM' || recoveryEnvelope?.purpose !== 'recovery' || typeof recoveryEnvelope.iv !== 'string' || typeof recoveryEnvelope.ciphertext !== 'string' || !recoveryEnvelope.iv || !recoveryEnvelope.ciphertext) throw Error('Enveloppe de secours chiffrée invalide.');
  return {
    schema: 2,
    appId: 'passkeep',
    crypto: { cipher: 'AES-256-GCM', version: 2 },
    vault: { version: 2, cipher: 'AES-256-GCM', iv: v.iv, ciphertext: v.ciphertext },
    recoveryEnvelope: { version: 2, cipher: 'AES-256-GCM', purpose: 'recovery', iv: recoveryEnvelope.iv, ciphertext: recoveryEnvelope.ciphertext }
  };
}
function validateCloudSnapshotV2(s) {
  if (!exactKeys(s, TOP) || s.schema !== 2 || s.appId !== 'passkeep' ||
      !exactKeys(s.crypto, CRYPTO) || s.crypto.cipher !== 'AES-256-GCM' || s.crypto.version !== 2 ||
      !exactKeys(s.vault, VAULT) || s.vault.version !== 2 || s.vault.cipher !== 'AES-256-GCM' ||
      typeof s.vault.iv !== 'string' || !s.vault.iv || typeof s.vault.ciphertext !== 'string' || !s.vault.ciphertext ||
      !exactKeys(s.recoveryEnvelope, RECOVERY) || s.recoveryEnvelope.version !== 2 ||
      s.recoveryEnvelope.cipher !== 'AES-256-GCM' || s.recoveryEnvelope.purpose !== 'recovery' ||
      typeof s.recoveryEnvelope.iv !== 'string' || !s.recoveryEnvelope.iv ||
      typeof s.recoveryEnvelope.ciphertext !== 'string' || !s.recoveryEnvelope.ciphertext) {
    throw Error('Snapshot Cloud v2 invalide ou contenant des champs interdits.');
  }
  return true;
}
module.exports = { buildCloudSnapshotV2, validateCloudSnapshotV2 };
