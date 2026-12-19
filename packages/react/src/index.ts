import { setDocxAdapter } from '@ocean-office-viewer/core';
import { mountDocxAdapter } from './docxAdapter';
import './style.css';

setDocxAdapter(mountDocxAdapter);

export { OfficeViewer } from './OfficeViewer';
export type { OfficeViewerProps } from './OfficeViewer';
export { useOfficeViewer } from './useOfficeViewer';
export type { UseOfficeViewerOptions } from './useOfficeViewer';
export { mountDocxAdapter } from './docxAdapter';
