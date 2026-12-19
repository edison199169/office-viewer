import { RENDERERS } from './adapters';
import type { ViewerPlugin } from './types';

/**
 * Registration surface kept for hosts that add a format the way the README shows:
 * `RENDERERS.myType = { type, label, extensions, editable, create }`.
 */
export function registerRenderer(plugin: ViewerPlugin): void {
  RENDERERS[plugin.type] = plugin;
}

export function listRenderers(): ViewerPlugin[] {
  return Object.values(RENDERERS);
}
