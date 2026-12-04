/**
 * 函数工具模块
 * @file functionUtils.js
 * @version 1.9.21
 * @date 2026-06-10
 * @author Sut
 * @description 包含节流、防抖、延迟等函数相关工具
 */

/**
 * 防抖函数，延迟执行函数直到停止触发一段时间
 * 支持返回Promise
 * @param {Function} func - 要防抖的函数
 * @param {number} delay - 延迟时间（毫秒）
 * @param {Object} options - 配置选项
 * @param {boolean} options.leading - 是否在开始时执行一次（默认false）
 * @returns {Function} 防抖后的函数
 */
function debounce(func, delay, options = {}) {
  const { leading = false } = options;
  let timeout, result;

  const later = (context, args) => {
    result = func.apply(context, args);
  };

  return function () {
    const args = arguments;
    // eslint-disable-next-line no-invalid-this
    const context = this;
    const isLeadingCall = !timeout && leading;

    clearTimeout(timeout);
    timeout = setTimeout(() => later(context, args), delay);

    if (isLeadingCall) {
      result = func.apply(context, args);
    }

    return result;
  };
}

/**
 * 延迟函数，返回Promise的setTimeout
 * @param {number} ms - 延迟时间（毫秒）
 * @returns {Promise<void>}
 */
function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export { debounce, delay };
