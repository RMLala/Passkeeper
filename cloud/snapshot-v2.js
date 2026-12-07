'use strict';
const ALLOWED = new Set(['schema','appId','crypto','vault']);
function buildCloudSnapshotV2(v){if(v?.version!==2||v?.cipher!=='AES-256-GCM'||typeof v.iv!=='string'||typeof v.ciphertext!=='string')throw Error('Coffre chiffré v2 invalide.');return {schema:2,appId:'passkeep',crypto:{cipher:'AES-256-GCM',version:2},vault:{version:2,cipher:'AES-256-GCM',iv:v.iv,ciphertext:v.ciphertext}}}
function validateCloudSnapshotV2(s){if(!s||s.schema!==2||s.appId!=='passkeep'||Object.keys(s).some(k=>!ALLOWED.has(k))||s.crypto?.cipher!=='AES-256-GCM'||s.crypto?.version!==2||s.vault?.version!==2||s.vault?.cipher!=='AES-256-GCM'||typeof s.vault.iv!=='string'||typeof s.vault.ciphertext!=='string')throw Error('Snapshot Cloud v2 invalide ou contenant des champs interdits.');return true}
module.exports={buildCloudSnapshotV2,validateCloudSnapshotV2};
