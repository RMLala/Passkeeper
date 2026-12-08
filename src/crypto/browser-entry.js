import { createVaultV2Service, PASSKEEP_V2_STORAGE_KEYS } from './vault-v2-runtime.mjs';

const api = Object.freeze({
  createVaultV2Service,
  storageKeys: PASSKEEP_V2_STORAGE_KEYS,
  version: 2
});
Object.defineProperty(window, 'PasskeepV2', { value: api, configurable: false, writable: false });
