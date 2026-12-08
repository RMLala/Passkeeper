/**
 * Passkeep v2 cryptographic primitives.
 * No DOM, storage, network or licence logic. Argon2id is injected by an
 * application adapter; this module never silently falls back to PBKDF2.
 */
const enc = new TextEncoder();
const dec = new TextDecoder();
const KDF_POLICY = Object.freeze({name:'argon2id',version:19,memoryKiB:65536,iterations:3,parallelism:1,outputBytes:32});
const CIPHER = 'AES-256-GCM';
const AAD = Object.freeze({vault:'passkeep:vault:v2',master:'passkeep:dek-wrap:master:v2',recovery:'passkeep:dek-wrap:recovery:v2'});
function wc(c=globalThis.crypto){if(!c?.subtle||!c?.getRandomValues)throw Error('Web Crypto API indisponible.');return c}
function bytes(x){if(x instanceof Uint8Array)return x;if(x instanceof ArrayBuffer)return new Uint8Array(x);throw TypeError('Séquence d’octets requise.')}
function b64(x){const a=bytes(x);if(typeof Buffer!=='undefined')return Buffer.from(a).toString('base64url');let s='';for(const v of a)s+=String.fromCharCode(v);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function unb64(x){const s=String(x||'').replace(/-/g,'+').replace(/_/g,'/');if(!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Base64 invalide.');if(typeof Buffer!=='undefined')return new Uint8Array(Buffer.from(s,'base64'));return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
function stable(v){if(v===null||['string','boolean'].includes(typeof v))return JSON.stringify(v);if(typeof v==='number'&&Number.isFinite(v))return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(stable).join(',')+']';if(v&&Object.getPrototypeOf(v)===Object.prototype)return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';throw TypeError('Données JSON sûres requises.')}
function validateKdfParams(p){if(!p||p.name!=='argon2id'||p.version!==19||!Number.isInteger(p.memoryKiB)||p.memoryKiB<65536||p.memoryKiB>262144||!Number.isInteger(p.iterations)||p.iterations<3||p.iterations>10||p.parallelism!==1||p.outputBytes!==32)throw Error('Paramètres Argon2id inférieurs ou supérieurs à la politique Passkeep.')}
function validateMasterPassword(p){if(typeof p!=='string'||p.length<14||p.length>1024||! /\S/.test(p)||/^(.)(\1){7,}$/.test(p))throw Error('Le mot de passe maître doit contenir au moins 14 caractères et être robuste.')}
async function deriveMasterWrappingKey({password,salt,params=KDF_POLICY,argon2id,cryptoImpl}){validateMasterPassword(password);validateKdfParams(params);if(typeof argon2id!=='function')throw Error('Fournisseur Argon2id WASM validé non configuré.');const s=bytes(salt);if(s.length<16)throw Error('Sel Argon2id trop court.');const raw=bytes(await argon2id({password,salt:s,...params}));if(raw.length!==32)throw Error('Argon2id doit retourner 32 octets.');try{return await wc(cryptoImpl).subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt'])}finally{raw.fill(0)}}
async function createVaultKeyMaterial(c){const raw=wc(c).getRandomValues(new Uint8Array(32));const key=await wc(c).subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);return {raw,key}}
async function encryptVault(value,dek,c){const iv=wc(c).getRandomValues(new Uint8Array(12));const plain=enc.encode(stable(value));const ciphertext=await wc(c).subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(AAD.vault),tagLength:128},dek,plain);plain.fill(0);return {version:2,cipher:CIPHER,iv:b64(iv),ciphertext:b64(ciphertext)}}
async function decryptVault(p,dek,c){if(p?.version!==2||p?.cipher!==CIPHER)throw Error('Format coffre v2 non reconnu.');const plain=new Uint8Array(await wc(c).subtle.decrypt({name:'AES-GCM',iv:unb64(p.iv),additionalData:enc.encode(AAD.vault),tagLength:128},dek,unb64(p.ciphertext)));try{return JSON.parse(dec.decode(plain))}finally{plain.fill(0)}}
async function wrapDek(rawDek,key,purpose='master',c){if(!AAD[purpose])throw Error('Usage enveloppe inconnu.');const raw=bytes(rawDek);if(raw.length!==32)throw Error('DEK 256 bits requise.');const iv=wc(c).getRandomValues(new Uint8Array(12));const ciphertext=await wc(c).subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(AAD[purpose]),tagLength:128},key,raw);return {version:2,cipher:CIPHER,purpose,iv:b64(iv),ciphertext:b64(ciphertext)}}
async function unwrapDek(e,key,c){if(e?.version!==2||e?.cipher!==CIPHER||!AAD[e?.purpose])throw Error('Enveloppe invalide.');const raw=new Uint8Array(await wc(c).subtle.decrypt({name:'AES-GCM',iv:unb64(e.iv),additionalData:enc.encode(AAD[e.purpose]),tagLength:128},key,unb64(e.ciphertext)));if(raw.length!==32){raw.fill(0);throw Error('DEK invalide.')}try{return await wc(c).subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt'])}finally{raw.fill(0)}}
function createRecoveryKey(c){return wc(c).getRandomValues(new Uint8Array(32))}
function publicKdfMetadata(salt,p=KDF_POLICY){validateKdfParams(p);if(bytes(salt).length<16)throw Error('Sel trop court.');return {...p,salt:b64(salt)}}
module.exports={KDF_POLICY,CIPHER,validateKdfParams,validateMasterPassword,deriveMasterWrappingKey,createVaultKeyMaterial,encryptVault,decryptVault,wrapDek,unwrapDek,createRecoveryKey,publicKdfMetadata,b64,unb64};
