import { extensionOf } from './builtin_types';
import type { PreviewTypeLike, ViewerPlugin } from './types';

const extraLabels = new Map<string, string>();

/** Lets plugin packages contribute labels for `getTypeLabel` without wrapping the component. */
export function registerTypeLabel(type: string, label: string): void {
  extraLabels.set(type, label);
}

export function labelForType(type: PreviewTypeLike, builtinLabel?: string): string {
  return builtinLabel || extraLabels.get(type) || type;
}

export function matchPlugin(fileName: string, plugins: ViewerPlugin[] | undefined): ViewerPlugin | undefined {
  if (!plugins?.length) return undefined;
  const ext = extensionOf(fileName);
  return plugins.find((plugin) =>
    plugin.extensions.some((item) => item.toLowerCase() === ext),
  );
}

export function findPluginByType(type: string, plugins: ViewerPlugin[] | undefined): ViewerPlugin | undefined {
  return plugins?.find((plugin) => plugin.type === type);
}
