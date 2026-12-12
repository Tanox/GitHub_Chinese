/**
 * 工作台导航定义
 * @file src/components/navItems.ts
 * @version 1.13.8
 * @description 顶部导航（桌面 / 移动端共用）的唯一导航数据源，避免两处各写一份而漂移
 */

export type NavSection = 'console' | 'overview' | 'coverage' | 'dictionary' | 'dict-manage';

export interface NavItem {
  key: NavSection;
  label: string;
  href: string;
}

/** 导航项（静态常量） */
export const NAV_ITEMS: NavItem[] = [
  { key: 'console', label: '采集控制台', href: '/' },
  { key: 'overview', label: '项目概览', href: '/overview' },
  { key: 'coverage', label: '覆盖率', href: '/coverage' },
  { key: 'dictionary', label: '词典助手', href: '/dictionary' },
  { key: 'dict-manage', label: '词库管理', href: '/dictionary/manage' },
];

/** 页眉顶栏导航（包含全部 5 个项目板块） */
export const HEADER_NAV_ITEMS = NAV_ITEMS;

/**
 * 页脚导航：长页面滚动到底部后提供高频入口，与顶栏共用同一份 NavItem 定义，避免标签/路径漂移。
 * 只精选 3 项，避免页脚与顶栏 5 项完全重复造成视觉噪音。
 */
export const FOOTER_NAV_ITEMS: NavItem[] = [
  NAV_ITEMS[1], // 项目概览
  NAV_ITEMS[2], // 覆盖率
  NAV_ITEMS[4], // 词库管理
];
