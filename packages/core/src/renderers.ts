import { getRenderer, RENDERERS } from './adapters';
import { lookupExtension } from './builtin_types';
import { detectType, prepareSource } from './loader';
import { installNodeBuffer } from './node_buffer';
import { findPluginByType, labelForType, matchPlugin } from './plugins';
import type {
  PreviewTypeLike,
  RendererOptions,
  RenderPayload,
  RenderResult,
  ViewerPlugin,
} from './types';

export async function render(payload: RenderPayload, options: RendererOptions): Promise<RenderResult> {
  installNodeBuffer();
  const fileName = payload.fileName || (typeof payload.source === 'string' ? payload.source : 'document');
  const plugins = options.plugins ?? [];
  const type = resolveType(fileName, payload.type, plugins);
  const definition = getRenderer(type, plugins) ?? (type === 'unknown' ? RENDERERS.text : undefined);
  if (!definition) {
    throw new Error(`No renderer registered for "${type}"`);
  }
  const prepared = await prepareSource(payload.source, fileName, type);
  const enriched: RenderPayload = {
    ...payload,
    fileName: prepared.fileName,
    bytes: prepared.bytes,
    sourceUrl: prepared.sourceUrl,
    type,
    readOnly: payload.readOnly ?? options.readOnly ?? true,
  };
  const handle = await definition.create(enriched, options);
  return { type: definition.type, ...handle };
}

function resolveType(fileName: string, forced: PreviewTypeLike | undefined, plugins: ViewerPlugin[]): PreviewTypeLike {
  if (forced) return forced;
  const plugin = matchPlugin(fileName, plugins) ?? findPluginByType(detectType(fileName, plugins), plugins);
  if (plugin) return plugin.type;
  return lookupExtension(fileName)?.type ?? detectType(fileName, plugins);
}

export function getTypeLabel(type: PreviewTypeLike): string {
  return labelForType(type, RENDERERS[type]?.label);
}
