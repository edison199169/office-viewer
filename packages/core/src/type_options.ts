import type { PreviewTypeLike, ViewerTypeOptions } from './types';

export function typeOptionsFor<T>(
  type: PreviewTypeLike,
  options: ViewerTypeOptions | undefined,
): T {
  const bag = (options as Record<string, T> | undefined)?.[type];
  if (!bag || typeof bag !== 'object') return {} as T;
  return bag;
}
