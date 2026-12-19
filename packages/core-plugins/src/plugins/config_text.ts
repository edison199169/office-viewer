import type { ViewerPlugin } from '@ocean-office-viewer/core';
import { mountText } from './json';

export const configTextPlugin: ViewerPlugin = {
  type: 'config',
  label: 'Config',
  extensions: ['.ini', '.conf', '.toml', '.properties', '.cfg'],
  editable: true,
  create: (payload, options) => mountText(payload, options, 'text/plain', false),
};
