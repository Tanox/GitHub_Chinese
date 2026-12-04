/**
 * 页面卸载事件统一注册
 * @file src/userscript/core/pageLifecycle.js
 * @description 收敛 virtualDom / page-monitor / translation-core 三处重复的
 *   「beforeunload + unload + pagehide」注册逻辑，保证三个域监听同一事件清单。
 */

/** 页面卸载事件清单（三个事件覆盖刷新、关闭、往返缓存） */
export const PAGE_UNLOAD_EVENTS = ['beforeunload', 'unload', 'pagehide'];

/**
 * 注册页面卸载处理
 * @param {Function} handler - 卸载回调
 * @param {(type: string, handler: Function) => void} [register] - 自定义注册器；
 *   默认直接绑定到 window（需要记录监听器以便清理的域可传入自己的注册器）
 * @returns {void}
 */
export function registerPageUnloadHandler(handler, register) {
  const add =
    register ||
    ((type, fn) => {
      window.addEventListener(type, fn);
    });
  for (const type of PAGE_UNLOAD_EVENTS) add(type, handler);
}
