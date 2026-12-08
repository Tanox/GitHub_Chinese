/**
 * GitHub 中文翻译配置界面模块
 * @file src\userscript\ui\configUI\index.js
 */

import { CONFIG } from '../../config/index.js';
import { addConfigUIStyles } from '../styles/configUI/index.js';
import { updatePerformanceStats } from '../components/perfPanel.js';
import { configStore } from './store.js';
import { configRenderer } from './renderer.js';
import { configBootstrap } from './bootstrap.js';

class ConfigUI {
  constructor() {
    this.config = CONFIG;
    this.userConfig = {};
    this.isOpen = false;
    this.container = null;
    this.settings = configStore.loadUserSettings();
    /** 启动时的已存配置必须进入 merge，否则面板里改过的开关重启即失效 */
    this.userConfig = this.settings;
    this.eventListeners = [];
    /** @type {null | (() => Promise<void>)} 翻译动作，由装配根注入，避免 UI 直连核心门面 */
    this.translateAction = null;
  }

  /**
   * 注入翻译动作（由 main/lifecycle 装配时调用）
   * @param {() => Promise<void>} fn - 执行一次全页翻译
   */
  setTranslateAction(fn) {
    this.translateAction = typeof fn === 'function' ? fn : null;
  }

  /**
   * 初始化配置界面：合并用户配置、注册脚本菜单、创建浮动入口按钮
   */
  init() {
    this.mergeUserConfig();

    configBootstrap.registerMenuCommands({
      open: () => this.show(),
      translate: () => this.translateAction?.(),
    });

    configBootstrap.createFloatingButton(() => this.toggle());
  }

  cleanup() {
    this.hide();
    this.cleanupEventListeners();
    configBootstrap.removeFloatingButton();
    this.container = null;
  }

  saveUserSettings(settings) {
    // store 返回落盘用的嵌套结构，直接作为下次 merge 的来源
    this.userConfig = configStore.saveUserSettings(settings);
    this.mergeUserConfig();
  }

  mergeUserConfig() {
    configStore.mergeUserConfig(CONFIG, this.userConfig);
  }

  createUI() {
    if (this.container) return;

    this.container = document.createElement('div');
    this.container.className = 'github-i18n-config-container';

    const configPanel = document.createElement('div');
    configPanel.className = 'github-i18n-config-panel';

    const header = configRenderer.createHeader();
    const content = configRenderer.createContent(this.config);
    const footer = configRenderer.createFooter();

    configPanel.appendChild(header);
    configPanel.appendChild(content);
    configPanel.appendChild(footer);

    this.container.appendChild(configPanel);

    addConfigUIStyles();
    this.addEventListeners();
  }

  show() {
    if (!this.container) {
      this.createUI();
    }

    document.body.appendChild(this.container);
    this.isOpen = true;

    setTimeout(() => {
      updatePerformanceStats();
    }, 100);
  }

  hide() {
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
    this.isOpen = false;
  }

  toggle() {
    if (this.isOpen) {
      this.hide();
    } else {
      this.show();
    }
  }

  addEventListeners() {
    if (!this.container) return;

    const closeBtn = this.container.querySelector('.github-i18n-config-close');
    const saveBtn = this.container.querySelector('.github-i18n-config-save');
    const resetBtn = this.container.querySelector('.github-i18n-config-reset');
    const cancelBtn = this.container.querySelector('.github-i18n-config-cancel');

    const handleClose = () => this.hide();
    const handleSave = () => this.handleSave();
    const handleReset = () => this.handleReset();
    const handleContainerClick = (e) => {
      if (e.target === this.container) {
        this.hide();
      }
    };

    closeBtn?.addEventListener('click', handleClose);
    saveBtn?.addEventListener('click', handleSave);
    resetBtn?.addEventListener('click', handleReset);
    cancelBtn?.addEventListener('click', handleClose);
    this.container?.addEventListener('click', handleContainerClick);

    this.eventListeners.push(
      { element: closeBtn, event: 'click', handler: handleClose },
      { element: saveBtn, event: 'click', handler: handleSave },
      { element: resetBtn, event: 'click', handler: handleReset },
      { element: cancelBtn, event: 'click', handler: handleClose },
      { element: this.container, event: 'click', handler: handleContainerClick },
    );
  }

  cleanupEventListeners() {
    this.eventListeners.forEach(({ element, event, handler }) => {
      element?.removeEventListener(event, handler);
    });
    this.eventListeners = [];
  }

  handleSave() {
    const settings = {
      debugMode: document.getElementById('github-i18n-debug-mode')?.checked || false,
      enablePartialMatch:
        document.getElementById('github-i18n-enable-partial-match')?.checked || false,
      enableContentTranslation:
        document.getElementById('github-i18n-content-translation')?.checked || false,
      autoUpdate: document.getElementById('github-i18n-auto-update')?.checked || false,
      enableTranslationCache:
        document.getElementById('github-i18n-translation-cache')?.checked || false,
      enableVirtualDom: document.getElementById('github-i18n-virtual-dom')?.checked || false,
    };

    // 写入消费方实际读取的路径（此前写成 CONFIG 顶层键，4 个开关均为空操作）
    CONFIG.debugMode = settings.debugMode;
    CONFIG.performance.enablePartialMatch = settings.enablePartialMatch;
    CONFIG.performance.enableContentTranslation = settings.enableContentTranslation;
    CONFIG.performance.enableTranslationCache = settings.enableTranslationCache;
    CONFIG.performance.enableVirtualDom = settings.enableVirtualDom;
    CONFIG.updateCheck.enabled = settings.autoUpdate;

    this.saveUserSettings(settings);
    this.hide();
  }

  handleReset() {
    configStore.resetUserSettings();
    this.userConfig = {};
    this.settings = {};
    this.hide();
  }
}

/** 全局配置界面单例（供脚本生命周期与菜单调用） */
const configUI = new ConfigUI();

export { ConfigUI, configUI };
