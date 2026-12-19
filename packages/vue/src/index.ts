import { setDocxAdapter } from '@ocean-office-viewer/core';
import { mountDocxAdapter } from './docxAdapter';
import './style.css';

setDocxAdapter(mountDocxAdapter);

export { default as OfficeViewer } from './OfficeViewer.vue';
export { useOfficeViewer } from './useOfficeViewer';
export type { UseOfficeViewerOptions } from './useOfficeViewer';
export { mountDocxAdapter } from './docxAdapter';
