/**
 * 翻译核心生命周期管理模块
 * @file src/userscript/translation-core/lifecycle.js
 */

import { markPageUnloading, registerPageUnloadHandler } from '../core/pageLifecycle.js';

export function setupPageUnloadHandler(translationCore) {
  const unloadHandler = () => {
    markPageUnloading();
    translationCore.cleanup();
  };

  registerPageUnloadHandler(unloadHandler);

  return unloadHandler;
}

export function startCacheCleanupTimer(translationCore) {
  const CLEANUP_INTERVAL_MS = 120000;
  return setInterval(() => {
    if (translationCore.isPageUnloading) {
      if (translationCore.cacheCleanupTimer) {
        clearInterval(translationCore.cacheCleanupTimer);
        translationCore.cacheCleanupTimer = null;
      }
      return;
    }
    translationCore.cleanCache();
  }, CLEANUP_INTERVAL_MS);
}
