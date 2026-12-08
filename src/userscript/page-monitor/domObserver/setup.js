/**
 * DOM观察器启动模块
 * @file src/userscript/page-monitor/domObserver/setup.js
 */
import { CONFIG } from '../../config/index.js';
import { debounce } from '../../../utils/functionUtils.js';
import { pageModeDetector } from '../../core/pageModeDetector.js';
import { domObserverConfig } from './config.js';
import { pageMonitorState } from '../state.js';

/** 已绑定的 Primer Portal 根节点（断开观察后需重绑） */
let observedPortalRoot = null;
/** Portal 根延迟绑定定时器（React 可能晚于脚本创建该容器） */
let portalBindTimer = null;
/** Portal 根补绑的尝试次数与间隔 */
const PORTAL_BIND_MAX_ATTEMPTS = 6;
const PORTAL_BIND_INTERVAL_MS = 1000;

export function setupDomObserver(domObserver, translationTriggerCallback) {
  try {
    observedPortalRoot = null;
    if (portalBindTimer) {
      clearTimeout(portalBindTimer);
      portalBindTimer = null;
    }
    if (domObserver.observer) {
      try {
        domObserver.observer.disconnect();
        domObserver.observer = null;
      } catch (error) {
        if (CONFIG.debugMode) {
          console.warn('[GitHub 中文翻译] 断开现有observer失败:', error);
        }
      }
    }

    const pageMode = pageModeDetector.detectPageMode();
    const rootNode = domObserverConfig.selectOptimalRootNode(pageMode);
    const observerConfig = domObserverConfig.getOptimizedObserverConfig(pageMode);

    if (CONFIG.debugMode) {
      console.log('[GitHub 中文翻译] 当前页面模式:', pageMode);
    }

    const handleMutations = (mutations) => {
      try {
        // Portal 根由 React 在页面脚本之后才创建，这里每次回调时补绑一次（幂等）
        const portalNewlyBound = ensurePortalRootObserved(
          domObserver.observer,
          rootNode,
          observerConfig,
        );
        const pageMode = pageModeDetector.detectPageMode();
        // 弹窗与下拉菜单的插入不走常规内容判定（profile / dashboard 模式下 childList 一律返回 false），
        // 这里单独放行，否则「点开才出现」的界面文案会永远停在英文
        const portalChanged = isPortalContentMutation(mutations);
        if (
          portalNewlyBound ||
          portalChanged ||
          domObserver.shouldTriggerTranslation(mutations, pageMode)
        ) {
          if (translationTriggerCallback) {
            translationTriggerCallback();
          }
        }
      } catch (error) {
        console.error('[GitHub 中文翻译] 处理DOM变化时出错:', error);
      }
    };

    domObserver.observer = new MutationObserver(
      debounce(handleMutations, CONFIG.debounceDelay || 300),
    );

    if (rootNode) {
      try {
        domObserver.observer.observe(rootNode, observerConfig);
        ensurePortalRootObserved(domObserver.observer, rootNode, observerConfig);
        schedulePortalRootBinding(domObserver.observer, rootNode, observerConfig, 0);
        if (CONFIG.debugMode) {
          console.log(
            '[GitHub 中文翻译] DOM观察器已启动，观察范围:',
            rootNode.tagName + (rootNode.id ? '#' + rootNode.id : ''),
          );
        }
      } catch (error) {
        if (CONFIG.debugMode) {
          console.error('[GitHub 中文翻译] 启动DOM观察者失败:', error);
        }
        setupFallbackMonitoring();
      }
    } else {
      console.error('[GitHub 中文翻译] 无法找到合适的观察节点，回退到body');
      const domLoadedHandler = () => {
        try {
          setupDomObserver(domObserver, translationTriggerCallback);
        } catch (error) {
          if (CONFIG.debugMode) {
            console.error('[GitHub 中文翻译] DOMContentLoaded后启动观察者失败:', error);
          }
        }
      };
      document.addEventListener('DOMContentLoaded', domLoadedHandler);
      pageMonitorState.addEventListener({
        target: document,
        type: 'DOMContentLoaded',
        handler: domLoadedHandler,
      });
    }
  } catch (error) {
    console.error('[GitHub 中文翻译] 设置DOM观察器失败:', error);
    setupFallbackMonitoring();
  }
}

/**
 * 确认 Primer Portal 根节点已被观察（幂等）。
 * GitHub 的弹窗、下拉菜单和命令面板都经 portal 挂到 `#__primerPortalRoot__`，
 * 不在 `main` 等常规根节点内：只观察主根节点会漏掉这些「点开才出现」的界面文案。
 * 该容器由 React 稍后创建，因此支持在后续回调中补绑。
 * @param {MutationObserver} observer 复用主观察器实例
 * @param {Node} rootNode 已经观察的主根节点
 * @param {MutationObserverInit} observerConfig 主观察器配置
 * @returns {boolean} 本次是否新绑定了 Portal 根
 */
function ensurePortalRootObserved(observer, rootNode, observerConfig) {
  if (observedPortalRoot && observedPortalRoot.isConnected) return false;
  const portalRoot = document.getElementById('__primerPortalRoot__');
  if (!portalRoot || portalRoot === rootNode) return false;
  try {
    // portal 容器的变化不落在主根节点里，恒需 childList + subtree
    observer.observe(portalRoot, { ...observerConfig, childList: true, subtree: true });
    observedPortalRoot = portalRoot;
    return true;
  } catch (error) {
    if (CONFIG.debugMode) {
      console.warn('[GitHub 中文翻译] 观察 Portal 根节点失败:', error);
    }
    return false;
  }
}

/**
 * 定时补绑 Portal 根：该容器由 React 稍后创建，页面加载完再点开菜单时主根节点已静止，
 * 单靠 mutation 回调里的补绑不会再被触发，因此在启动阶段有限次重试。
 * @param {MutationObserver} observer 主观察器实例
 * @param {Node} rootNode 已观察的主根节点
 * @param {MutationObserverInit} observerConfig 主观察器配置
 * @param {number} attempt 当前尝试序号
 */
function schedulePortalRootBinding(observer, rootNode, observerConfig, attempt) {
  if (attempt >= PORTAL_BIND_MAX_ATTEMPTS) return;
  if (observedPortalRoot && observedPortalRoot.isConnected) return;
  portalBindTimer = setTimeout(() => {
    if (ensurePortalRootObserved(observer, rootNode, observerConfig)) return;
    schedulePortalRootBinding(observer, rootNode, observerConfig, attempt + 1);
  }, PORTAL_BIND_INTERVAL_MS);
}

/**
 * Portal 容器内是否新增了带文本的节点（弹窗、下拉菜单、命令面板）。
 * @param {MutationRecord[]} mutations 观察器产生的变更记录
 * @returns {boolean} 是否需要在 Portal 内触发一次翻译
 */
function isPortalContentMutation(mutations) {
  if (!observedPortalRoot) return false;
  return mutations.some((mutation) => {
    if (mutation.type !== 'childList') return false;
    const target = mutation.target;
    const inPortal =
      target === observedPortalRoot ||
      (target && target.isConnected && observedPortalRoot.contains(target));
    if (!inPortal) return false;
    return Array.from(mutation.addedNodes).some(
      (node) => node.nodeType === Node.ELEMENT_NODE && (node.textContent || '').trim().length > 0,
    );
  });
}

export function setupFallbackMonitoring() {
  if (CONFIG.debugMode) {
    console.log('[GitHub 中文翻译] 使用降级监控方案');
  }
}
