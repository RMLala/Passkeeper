const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'Passkeep.html'), 'utf8');
const match = html.match(/function mergeVaultRecords\(base,local,remote\)\{[\s\S]*?\n}\nasync function mergeCloudSnapshots/);
assert.ok(match, 'Three-way vault merge helper must exist');
const source = match[0].replace(/\nasync function mergeCloudSnapshots$/, '');
function run(base, local, remote, answers = []) {
  const queue = [...answers];
  const context = vm.createContext({ prompt: () => queue.length ? queue.shift() : 'L' });
  new vm.Script(source + '\nglobalThis.merge=mergeVaultRecords;').runInContext(context);
  return context.merge(base, local, remote);
}

test('merges independent field changes on the same record', () => {
  const base = [{id:'1',site:'Mail',username:'old',password:'old',notes:''}];
  const local = [{...base[0],username:'local'}];
  const remote = [{...base[0],password:'remote'}];
  const result = run(base,local,remote);
  assert.equal(result.records[0].username,'local');
  assert.equal(result.records[0].password,'remote');
  assert.equal(result.conflicts.length,0);
});

test('asks a decision when the same field changed on both devices', () => {
  const base = [{id:'1',site:'Mail',password:'old'}];
  const local = [{...base[0],password:'local'}];
  const remote = [{...base[0],password:'cloud'}];
  const result = run(base,local,remote,['C']);
  assert.equal(result.records[0].password,'cloud');
  assert.equal(result.conflicts.length,1);
});

test('keeps independent additions from both devices', () => {
  const result = run([], [{id:'1',site:'Local'}], [{id:'2',site:'Cloud'}]);
  assert.deepEqual(JSON.parse(JSON.stringify(result.records.map(x=>x.id))), ['1','2']);
});

test('applies deletion when the other side did not modify the record', () => {
  const base = [{id:'1',site:'Mail',password:'same'}];
  const result = run(base, [], base);
  assert.equal(result.records.length,0);
});

test('asks before resolving delete-versus-edit', () => {
  const base = [{id:'1',site:'Mail',password:'old'}];
  const remote = [{...base[0],password:'changed'}];
  const keep = run(base, [], remote, ['G']);
  const remove = run(base, [], remote, ['S']);
  assert.equal(keep.records.length,1);
  assert.equal(remove.records.length,0);
});

test('cancellation aborts merge instead of silently selecting a side', () => {
  const base = [{id:'1',site:'Mail',password:'old'}];
  const local = [{...base[0],password:'local'}];
  const remote = [{...base[0],password:'cloud'}];
  assert.throws(() => run(base,local,remote,[null]), /Fusion annulée/);
});
