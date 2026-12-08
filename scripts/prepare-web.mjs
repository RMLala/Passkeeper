import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const html = await readFile(new URL('../Passkeep.html', import.meta.url), 'utf8');
const cloudSdk = await readFile(new URL('../cloud/appforge-cloud-sync.js', import.meta.url), 'utf8');
const scriptEnd = '<' + '/' + 'script';
const escapedScriptEnd = '<' + String.fromCharCode(92) + '/' + 'script';
const v2Build = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    minify: true,
    target: 'es2020',
    lib: { entry: fileURLToPath(new URL('../src/crypto/browser-entry.js', import.meta.url)), name: 'PasskeepV2Bundle', formats: ['iife'], fileName: 'passkeep-v2.js' },
    rollupOptions: { output: { inlineDynamicImports: true } }
  }
});
const v2Outputs = Array.isArray(v2Build) ? v2Build.flatMap(item => item.output || []) : (v2Build.output || []);
const v2Chunk = v2Outputs.find(item => item.type === 'chunk');
if (!v2Chunk?.code) throw new Error('Bundle cryptographique Passkeep v2 introuvable.');
const safeV2Bundle = v2Chunk.code.replace(new RegExp(scriptEnd, 'gi'), escapedScriptEnd);
const safeSdk = cloudSdk.replace(new RegExp(scriptEnd, 'gi'), escapedScriptEnd);

function withStrictCsp(source) {
  const hashes = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs, body]) => !/\bsrc\s*=/.test(attrs) && body.trim())
    .map(([, , body]) => "'sha256-" + createHash('sha256').update(body, 'utf8').digest('base64') + "'");
  const uniqueHashes = [...new Set(hashes)];
  const policy = [
    "default-src 'none'",
    "script-src 'self' 'wasm-unsafe-eval' " + uniqueHashes.join(' '),
    "style-src 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https://appforge-license-api.lalainaadclick.workers.dev https://api.github.com",
    "base-uri 'none'",
    "object-src 'none'",
    "form-action 'self'",
    "frame-src 'none'",
    "upgrade-insecure-requests"
  ].join('; ');
  const meta = '<meta http-equiv="Content-Security-Policy" content="' + policy + '">';
  if (source.includes('http-equiv="Content-Security-Policy"')) {
    return source.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, meta);
  }
  const headClose = source.toLowerCase().lastIndexOf('</head>');
  if (headClose < 0) throw new Error('Balise de fermeture head introuvable pour le CSP.');
  return source.slice(0, headClose) + meta + source.slice(headClose);
}

const webSource = html.replace('</head>', '<script>' + safeSdk + '</script><script>' + safeV2Bundle + '</script><script type="module" src="/native-entry.js"></script></head>');
const webHtml = withStrictCsp(webSource);
await writeFile(new URL('../web/index.html', import.meta.url), webHtml.trimEnd() + '\n');

const xlsx = await readFile(new URL('../node_modules/xlsx/dist/xlsx.full.min.js', import.meta.url), 'utf8');
const standaloneSource = html.replace('</head>', '<script>' + safeSdk + '</script><script>' + safeV2Bundle + '</script><script>' + xlsx.replace(new RegExp(scriptEnd, 'gi'), escapedScriptEnd) + '</script></head>');
const standaloneHtml = withStrictCsp(standaloneSource);
await writeFile(new URL('../Passkeep-Standalone.html', import.meta.url), standaloneHtml.trimEnd() + '\n');
await mkdir(new URL('../public/', import.meta.url), { recursive: true });
