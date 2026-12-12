import { createView } from './cozy-view.js';
import { createController } from './scene-controller.js';

export function createWorld(canvas, config, area) {
  return createController(canvas, config, area, createView(canvas, area));
}
