/**
 * 翻译抽样回归（脚本侧门禁，参照 Vercel-cn 的 samples.mjs + check.mjs 第 3 步）
 * @file scripts/check-translation.cjs
 * @description 用真实 dictionaryManager 跑一组固定用例，锁住四类行为：
 *   精确命中 / 大小写不敏感（原键·小写·大写三条哈希路径）/ 未命中返回 null / 长文本不做部分匹配。
 *   用例值来自实测，修改词典若改变这些基础译文会立刻失败。
 */
const CASES = [
  // 精确命中
  ['Sign in', '登录'],
  ['Pull requests', '拉取请求'],
  ['Issues', '问题'],
  ['View all', '查看全部'],
  ['Load more…', '加载更多…'],
  ['Save changes', '保存更改'],
  ['MCP Registry', 'MCP 注册表'],
  ['Code Review', '代码审查'],
  ["You can't perform that action at this time.", '您现在无法执行此操作。'],
  ['Uh oh!', '哎呀！'],
  // 大小写不敏感（原键 / 小写 / 大写三条哈希路径）
  ['sign in', '登录'],
  ['SIGN IN', '登录'],
  ['OPEN SOURCE', '开源'],
  ['Open source', '开源'],
  ['code review', '代码审查'],
  // 未命中：必须返回 null，不能把原文当译文回传
  ['ThisDoesNotExistXYZ', null],
  ['github user script regression probe', null],
];

/** 超过 MAX_PARTIAL_MATCH_TEXT_LENGTH(120) 的长文本应直接返回 null（T40 性能约束） */
const LONG_TEXT = 'Please sign in to continue. ' + 'x'.repeat(110);

async function main() {
  const { dictionaryManager } =
    await import('../src/userscript/translation-core/dictionaryManager.js');
  dictionaryManager.init();

  const errors = [];
  for (const [input, want] of CASES) {
    const got = dictionaryManager.getTranslatedText(input);
    if (got !== want) {
      errors.push(
        `期望 ${JSON.stringify(want)}，实际 ${JSON.stringify(got)} ← ${JSON.stringify(input)}`,
      );
    }
  }

  const longGot = dictionaryManager.getTranslatedText(LONG_TEXT);
  if (longGot !== null) {
    errors.push(`长文本（${LONG_TEXT.length} 字符）应返回 null，实际 ${JSON.stringify(longGot)}`);
  }

  const dictSize = Object.keys(dictionaryManager.dictionary).length;
  if (dictSize === 0) errors.push('词典初始化后为空');

  console.log(`抽样 ${CASES.length + 1} 条，词典 ${dictSize} 条`);
  if (errors.length === 0) {
    console.log('✓ 翻译抽样通过');
  } else {
    for (const e of errors) console.error(`✗ ${e}`);
    console.error(`✗ 发现 ${errors.length} 个问题`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error('[check-translation] 失败:', e.message);
  process.exit(1);
});
