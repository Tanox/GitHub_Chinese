/**
 * 性能相关配置
 * @file src/userscript/config/performance.js
 * @description 仅保留有实际读取点的配置项；零读取的键已删除（避免「配置看着有、行为不生效」）。
 *   读取点由 `grep` 全量核对，新增键必须同时落地消费代码。
 */
export const performanceConfig = {
  // 翻译
  enablePartialMatch: true,
  maxDictSize: 2000,
  enableTranslationCache: true,
  minTextLengthToTranslate: 3,
  // 正文内容翻译：README / 文件页的 .markdown-body 内做本地词典术语补译
  enableContentTranslation: true,

  // 批处理与节流
  batchSize: 50,
  batchDelay: 0,
  logTiming: false,
  minTranslateInterval: 500,
  useSmartThrottling: true,

  // DOM 观察
  observeAttributes: true,
  observeSubtree: true,
  ignoreCharacterDataMutations: false,
  ignoreAttributeMutations: false,
  importantAttributes: [
    'title',
    'alt',
    'aria-label',
    'placeholder',
    'data-hovercard-url',
    'data-hovercard-type',
  ],
  mutationThreshold: 30,
  maxMutationProcessing: 50,

  // 虚拟 DOM
  enableVirtualDom: true,

  // 页面监控状态
  cacheCleanupInterval: 30000,
  maxNodeCacheSize: 1000,

  // 网络与错误阈值
  networkRequestInterval: 1000,
  maxTranslationErrorCount: 10,
  maxDomErrorCount: 20,
  maxDictionaryErrorCount: 5,
  maxNetworkErrorCount: 3,
  maxPerformanceErrorCount: 15,
  maxOtherErrorCount: 25,
};
