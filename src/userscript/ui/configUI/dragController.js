/**
 * 浮动入口按钮拖动模块
 * @file src/userscript/ui/configUI/dragController.js
 * @description 让右下角入口按钮可自由拖动：指针事件拖拽、视口边界约束、
 *   位置写入 localStorage 并在刷新后恢复；拖动结束时抑制一次 click，避免误开面板。
 */

/** 位置持久化键（左/上相对视口的像素坐标） */
export const POSITION_STORAGE_KEY = 'github-i18n-floating-button-position';

/** 位移小于该值仍按点击处理，避免手抖把点击判成拖动 */
const DRAG_THRESHOLD_PX = 4;

/** 按钮与视口边缘的最小间距 */
const VIEWPORT_MARGIN_PX = 8;

/** 出厂尺寸兜底：按钮样式固定 52×52，测量失败时按此值夹取 */
const DEFAULT_BUTTON_SIZE_PX = 52;

/** 读取已保存的位置，非法数据一律丢弃 */
function readStoredPosition() {
  try {
    const raw = localStorage.getItem(POSITION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (typeof parsed?.left !== 'number' || typeof parsed?.top !== 'number') {
      return null;
    }
    return parsed;
  } catch (_error) {
    return null;
  }
}

/** 写入位置，存储不可用时静默跳过 */
function storePosition(left, top) {
  try {
    localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify({ left, top }));
  } catch (_error) {
    // 隐私模式或配额不足：位置仅在本次会话生效
  }
}

/**
 * 把坐标夹到视口内，保证按钮左右上下都不会被拖出屏幕
 * @param {number} left - 期望的左边距
 * @param {number} top - 期望的上边距
 * @param {{width:number,height:number}} size - 按钮尺寸
 * @returns {{left:number,top:number}} 合法的坐标
 */
export function clampToViewport(left, top, size) {
  const maxLeft = Math.max(VIEWPORT_MARGIN_PX, window.innerWidth - size.width - VIEWPORT_MARGIN_PX);
  const maxTop = Math.max(
    VIEWPORT_MARGIN_PX,
    window.innerHeight - size.height - VIEWPORT_MARGIN_PX,
  );
  return {
    left: Math.min(Math.max(left, VIEWPORT_MARGIN_PX), maxLeft),
    top: Math.min(Math.max(top, VIEWPORT_MARGIN_PX), maxTop),
  };
}

/** 用 left/top 定位；此时必须清掉 right/bottom，否则两者会同时生效 */
function placeButton(button, left, top) {
  button.style.left = `${Math.round(left)}px`;
  button.style.top = `${Math.round(top)}px`;
  button.style.right = 'auto';
  button.style.bottom = 'auto';
}

/** 拖动结束后恢复上一次保存的位置（无记录或记录已越界时回落到默认右下角） */
export function restoreDragPosition(button) {
  const saved = readStoredPosition();
  if (!saved) {
    return;
  }
  const rect = button.getBoundingClientRect();
  const pos = clampToViewport(saved.left, saved.top, {
    width: rect.width || DEFAULT_BUTTON_SIZE_PX,
    height: rect.height || DEFAULT_BUTTON_SIZE_PX,
  });
  placeButton(button, pos.left, pos.top);
}

/**
 * 绑定拖动行为
 * @param {HTMLElement} button - 待拖动元素
 * @returns {() => boolean} 读取并复位「本次 click 是否由拖动产生」
 */
export function makeDraggable(button) {
  let pressed = false;
  let dragging = false;
  let suppressClick = false;
  let startX = 0;
  let startY = 0;
  let offsetX = 0;
  let offsetY = 0;

  const finishPress = () => {
    if (dragging) {
      // 取写进样式的值而不是再量一次布局：拖动过程中样式已是最终位置，
      // 且 getBoundingClientRect 在无布局环境下（测试、隐藏页）会返回 0
      const left = parseFloat(button.style.left);
      const top = parseFloat(button.style.top);
      if (Number.isFinite(left) && Number.isFinite(top)) {
        storePosition(left, top);
      }
      suppressClick = true;
    }
    pressed = false;
    dragging = false;
    button.classList.remove('github-i18n-dragging');
  };

  button.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    const rect = button.getBoundingClientRect();
    startX = event.clientX;
    startY = event.clientY;
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    pressed = true;
    dragging = false;
    try {
      button.setPointerCapture(event.pointerId);
    } catch (_error) {
      // 合成事件没有真实指针，捕获失败不影响拖动
    }
  });

  button.addEventListener('pointermove', (event) => {
    if (!pressed) {
      return;
    }
    if (!dragging) {
      const moved = Math.abs(event.clientX - startX) + Math.abs(event.clientY - startY);
      if (moved < DRAG_THRESHOLD_PX) {
        return;
      }
      dragging = true;
      button.classList.add('github-i18n-dragging');
    }
    const rect = button.getBoundingClientRect();
    const pos = clampToViewport(event.clientX - offsetX, event.clientY - offsetY, {
      width: rect.width,
      height: rect.height,
    });
    placeButton(button, pos.left, pos.top);
    // 触边后按钮会落后于指针，重算抓取偏移，往回拖时才不会「黏住不动」
    offsetX = event.clientX - pos.left;
    offsetY = event.clientY - pos.top;
  });

  button.addEventListener('pointerup', finishPress);
  button.addEventListener('pointercancel', finishPress);

  // 视口变化后可能把按钮留在屏幕外，重新夹一次
  window.addEventListener('resize', () => {
    const rect = button.getBoundingClientRect();
    if (!button.style.left) {
      return;
    }
    const pos = clampToViewport(rect.left, rect.top, { width: rect.width, height: rect.height });
    placeButton(button, pos.left, pos.top);
  });

  return () => {
    const suppressed = suppressClick;
    suppressClick = false;
    return suppressed;
  };
}
