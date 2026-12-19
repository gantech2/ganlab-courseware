/* GL-PHY-05 课程入口：把 manifest、纯模型与渲染场景组装给通用工作台模板。 */
import { manifest } from './manifest.js';
import * as model from './model.js';
import { createScene } from './scene.js';

export default { manifest, model, createScene };