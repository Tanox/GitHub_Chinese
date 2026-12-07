/**
 * 配置界面通用 DOM 构建原语
 * @file src/userscript/ui/components/dom.js
 * @description configUI/renderer 与 perfPanel 此前各自重复拼装 section / item 结构，
 *   这里收敛为三个原语，保证两个面板的层级与类名一致。
 */

const SECTION_CLASS = 'github-i18n-config-section';
const ITEM_CLASS = 'github-i18n-config-item';
const LABEL_CLASS = 'github-i18n-config-label';
const DEFAULT_EMOJI_COLOR = '#d29922';

/**
 * 创建配置分区（可选前置 emoji）
 * @param {string} title - 分区标题
 * @param {{emoji?: string, emojiColor?: string}} [options] - 标题前的 emoji
 * @returns {HTMLElement} 分区元素
 */
export function createSection(title, options = {}) {
  const section = document.createElement('div');
  section.className = SECTION_CLASS;

  const heading = document.createElement('h4');
  if (options.emoji) {
    const badge = document.createElement('span');
    badge.style.color = options.emojiColor || DEFAULT_EMOJI_COLOR;
    badge.textContent = options.emoji;
    heading.appendChild(badge);
    heading.appendChild(document.createTextNode(` ${title}`));
  } else {
    heading.textContent = title;
  }

  section.appendChild(heading);
  return section;
}

/**
 * 创建一行配置项容器
 * @returns {HTMLElement} 行容器
 */
export function createItemRow() {
  const row = document.createElement('div');
  row.className = ITEM_CLASS;
  return row;
}

/**
 * 创建勾选项（label 包裹 checkbox 与文案）
 * @param {{id: string, label: string, checked?: boolean}} item - 勾选项配置
 * @returns {HTMLElement} 行容器
 */
export function createCheckboxItem(item) {
  const row = createItemRow();

  const label = document.createElement('label');
  label.className = LABEL_CLASS;

  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = item.id;
  input.checked = Boolean(item.checked);

  label.appendChild(input);
  label.appendChild(document.createTextNode(item.label));
  row.appendChild(label);

  return row;
}

/**
 * 创建「标签 + 数值」行（数值元素由调用方后续填充）
 * @param {string} labelText - 标签文案
 * @param {string} valueId - 数值元素 id
 * @returns {{row: HTMLElement, value: HTMLElement}} 行容器与数值元素
 */
export function createTextItem(labelText, valueId) {
  const row = createItemRow();

  const label = document.createElement('span');
  label.className = LABEL_CLASS;
  label.textContent = labelText;

  const value = document.createElement('span');
  value.id = valueId;

  row.appendChild(label);
  row.appendChild(value);

  return { row, value };
}
