/**
 * 虚拟DOM模块
 * @file src\userscript\core\virtualDom\index.js
 */
import { VirtualDomManager } from './manager.js';

const virtualDomManager = new VirtualDomManager();

export default virtualDomManager;
export { VirtualDomManager };
