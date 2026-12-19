import { installNodeBuffer } from '../node_buffer';

type ExcelJSModule = typeof import('@cweijan/exceljs').default;
type JSZipModule = typeof import('jszip');

let excelJsPromise: Promise<ExcelJSModule> | undefined;
let zipPromise: Promise<JSZipModule> | undefined;

function enableNodeBuffer(zip: JSZipModule): JSZipModule {
  const support = (zip as JSZipModule & { support?: { nodebuffer?: boolean } }).support;
  if (support) support.nodebuffer = true;
  return zip;
}

/**
 * ExcelJS's browser build reads zip entries as `nodebuffer`.
 * JSZip latches that flag off when the module is an ES module and `Buffer`
 * is only a global, so the shared support object is turned on after import.
 */
export function loadExcelJS(): Promise<ExcelJSModule> {
  installNodeBuffer();
  excelJsPromise ??= loadJSZip().then(() => import('@cweijan/exceljs')).then((mod) => mod.default);
  return excelJsPromise;
}

/** Load JSZip and enable the nodebuffer path the Excel reader needs. */
export function loadJSZip(): Promise<JSZipModule> {
  installNodeBuffer();
  zipPromise ??= import('jszip').then((mod) => {
    const wrapped = mod as JSZipModule & { default?: JSZipModule };
    return enableNodeBuffer(wrapped.default ?? wrapped);
  });
  return zipPromise;
}
