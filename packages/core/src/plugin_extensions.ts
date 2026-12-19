/**
 * Extensions that builtin renderers intentionally do not claim.
 * The demo turns these on through `@ocean-office-viewer/core-plugins`.
 */
export const PLUGIN_ONLY_EXTENSIONS = ['.json', '.ini', '.conf', '.toml', '.properties', '.cfg'] as const;

export function isPluginOnlyExtension(extension: string): boolean {
  return (PLUGIN_ONLY_EXTENSIONS as readonly string[]).includes(extension.toLowerCase());
}
