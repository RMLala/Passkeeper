import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

for (const path of ['web/index.html', 'Passkeep-Standalone.html']) {
  const html = await readFile(new URL('../' + path, import.meta.url), 'utf8');
  const match = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/i);
  assert.ok(match, path + ': CSP meta tag missing');
  const policy = match[1];
  const scriptDirective = policy.split(';').map(x => x.trim()).find(x => x.startsWith('script-src '));
  assert.ok(scriptDirective, path + ': script-src directive missing');
  assert.ok(!scriptDirective.includes("'unsafe-inline'"), path + ': inline script execution must not be broadly allowed');
  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs, body]) => !/\bsrc\s*=/.test(attrs) && body.trim());
  assert.ok(inlineScripts.length >= 2, path + ': expected embedded application and cloud scripts');
  console.log(path, 'observed hashes:', inlineScripts.map(([, , body]) => "'sha256-" + createHash('sha256').update(body, 'utf8').digest('base64') + "'"));
  for (const [index, [, , body]] of inlineScripts.entries()) {
    const hash = "'sha256-" + createHash('sha256').update(body, 'utf8').digest('base64') + "'";
    assert.ok(scriptDirective.includes(hash), path + ': inline script #' + (index + 1) + ' hash mismatch: ' + hash + ' in ' + scriptDirective.slice(0, 240));
  }
  assert.ok(!html.includes('cdn.jsdelivr.net/npm/xlsx'), path + ': runtime spreadsheet CDN must be absent');
}
