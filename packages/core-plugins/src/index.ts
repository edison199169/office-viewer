import { registerTypeLabel } from '@ocean-office-viewer/core';
import { configTextPlugin } from './plugins/config_text';
import { jsonPlugin } from './plugins/json';

registerTypeLabel(jsonPlugin.type, jsonPlugin.label);
registerTypeLabel(configTextPlugin.type, configTextPlugin.label);

export { jsonPlugin, configTextPlugin };
