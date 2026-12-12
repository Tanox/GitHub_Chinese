import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toEntries,
  filterEntries,
  sortEntries,
  mergeDictionaries,
  parseImportedDictionary,
  buildDictionaryPatch,
  applyPatch,
  renderDiffPreview,
  diffDictionaries,
} from '../src/lib/dictionary-io.js';

test('toEntries 保持键顺序', () => {
  assert.deepEqual(toEntries({ a: '1', b: '2' }), [
    { key: 'a', value: '1' },
    { key: 'b', value: '2' },
  ]);
});

test('filterEntries 大小写不敏感匹配键或值', () => {
  const entries = toEntries({ Settings: '设置', Branch: '分支' });
  assert.equal(filterEntries(entries, 'set').length, 1);
  assert.equal(filterEntries(entries, '分支').length, 1);
  assert.equal(filterEntries(entries, '').length, 2);
});

test('sortEntries 按键与方向', () => {
  const entries = toEntries({ b: '2', a: '1' });
  assert.deepEqual(
    sortEntries(entries, 'key', 'asc').map((e) => e.key),
    ['a', 'b'],
  );
  assert.deepEqual(
    sortEntries(entries, 'key', 'desc').map((e) => e.key),
    ['b', 'a'],
  );
});

test('mergeDictionaries 后者覆盖前者', () => {
  assert.deepEqual(mergeDictionaries({ a: '1' }, { a: 'x', c: '3' }), {
    a: 'x',
    c: '3',
  });
});

test('parseImportedDictionary 扁平对象', () => {
  const r = parseImportedDictionary('{"Settings":"设置"}');
  assert.equal(r.ok, true);
  assert.equal(r.count, 1);
  assert.equal(r.data.Settings, '设置');
});

test('parseImportedDictionary 条目数组', () => {
  const r = parseImportedDictionary('[{"key":"A","value":"甲"},{"key":"B","value":"乙"}]');
  assert.equal(r.ok, true);
  assert.equal(r.count, 2);
});

test('parseImportedDictionary 空与非法', () => {
  assert.equal(parseImportedDictionary('').ok, false);
  assert.equal(parseImportedDictionary('not json').ok, false);
  assert.equal(parseImportedDictionary('[1,2,3]').ok, false);
});

test('buildDictionaryPatch 分离新增与更新，跳过同值', () => {
  const patch = buildDictionaryPatch({ a: '1', b: '2' }, { a: '1', b: 'x', c: '3' });
  assert.deepEqual(patch.added, { c: '3' });
  assert.deepEqual(patch.updated, { b: 'x' });
  assert.ok(!('a' in patch.added) && !('a' in patch.updated));
});

test('applyPatch 不可变应用补丁', () => {
  const base = { a: '1' };
  const next = applyPatch(base, { added: { c: '3' }, updated: { a: '9' } });
  assert.deepEqual(next, { a: '9', c: '3' });
  assert.deepEqual(base, { a: '1' });
});

test('renderDiffPreview PR 式文本，无变更返回占位', () => {
  assert.equal(
    renderDiffPreview({ added: { c: '3' }, updated: { a: '9' } }),
    '+ "c": "3"\n~ "a": "9"',
  );
  assert.equal(renderDiffPreview({ added: {}, updated: {} }), '(无变更)');
});

test('diffDictionaries 计算新增/删除/变更', () => {
  const d = diffDictionaries({ a: '1', b: '2', x: '9' }, { a: '1', b: 'y', c: '3' });
  assert.deepEqual(d.added, [{ term: 'c', translation: '3' }]);
  assert.deepEqual(d.removed, [{ term: 'x', translation: '9' }]);
  assert.deepEqual(d.changed, [{ term: 'b', prev: '2', curr: 'y' }]);
});

test('原型键加固：__proto__ 词条不被 setter 吞掉，对外仍返回普通对象', () => {
  // 注意：对象字面量 { __proto__: 'x' } 会改写原型，必须用 JSON 解析构造自带 __proto__ 键的输入
  const flat = JSON.parse('{"__proto__":"原型词条","normal":"普通词条"}');

  const parsed = parseImportedDictionary(JSON.stringify(flat));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.count, 2, '两个词条都应被解析，__proto__ 不得静默丢失');
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.data, '__proto__'), true);
  assert.equal(parsed.data['__proto__'], '原型词条');

  const patch = buildDictionaryPatch({}, flat);
  assert.equal(Object.prototype.hasOwnProperty.call(patch.added, '__proto__'), true);
  assert.equal(patch.added['__proto__'], '原型词条');

  // 直接构造带 __proto__ 键的补丁，单独验证 applyPatch 的合并目标安全
  const directPatch = { added: JSON.parse('{"__proto__":"补丁词条"}'), updated: {} };
  const applied = applyPatch({}, directPatch);
  assert.equal(Object.prototype.hasOwnProperty.call(applied, '__proto__'), true);
  assert.equal(applied['__proto__'], '补丁词条');

  // 返回值原型保持普通对象，既有行为不变
  for (const obj of [parsed.data, patch.added, patch.updated, applied]) {
    assert.equal(Object.getPrototypeOf(obj), Object.prototype);
  }
});
