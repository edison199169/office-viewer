# Restore notes

The monorepo was rebuilt from two sources that were already in this directory:

- `office-viewer.md` — a file-contents extract of 278 paths under `extract/`. Text bodies were copied verbatim. Binary sections only had a 16-byte header (`897d1c` … `1f000400`) and were not recoverable.
- `README.md` — the reconstruction spec. The extract also listed `extract/README.md` (44699 bytes) as binary, so that body was never written and this file was left as it was.

`office-viewer.md` and `README.md` were not deleted or replaced. No git commit was created.

Parser: `_restore/parse_extract.py`. Machine-readable result: `_restore/parse-report.json`.

## Verbatim text (128 files, sizes matched)

Every restored text file’s UTF-8 byte length equals the `Size:` reported in the extract. There were **0 size mismatches**.

The extract report uses CRLF. 124 files matched after converting the fenced body to LF and dropping a trailing newline (`lf-strip-final`). 4 files matched after keeping CRLF and dropping a trailing CRLF (`strip-final-crlf`): `tsconfig.base.json` and the LICENSE files under `packages/core`, `packages/vue`, and `packages/react`.

What came across as text:

- Root `package.json`, `pnpm-lock.yaml`, `tsconfig.base.json`, `build-core.bat`, `build-frameworks.bat`, `start-vue.bat`, `start-react.bat`
- `apps/vue-demo/package.json`
- `apps/react-demo/package.json`, `src/App.tsx`, `src/main.tsx`
- `packages/core/package.json`, `tsconfig.json`, `LICENSE`, and the x-spreadsheet JavaScript engine under `packages/core/src/excel/spreadsheet/` (algorithm, canvas, component, core, locale, `config.js`). The spreadsheet class file `index.ts` was not in that set.
- `packages/core-plugins/package.json`, `tsconfig.json`
- `packages/vue/package.json`, `tsconfig.json`, `LICENSE`
- `packages/react/package.json`, `tsconfig.json`, `LICENSE`, `src/OfficeViewer.tsx`, `src/docxAdapter.tsx`

The full path list is the `restored` array in `_restore/parse-report.json`.

## Reconstructed because the extract had no body (149 files)

These follow the README architecture and the package manifests, demo imports, and export maps that were restored as text. They are working source, not the original bytes. Original reported sizes are in `_restore/parse-report.json` under `missing`.

- Workspace and repo files: `.gitignore`, `.gitlab-ci.yml`, `LICENSE`, `NOTICE`, `pnpm-workspace.yaml`
- Vue demo: `index.html`, `vite.config.ts`, `src/main.ts`, `src/App.vue` (same flow as the restored React demo)
- React demo: `index.html`, `vite.config.ts`
- `@office-viewer/core`: public entry (`src/index.ts`, `renderers.ts`, `adapters.ts`, `loader.ts`, `types.ts`, `builtin_types.ts`), one renderer per README format, Word adapter helpers, Excel parser plus a `Spreadsheet` glue class around the restored x-spreadsheet engine, Vite config, and `scripts/`
- `@office-viewer/core-plugins`: `jsonPlugin` and `configTextPlugin`
- `@office-viewer/vue` and `@office-viewer/react`: package entries, `useOfficeViewer`, Vue `OfficeViewer.vue` and `docxAdapter.ts`, Vite configs, type-emit scripts. React `OfficeViewer.tsx` and `docxAdapter.tsx` were not rewritten.

`README.md` is the 150th path that had no extract body. It was kept.

Also added, and not part of the 278-path index:

- `.npmrc` so `pnpm install` can resolve the workspace peers
- `.github/workflows/ci.yml`, a GitHub Actions form of the README’s verify / pack / publish pipeline
- `packages/core/src/excel/spreadsheet/index.css` and `styles.ts`, because the original `index.less` body was missing and the engine needs injected CSS
- `packages/core/src/style.css`, `packages/vue/src/style.css`, `packages/react/src/style.css`
- 16 sample files in each of `apps/vue-demo/public/samples` and `apps/react-demo/public/samples`, written by `packages/core/scripts/generate-demo-samples.mjs`

Toolbar SVGs under `packages/core/src/excel/spreadsheet/assets/icons/` are small reconstructed stroke icons. `index.less` and `codicon-fallback.less` are short stand-ins for the missing stylesheets. None of these are the original wrapped bytes.

## Gaps that cannot be recovered

- The ~150 binary payloads. The wrapper is not gzip or zlib, and the markdown does not contain the bytes.
- The original root README (44699 bytes). This directory’s `README.md` is the spec that was already here.
- The original `pnpm-workspace.yaml` (4139 bytes). The file here is a short workspace definition (`packages/*`, `apps/*`).
- The original spreadsheet LESS (37097 bytes), icon SVGs, and `codicon-fallback.less`. The grid still renders through the restored engine plus the shorter CSS above.
- The original sample generators (`generate-demo-samples.mjs` was 32889 bytes, `generate-media-samples.mjs` 19703, `record-webm-sample.mjs` 10202). The scripts here write small local samples. They do not download remote media, write MPEG-TS segments, or record `sample.webm`.
- `libarchive-wasm`’s browser bundle still references Node `fs`, `path`, and `crypto`, so RAR/7z listing can fail in the browser even though zip and tar paths are implemented.
- Legacy `.doc` is OLE/FIB text extraction, not Word layout. `.ogv` falls back to audio. WOFF2 preview is a FontFace sample. HLS needs a real URL, not an empty buffer.

## Install and build

`corepack pnpm install` completed with pnpm 10.9.0. The restored `pnpm-lock.yaml` was already up to date (332 packages). It was not rewritten.

Package builds were run with `pnpm --filter`, not the root `pnpm -r build` script (that script calls `pnpm -r build` and would recurse). These succeeded:

- `@office-viewer/core`
- `@office-viewer/core-plugins`
- `@office-viewer/vue`
- `@office-viewer/react`
- `@office-viewer/vue-demo`
- `@office-viewer/react-demo`

Vue preview was serving `http://127.0.0.1:4173/` and the sample files under `/samples/` (markdown, docx, xlsx, pdf) returned HTTP 200. An in-browser click-through of the viewer was not run.

## Excel preview port (cweijan/vscode-office)

Upstream is https://github.com/cweijan/vscode-office, default branch `main`, MIT License, Copyright (c) 2020 Weijan Chen. Only the browser preview modules were copied. The VS Code extension host, commands, git history, telemetry, icon themes, and desktop-only tools were not copied.

Replaced the shallow SheetJS-only Excel reader with the extension's ExcelJS reader and the spreadsheet glue around the restored x-spreadsheet engine. The restored JavaScript engine files under `packages/core/src/excel/spreadsheet/` (algorithm, canvas, component, core, locale, `config.js`) were not rewritten. `spreadsheet/index.ts` was not in that verbatim set; it now follows the extension's glue. `index.less` and the toolbar SVGs replace the short stand-ins described above. `NOTICE` records the copyright.

Browser adaptation that the extension does not need: ExcelJS and JSZip are loaded after the `buffer` polyfill, and `JSZip.support.nodebuffer` is turned on, because the browser build reads zip entries as `nodebuffer` and an ES module does not see a global `Buffer` when JSZip latches that flag.

`@office-viewer/core` typecheck and `vite build` succeeded after that change. The Vue demo was restarted on `http://127.0.0.1:5180/`.

Checked in the browser:

- `/?doc=sample.docx` shows 样例标题, the outline sentence, 只读, and Rendered. No error overlay.
- `/?doc=sample.xlsx` shows the Scores sheet. The formula bar reads A1 `name`. The canvas has painted cell ink and no nodebuffer error.
- `/?doc=sample.pdf` shows “Office Viewer PDF sample”, page 1 of 1, and a 765×990 canvas. Rendered, no error overlay.

## Markdown WYSIWYG and XMind editing

`corepack pnpm --filter @office-viewer/core add vditor` (pnpm 10.9.0) added `vditor@4.0.1` and rewrote the restored `pnpm-lock.yaml`. That lockfile update is from pnpm, not a hand edit.

Markdown no longer uses `marked` as the document surface. The renderer mounts Vditor in `wysiwyg` mode (instant mode is `ir`, via `typeOptions.markdown.mode` and the editor’s edit-mode control), locale `zh_CN`, and `save()` returns the edited markdown. XMind uses mind-elixir with editing, the zh_CN context menu, and `save()` writes the map back to `.xmind`. `sample.xmind` was added under both demo `public/samples` folders. Word is still `@eigenpal/docx-editor`.

XMind canvas height follows the preview area (`ResizeObserver` on the viewer container, map root `height: 100%`). Default background is white; `typeOptions.xmind.background` and the toolbar/demo background selects switch it without reloading the file.
