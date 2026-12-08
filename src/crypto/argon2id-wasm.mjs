import sodium from 'libsodium-wrappers-sumo';

let sodiumReady;
async function readySodium() {
  if (!sodiumReady) sodiumReady = sodium.ready;
  await sodiumReady;
  if (typeof sodium.crypto_pwhash !== 'function' ||
      typeof sodium.crypto_pwhash_ALG_ARGON2ID13 !== 'number') {
    throw new Error('La fonction Argon2id v1.3 n’est pas disponible dans le fournisseur WASM.');
  }
}

/**
 * Adapter for vault-v2.js deriveMasterWrappingKey().
 * libsodium's crypto_pwhash exposes Argon2id13 with an internal single-lane
 * configuration; parallelism other than 1 is intentionally rejected.
 */
export async function argon2idWasm({ password, salt, name, version, memoryKiB, iterations, parallelism, outputBytes }) {
  if (name !== 'argon2id' || version !== 19 || parallelism !== 1 ||
      !Number.isInteger(memoryKiB) || memoryKiB < 65536 || memoryKiB > 262144 ||
      !Number.isInteger(iterations) || iterations < 3 || iterations > 10 ||
      outputBytes !== 32 || typeof password !== 'string' || password.length < 14) {
    throw new Error('Paramètres Argon2id non conformes à la politique Passkeep.');
  }
  await readySodium();
  const s = salt instanceof Uint8Array ? new Uint8Array(salt) : new Uint8Array(salt);
  if (s.length !== sodium.crypto_pwhash_SALTBYTES) {
    s.fill(0);
    throw new Error('Argon2id exige un sel de 16 octets.');
  }
  const passwordBytes = sodium.from_string(password);
  try {
    const result = sodium.crypto_pwhash(
      outputBytes,
      passwordBytes,
      s,
      iterations,
      memoryKiB * 1024,
      sodium.crypto_pwhash_ALG_ARGON2ID13
    );
    if (!(result instanceof Uint8Array) || result.length !== outputBytes) {
      throw new Error('Le fournisseur Argon2id a retourné une longueur invalide.');
    }
    return new Uint8Array(result);
  } finally {
    passwordBytes.fill(0);
    s.fill(0);
  }
}
