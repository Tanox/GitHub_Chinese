/**
 * 页面导航与动态适配辅助（Node 侧，操作 puppeteer page）
 * @file src/lib/page-navigation.js
 * @version 1.13.10
 * @description 从 collector-core 抽离的浏览器交互辅助：导航超时降级、hydration 等待、
 *   懒加载滚动、带指数退避的重试导航。纯逻辑（退避 / 可重试 / cookie 注入等）已抽至
 *   page-navigation-utils.js 并对外再导出，保持测试稳定。本模块不依赖浏览器启动，可独立单元测试。
 */

import { guardUrl } from './url-guard.js';
import { describeError } from './collect-errors.js';
import {
  RetryableError,
  sleep,
  computeBackoffDelay,
  isRetryable,
  applyCookies,
  RETRY_MAX,
} from './page-navigation-utils.js';

// 对外再导出纯逻辑，保持既有 import 路径稳定（测试从本模块导入）
export { RetryableError, sleep, computeBackoffDelay, isRetryable, applyCookies };

/** GitHub SPA 挂载根选择器（hydration 完成标志） */
export const HYDRATION_SELECTOR = '#react-app';
/** 单次导航超时（毫秒） */
export const NAVIGATION_TIMEOUT_MS = 30_000;
/** hydration 等待超时（毫秒） */
export const HYDRATION_TIMEOUT_MS = 15_000;
/** hydration 后额外稳定等待（毫秒），确保 React 完成文本挂载 */
export const HYDRATION_SETTLE_MS = 800;
/** networkidle2 失败降级为 domcontentloaded 后的固定等待（毫秒） */
export const DOMCONTENTLOADED_WAIT_MS = 3_000;
/** 懒加载滚动步数 */
export const SCROLL_STEPS = 3;
/** 懒加载每步停顿（毫秒） */
export const SCROLL_PAUSE_MS = 150;

/**
 * 导航：优先 networkidle2，超时降级为 domcontentloaded + 固定等待（T13）
 * @param {import('puppeteer-core').Page} page - puppeteer 页面对象
 * @param {string} target - 目标 URL
 * @param {{ navigationTimeout?: number }} [options] - 导航超时配置
 * @returns {Promise<import('puppeteer-core').HTTPResponse | null>}
 */
export async function gotoWithFallback(
  page,
  target,
  { navigationTimeout = NAVIGATION_TIMEOUT_MS } = {},
) {
  // C2：防止 SSRF 经 HTTP 重定向绕过初始 url-guard（puppeteer 默认跟随重定向）。
  // 拦截所有导航/文档类请求，目标主机经 guardUrl 判定为内网/元数据/非公网则中止。
  const guardRequest = (req) => {
    if (req.isNavigationRequest() || req.resourceType() === 'document') {
      if (!guardUrl(req.url()).ok) {
        req.abort('blockedbyclient').catch(() => {});
        return;
      }
    }
    req.continue().catch(() => {});
  };
  await page.setRequestInterception(true);
  page.on('request', guardRequest);

  try {
    try {
      return await page.goto(target, { waitUntil: 'networkidle2', timeout: navigationTimeout });
    } catch (error) {
      if (
        error?.name === 'TimeoutError' ||
        /Navigation timeout|net::ERR_TIMED_OUT/i.test(error?.message ?? '')
      ) {
        const response = await page.goto(target, {
          waitUntil: 'domcontentloaded',
          timeout: navigationTimeout,
        });
        await sleep(DOMCONTENTLOADED_WAIT_MS);
        return response;
      }
      throw error;
    }
  } finally {
    page.off('request', guardRequest);
    await page.setRequestInterception(false).catch(() => {});
  }
}

/**
 * 等待 hydration（react-app 出现）并额外稳定等待；超时降级不阻塞主流程（T13）
 * @param {import('puppeteer-core').Page} page - puppeteer 页面对象
 * @param {object} [options] - 选择器 / 超时 / 稳定等待配置
 */
export async function waitForHydration(
  page,
  {
    selector = HYDRATION_SELECTOR,
    timeout = HYDRATION_TIMEOUT_MS,
    settleMs = HYDRATION_SETTLE_MS,
  } = {},
) {
  try {
    await page.waitForSelector(selector, { timeout });
  } catch {
    // 超时降级：不阻塞主流程，由固定稳定等待兜底
  }
  await sleep(settleMs);
}

/**
 * 滚动触发懒加载，结束后回到顶部（T13）
 * @param {import('puppeteer-core').Page} page - puppeteer 页面对象
 * @param {{ steps?: number, pauseMs?: number }} [options] - 滚动步数与每步停顿
 */
export async function autoScroll(page, { steps = SCROLL_STEPS, pauseMs = SCROLL_PAUSE_MS } = {}) {
  // 修复：page.evaluate 的回调会被序列化到浏览器上下文执行，无法访问 Node 侧模块常量。
  // 原先回调内直接引用 SCROLL_PAUSE_MS 会抛 ReferenceError，使每个 URL 在 scroll 阶段
  // 落入 collectBatch 的 catch 被记为 FETCH_FAILED，导致整批采集拿不到任何文本。
  // 与 extractPageText（T26 同类修复）一致：所有依赖值一律通过参数显式传入。
  await page.evaluate(
    async (scrollSteps, scrollPauseMs) => {
      const height = document.body.scrollHeight;
      for (let i = 1; i <= scrollSteps; i += 1) {
        window.scrollTo(0, (height * i) / scrollSteps);
        await new Promise((resolve) => {
          setTimeout(resolve, scrollPauseMs);
        });
      }
      window.scrollTo(0, 0);
    },
    steps,
    pauseMs,
  );
}

/** HTTP 429 限流状态码（退避触发条件） */
const HTTP_TOO_MANY_REQUESTS = 429;

/**
 * 带指数退避重试的导航（T14）：处理导航超时 / 反爬(429) / 网络错误，
 * 单页失败不影响整批。最多重试 RETRY_MAX 次，不可重试或达上限则向外抛出。
 * @param {import('puppeteer-core').Page} page - puppeteer 页面对象
 * @param {string} target - 目标 URL
 * @returns {AsyncGenerator<{ type: 'log', message: string }>} 日志事件流
 */
export async function* navigateWithRetry(page, target) {
  let attempt = 0;
  for (;;) {
    attempt += 1;
    try {
      const response = await gotoWithFallback(page, target, {
        navigationTimeout: NAVIGATION_TIMEOUT_MS,
      });
      if (response && response.status() === HTTP_TOO_MANY_REQUESTS) {
        throw new RetryableError('rate-limited (429)', HTTP_TOO_MANY_REQUESTS);
      }
      return;
    } catch (error) {
      const retryable = isRetryable(error);
      if (!retryable || attempt >= RETRY_MAX) {
        throw error;
      }
      const delay = computeBackoffDelay(attempt);
      yield {
        type: 'log',
        message: `访问 ${target} 暂失败（${describeError(error)}），第 ${attempt} 次重试，${delay}ms 后`,
      };
      await sleep(delay);
    }
  }
}
