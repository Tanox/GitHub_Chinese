/**
 * 页面监控主模块
 * @file src\userscript\page-monitor\index.js
 * @version 1.13.34
 * @date 2026-06-10
 * @author Sut
 * @description 页面监控主入口，整合所有子模块
 */
import { CONFIG } from '../config/index.js';
import { markPageUnloading, registerPageUnloadHandler } from '../core/pageLifecycle.js';
import { pathListener } from './pathListener.js';
import { domObserver } from './domObserver/index.js';
import { translationTrigger } from './translationTrigger.js';
import { pageMonitorState } from './state.js';

export const pageMonitor = {
  init() {
    try {
      this.setupPageUnloadHandler();

      pathListener.init(() => {
        translationTrigger.translateWithThrottle();
      });

      domObserver.init(() => {
        translationTrigger.translateWithThrottle();
      });

      pageMonitorState.startCacheCleanupTimer();

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 页面监控初始化完成');
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 页面监控初始化失败:', error);
    }
  },

  setupPageUnloadHandler() {
    const unloadHandler = () => {
      markPageUnloading();
      this.cleanup();
    };

    // 保留 pageMonitorState 的监听器登记，便于 stop() 时统一移除
    registerPageUnloadHandler(unloadHandler, (type, handler) => {
      pageMonitorState.addEventListener({ target: window, type, handler });
    });
  },

  translateWithThrottle() {
    return translationTrigger.translateWithThrottle();
  },

  /**
   * 注入翻译动作（由装配根调用），页面监控只负责触发时机
   * @param {{ translate: Function, translateCriticalElementsOnly: Function }} actions - 动作集合
   */
  setTranslateActions(actions) {
    translationTrigger.setTranslateActions(actions);
  },

  stop() {
    try {
      domObserver.stop();
      pathListener.stop();
      pageMonitorState.stopCacheCleanupTimer();

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 页面监控已停止');
      }
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 停止监控失败:', error);
      }
    }
  },

  cleanup() {
    try {
      this.stop();
      pageMonitorState.cleanupNodeCheckCache();
      pageMonitorState.cleanupEventListeners();

      if (CONFIG.debugMode) {
        console.log('[GitHub 中文翻译] 页面监控资源已完全清理');
      }
    } catch (error) {
      if (CONFIG.debugMode) {
        console.error('[GitHub 中文翻译] 清理页面监控资源失败:', error);
      }
    }
  },

  restart() {
    this.stop();
    setTimeout(() => {
      this.init();
    }, 100);
  },
};
