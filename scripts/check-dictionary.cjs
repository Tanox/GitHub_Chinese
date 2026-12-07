/**
 * 词典完整性校验（脚本侧门禁，参照 Vercel-cn 的 check.mjs）
 * @file scripts/check-dictionary.cjs
 * @description 校验四类问题，任一命中即 fail：
 *   1. 未登记分册：磁盘上存在但 registry.js 未登记的词典文件（新增分册忘了接线的静默漏统计）
 *   2. 跨分册重复键：同一键（大小写不敏感）出现在多个分册，合并时后者静默覆盖
 *   3. 非法词条：值非字符串 / 空白 / 空
 *   4. 词条减少：合并键数低于 tests/dictionary-baseline.json 记录的基线
 *   用法：node scripts/check-dictionary.cjs [--update]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DICT_DIR = path.join(ROOT, 'src', 'dictionaries');
const BASELINE_FILE = path.join(ROOT, 'tests', 'dictionary-baseline.json');
/** 非分册文件：对外入口 / 通用门面 / 分册清单 */
const NON_PART_FILES = ['index.js', 'common.js', 'registry.js'];

/** 由 registry 的 name 推导分册文件路径，与磁盘实际文件双向比对 */
function fileOf(part) {
  return part.group === 'common'
    ? path.join(DICT_DIR, 'common', `${part.name}.js`)
    : path.join(DICT_DIR, `${part.name}.js`);
}

function listDiskParts() {
  const found = [];
  for (const name of fs.readdirSync(DICT_DIR)) {
    if (!name.endsWith('.js') || NON_PART_FILES.includes(name)) continue;
    found.push(path.join(DICT_DIR, name));
  }
  const commonDir = path.join(DICT_DIR, 'common');
  if (fs.existsSync(commonDir)) {
    for (const name of fs.readdirSync(commonDir)) {
      if (name.endsWith('.js')) found.push(path.join(commonDir, name));
    }
  }
  return found;
}

async function main() {
  const { DICTIONARY_PARTS } = await import('../src/dictionaries/registry.js');
  const update = process.argv.includes('--update');
  let errors = 0;

  // 1) 分册清单与磁盘文件双向一致
  const registered = new Set(DICTIONARY_PARTS.map((part) => path.normalize(fileOf(part))));
  const onDisk = new Set(listDiskParts().map((p) => path.normalize(p)));
  for (const file of onDisk) {
    if (!registered.has(file)) {
      console.error(
        `✗ 未登记分册：${path.relative(ROOT, file)}（请加入 src/dictionaries/registry.js）`,
      );
      errors++;
    }
  }
  for (const file of registered) {
    if (!onDisk.has(file)) {
      console.error(`✗ 登记的分册文件不存在：${path.relative(ROOT, file)}`);
      errors++;
    }
  }

  // 2) 跨分册重复键（大小写不敏感）+ 3) 非法词条
  const owners = new Map();
  const seenKeys = new Set();
  let total = 0;
  const byPart = {};
  for (const part of DICTIONARY_PARTS) {
    let count = 0;
    for (const [key, value] of Object.entries(part.dict)) {
      count++;
      total++;
      if (typeof value !== 'string' || !value.trim()) {
        console.error(
          `✗ 非法词条：${part.name} / ${JSON.stringify(key)} → ${JSON.stringify(value)}`,
        );
        errors++;
      }
      const low = key.toLowerCase();
      if (owners.has(low)) {
        console.error(`✗ 跨分册重复键："${key}"（${owners.get(low)} 与 ${part.name}）`);
        errors++;
      } else {
        owners.set(low, part.name);
      }
      seenKeys.add(low);
    }
    byPart[part.name] = count;
  }

  // 4) 词条基线：只拦「减少」，新增词条不阻断
  const baseline = fs.existsSync(BASELINE_FILE)
    ? JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8'))
    : null;
  const current = { total, uniqueKeys: seenKeys.size };
  if (baseline) {
    if (current.total < baseline.total) {
      console.error(
        `✗ 词条减少：${baseline.total} → ${current.total}（若为有意合并，请 --update 更新基线）`,
      );
      errors++;
    }
    if (current.uniqueKeys < baseline.uniqueKeys) {
      console.error(`✗ 唯一键减少：${baseline.uniqueKeys} → ${current.uniqueKeys}`);
      errors++;
    }
  }
  if (update) {
    fs.writeFileSync(BASELINE_FILE, `${JSON.stringify(current, null, 2)}\n`, 'utf8');
    console.log(`✓ 基线已更新：${JSON.stringify(current)}`);
  }

  console.log(
    `分册 ${DICTIONARY_PARTS.length} 个：${Object.entries(byPart)
      .map(([n, c]) => `${n}=${c}`)
      .join(' ')}`,
  );
  console.log(`词条合计 ${current.total}，唯一键 ${current.uniqueKeys}（大小写不敏感）`);
  if (errors === 0) {
    console.log('✓ 词典完整性校验通过');
  } else {
    console.error(`✗ 发现 ${errors} 个问题`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error('[check-dictionary] 失败:', e.message);
  process.exit(1);
});
