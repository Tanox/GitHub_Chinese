/**
 * 版本一致性校验（CI 发布前门禁）
 * @file scripts/check-version-consistency.cjs
 * @description 校验全部版本槽位与 package.json 一致，避免「只改其中一处」导致发布标签、
 *   用户脚本头部版本、README 展示版本互相脱节。槽位清单参照 Vercel-cn 的 version.mjs：
 *   - package.json（权威源）
 *   - package-lock.json（version 与 packages[""].version，锁文件必须入库）
 *   - src/userscript/version.js（构建内联版本）
 *   - CHANGELOG.md 顶部 `## [x.y.z]`
 *   - README.md 「当前版本：**vx.y.z**」
 *   - build/GitHub_zh-cn.user.js 头部 `// @version`（产物缺失时跳过并警告）
 *   exit 0 = 一致；exit 1 = 不一致或解析失败。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const pkg = JSON.parse(read('package.json'));

/** 逐槽位解析：返回 { name, value } 或抛错 */
function collectSlots() {
  const slots = [
    { name: 'package.json', value: pkg.version },
    {
      name: 'package-lock.json#version',
      value: JSON.parse(read('package-lock.json')).version,
    },
    {
      name: 'package-lock.json#packages[""]',
      value: JSON.parse(read('package-lock.json')).packages?.['']?.version,
    },
  ];

  const versionSource = read('src/userscript/version.js');
  const sourceMatch = /export\s+const\s+VERSION\s*=\s*['"]([^'"]+)['"]/.exec(versionSource);
  if (!sourceMatch) throw new Error('无法从 src/userscript/version.js 解析 VERSION 常量');
  slots.push({ name: 'src/userscript/version.js', value: sourceMatch[1] });

  const changelog = read('CHANGELOG.md');
  const topMatch = /^##\s+\[(\d+\.\d+\.\d+)\]/m.exec(changelog);
  if (!topMatch) throw new Error('CHANGELOG.md 未找到形如 "## [x.y.z]" 的版本标题');
  slots.push({ name: 'CHANGELOG.md', value: topMatch[1] });

  const readme = read('README.md');
  const readmeMatch = /当前版本：\*\*v?(\d+\.\d+\.\d+)\*\*/.exec(readme);
  if (!readmeMatch) throw new Error('README.md 未找到「当前版本：**vx.y.z**」');
  slots.push({ name: 'README.md', value: readmeMatch[1] });

  const bundlePath = path.join(ROOT, 'build', 'GitHub_zh-cn.user.js');
  if (fs.existsSync(bundlePath)) {
    const bundleMatch = /^\/\/ @version\s+(\S+)/m.exec(fs.readFileSync(bundlePath, 'utf8'));
    slots.push({
      name: 'build/GitHub_zh-cn.user.js#@version',
      value: bundleMatch ? bundleMatch[1] : undefined,
    });
  } else {
    console.warn(
      '⚠️  build/GitHub_zh-cn.user.js 不存在，跳过产物版本校验（请先 npm run build:userscript）',
    );
  }

  return slots;
}

try {
  const slots = collectSlots();
  const mismatched = slots.filter((slot) => slot.value !== pkg.version);

  for (const slot of slots) {
    const mark = slot.value === pkg.version ? '✓' : '✗';
    console.log(`${mark} ${slot.name} = ${slot.value || '(缺失)'}`);
  }

  if (mismatched.length > 0) {
    console.error(
      `❌ 版本不一致：以 package.json=${pkg.version} 为准，以下槽位未同步：\n` +
        mismatched.map((slot) => `   - ${slot.name} = ${slot.value || '(缺失)'}`).join('\n'),
    );
    process.exit(1);
  }
  console.log(`✅ 版本一致：${pkg.version}（${slots.length} 个槽位）`);
} catch (error) {
  console.error(`❌ ${error.message}`);
  process.exit(1);
}
