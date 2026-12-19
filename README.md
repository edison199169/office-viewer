# Office Viewer

在浏览器里预览与编辑 Office 文档的组件库。提供框架无关的 `@ocean-office-viewer/core`，以及开箱即用的 Vue 3 / React 组件包。

## 安装

npm 发布后：

```bash
pnpm add @ocean-office-viewer/vue vue
npm i @ocean-office-viewer/react react react-dom
pnpm add @ocean-office-viewer/core
pnpm add @ocean-office-viewer/core-plugins
```

npm 尚未发布时，从 GitHub Release 安装 tarball（`<tag>` / `<version>` 换成实际值，例如 `v1.0.0` / `1.0.0`）：

```bash
pnpm add https://github.com/edison199169/office-viewer/releases/download/<tag>/ocean-office-viewer-vue-<version>.tgz
npm i https://github.com/edison199169/office-viewer/releases/download/<tag>/ocean-office-viewer-react-<version>.tgz
npm i https://github.com/edison199169/office-viewer/releases/download/<tag>/ocean-office-viewer-core-<version>.tgz
pnpm add https://github.com/edison199169/office-viewer/releases/download/<tag>/ocean-office-viewer-core-plugins-<version>.tgz
```

---

## 特性

- **30+ 扩展名、18 类格式**：Word / Excel / PowerPoint / PDF / EPUB / 图片 / 视频 / 音频 / PSD / XMind / Parquet / 字体 / ICNS / 压缩包 / Markdown / HTML / HTTP / Java class。
- **Excel 排版与真 Excel 对齐**：列宽按最大数字宽度(MDW)换算、行距按中西文字体分别取值、换行与文字溢出规则同 Excel、主题字体解析为具体字体名、行高按换行自动增高。
- **可编辑**：Word、Excel、Markdown、XMind 四类支持编辑，并各自提供导出/保存。
- **统一 Office 观感**：工具栏、工作区、状态栏共用同一套外壳样式；样式表随渲染器注入，**不要求宿主额外引入 CSS**，也不会污染宿主页面。
- **按需加载**：每个格式一个动态 chunk，未打开的格式不会进首屏包体。

---

## 支持格式

| 类别         | 扩展名                                                                                                  | 渲染实现                                                  | 可编辑         |
| ------------ | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | -------------- |
| Word         | `.docx` `.dotx` `.docm`                                                                           | docx-editor（@eigenpal）                                  | ✅             |
| Word（旧版） | `.doc`                                                                                                | 自实现 OLE + FIB 解析，提取正文纯文本                     | ❌（只读文本） |
| Excel        | `.xlsx` `.xlsm` `.xlsb` `.xls` `.ods` `.csv` `.tsv`                                       | SheetJS 解析 + x-spreadsheet 渲染                         | ✅             |
| PowerPoint   | `.pptx` `.pptm`                                                                                     | pptxviewjs                                                | ❌             |
| PDF          | `.pdf`                                                                                                | pdf.js                                                    | ❌             |
| EPUB         | `.epub`                                                                                               | epub.js                                                   | ❌             |
| 图片         | `.png` `.jpg` `.jpeg` `.jfif` `.gif` `.webp` `.bmp` `.ico` `.tiff` `.tif` `.avif` | 浏览器原生（HEIC/HEIF 走 libheif，TIFF 走 utif）          | ❌             |
| SVG          | `.svg`                                                                                                | 内置渲染                                                  | ❌             |
| 视频         | `.mp4` `.m4v` `.webm` `.ogv` `.mov` `.mkv` `.3gp`                                         | HTML5 `<video>`（`.ogv` 抽出音轨播放）                | ❌             |
| 视频         | `.m3u8`                                                                                               | hls.js（MSE，桌面 Chrome 无原生 HLS）                     | ❌             |
| 音频         | `.mp3` `.wav` `.ogg` `.oga` `.opus` `.flac` `.m4a` `.aac`                               | HTML5 `<audio>`                                         | ❌             |
| 音频         | `.aif` `.aiff`                                                                                      | 自解析 AIFF/AIFC 并转 WAV 后播放（Chrome 无 AIFF 解码器） | ❌             |
| PSD          | `.psd`                                                                                                | ag-psd                                                    | ❌             |
| XMind        | `.xmind`                                                                                              | mind-elixir + import-xmind                                | ✅             |
| Parquet      | `.parquet`                                                                                            | hyparquet                                                 | ❌             |
| 字体         | `.ttf` `.otf` `.woff`                                                                             | opentype.js                                               | ❌             |
| 字体         | `.woff2`                                                                                              | 浏览器原生 FontFace（渲染样张）                           | ❌             |
| ICNS         | `.icns`                                                                                               | 内置渲染                                                  | ❌             |
| 压缩包       | `.zip` `.jar` `.vsix` `.apk` `.tar` `.tar.gz` `.tgz`                                      | JSZip + 内置 tar 解析                                     | ❌             |
| 压缩包       | `.rar` `.7z`                                                                                        | libarchive（WASM）                                        | ❌             |
| Markdown     | `.md` `.markdown`                                                                                   | 内置 md 渲染 + 源码编辑                                   | ✅             |
| HTML         | `.html` `.htm`                                                                                      | 内置渲染（沙箱 iframe）                                   | ❌             |
| HTTP         | `.http` `.rest`                                                                                     | 内置渲染                                                  | ❌             |
| Java         | `.class`                                                                                              | 内置反编译                                                | ❌             |

---

## 架构

```
viewer/
├─ packages/
│  ├─ core/                  # 框架无关内核
│  │  ├─ src/
│  │  │  ├─ loader.ts        # 扩展名 → 类型识别、字节读取
│  │  │  ├─ adapters.ts      # 渲染器注册表（懒加载）
│  │  │  ├─ types.ts         # 公共类型契约
│  │  │  ├─ ui/office_chrome.ts   # 共用 Office 外壳（工具栏/工作区/状态栏）
│  │  │  └─ <format>/renderer.ts  # 各格式渲染器
│  │  │     ├─ excel/        # 解析器 + x-spreadsheet 引擎 + 导出 xlsx
│  │  │     ├─ docx/         # docx-editor 适配 + 文档预处理（主题字体/标准样式）
│  │  │     ├─ pptx/ media/ image/ compress/ …
│  │  └─ scripts/            # 样例生成脚本
│  ├─ vue/                   # Vue 3 组件包
│  └─ react/                 # React 组件包
└─ apps/
   ├─ vue-demo/              # Vue 3 示例
   └─ react-demo/            # React 示例
```

### 渲染流程

```
source(URL/ArrayBuffer/Blob)
   → loader.detectType(fileName)          扩展名 → PreviewType
   → RENDERERS[type].create(...)          注册表取渲染器（dynamic import 懒加载）
   → renderer(payload, options)           构建 DOM 树并挂载到 container
```

### 关键实现

**样式注入**：x-spreadsheet 的引擎样式表原本只随包发布，宿主不引就会丢失（滚动容器没有 `overflow: scroll`、标签栏破版、选中框无样式）。
现在引擎样式表用 Vite 的 `?inline` 以字符串形式随渲染器注入（`packages/core/src/excel/spreadsheet/styles.ts`），
只注入一次、不污染宿主页面；同样的机制用于 mind-elixir 的样式表。

**Excel 与 Office 对齐**（`packages/core/src/excel/parser/excel_metrics.ts`）：

- 列宽：文件里的 `width` 已含内边距，像素宽 = `round(width × MDW)`；MDW 取 `baseColWidth`，缺省按正文字体推断（Calibri 7、宋体等中文字体 8）。
- 行距：中文正文字体 11pt → 13.5pt 行高，拉丁字体 → 15pt；换行行高与渲染共用同一套算法。
- 主题字体：`w:asciiTheme="minorHAnsi"` 与「主题 id 直接写成字体名」两种写法都解析成具体字体名。
- 文字溢出：不换行的文本按可用宽度裁剪（Excel 不加省略号），放不下的文字溢出到右侧空单元格。

**Word 文档预处理**（`packages/core/src/docx/docx_patches.ts`）：解析主题字体、并将内置样式名本地化后补齐 Word/WPS 的标准样式集
（正文、标题 1-9、引用、列表段落、页眉页脚、题注、目录等），使「选择段落样式」与 WPS 一致。

**Word 表格交互**（`packages/core/src/docx/docx_table.ts`、`docx_table_dialog.ts`）：编辑模式下光标落进表格时，
编辑器上方出现一条表格工具条——选择整表 / 选择行 / 选择列 / 上方插入行 / 下方插入行 / 左侧插入列 / 右侧插入列 /
平均分布各列 / 表格属性（宽度类型、宽度、对齐方式），行为对齐 WPS。几点实现约束：

- 编辑器自带工具栏是横向滚动且会被裁切，工具条因此挂在 viewer 外壳里（与「可编辑模式」保存栏同层）。
- 表格右键菜单里的「选择整表」上游中文包未翻译（值为 `null`），由 `docx_i18n.ts` 补齐。
- 选中单元格必须用**编辑器那一份** prosemirror-tables：直接 `import 'prosemirror-tables'` 会拿到另一个类实例，
  编辑器的 tableEditing 插件识别不了（选区没有高亮）。这里借编辑器自带命令生成一次选区，从中取到它的类再复用。
- 表格宽度按 `columnWidths` 排版，只改 `width` 不生效，固定宽度时要按比例缩放各列。

**Word 左侧文档大纲**（`packages/core/src/docx/docx_outline.ts`）：外壳改成「左栏 + 主区」两列，左栏是自绘的
「文档大纲」（不是编辑器的浮动浮层），标题从编辑器文档里按 `outlineLevel` / `HeadingN` 样式 / 中文编号（一、（一））
三级规则抽取，点条目跳到对应位置。文档预处理阶段还会把 `heading N` 这类样式 id 标准化为 `HeadingN`、
为段落补 `outlineLvl`，让没有标准样式的公文也能列出层级。

大纲形态可配：`outlineMode`（vue/react 的 `OfficeViewer` 同名 prop，core 的 `RendererOptions` 也有）

- `'custom'`（默认）：用上面自绘的左侧栏；
- `'builtin'`：用编辑器自带的浮动大纲（挂在文档滚动区里，左右滚动时随内容一起移动），core 会在挂载后替用户点开一次，
  否则编辑器不会扫描标题、面板会是空的。编辑器自带的大纲入口按钮在 `'custom'` 模式下不显示。

**PDF 预览**（`packages/core/src/pdf/renderer.ts`）：左侧缩略图栏（懒渲染、点缩略图跳页）、文本层（可选中文案、
可复制）、工具栏（翻页、页码、缩放、旋转、打印）以及「»」次级工具栏（回到首页/末页、顺逆时针旋转、文档属性）；
打印时把全部页渲染到屏幕外容器再输出。

**PowerPoint 预览**（`packages/core/src/pptx/renderer.ts`）：左侧幻灯片缩略图预览区（WPS 风格），点击跳页。

**Excel 工作表管理**：引擎自带底部标签栏，右下角「＋」新建工作表，双击标签重命名、右键标签可复制/删除。

---

## 快速开始

环境：Node ≥ 18.18、pnpm ≥ 10。

```bash
pnpm install          # 安装依赖
pnpm build            # 构建 core → vue → react → 两个 demo
pnpm dev              # 启动 Vue 示例（默认 http://127.0.0.1:5180）
pnpm dev:react       # 启动 React 示例
pnpm typecheck       # 类型检查
```

### 生成测试样例

`apps/vue-demo/public/samples` 与 `apps/react-demo/public/samples`（构建时各自同步到同 app 的 `dist/samples`）覆盖了全部支持格式——**两个 demo 必须共用同一套样例**，少一个的那边在打包产物里会 404，页面上表现为 `Failed to fetch /samples/xxx`：

```bash
node packages/core/scripts/generate-demo-samples.mjs   # Office/图片/压缩包等
node packages/core/scripts/generate-media-samples.mjs  # 音视频（下载真实资产 + 本地合成）
node packages/core/scripts/record-webm-sample.mjs      # 用 MediaRecorder 录制 webm/opus
```

> 音视频脚本会联网下载真实资产（Apple bipbop 的 HLS 流、MDN 共享素材等），
> 下载结果缓存在 `packages/core/.media-cache`；断网时会跳过下载并保留既有样例。
> `.m3u8` 样例由 `sample.m3u8`（清单）+ `sample-seg0.ts`/`sample-seg1.ts`（两个 MPEG-TS 分片）组成——
> 分片必须是真正的 TS，hls.js 走 MSE 只认 TS/fMP4，把 `.mp4` 直接写进清单会被判成非法清单、播放必挂。

---

## 本地构建与在新项目中引入

本仓库是**在本地打包构建**后，再引入到业务项目的：包没有发布到 npm，产物落在 `packages/*/dist`。

### 1. 在本机构建

```bash
pnpm install
pnpm build          # 依次构建 core → vue → react → 两个示例应用
```

产物一览：

| 包                       | 产物目录                | 用途                                                         |
| ------------------------ | ----------------------- | ------------------------------------------------------------ |
| `@ocean-office-viewer/core`  | `packages/core/dist`  | 框架无关内核：类型识别、渲染器注册表、各格式渲染器、引擎样式 |
| `@ocean-office-viewer/vue`   | `packages/vue/dist`   | Vue 3 组件（含 `vue.css`）                                 |
| `@ocean-office-viewer/react` | `packages/react/dist` | React 组件（含 `react.css`）                               |

### 2. 打成 tarball 引入新项目（推荐）

```bash
cd packages/core  && pnpm pack    # → ocean-office-viewer-core-1.0.0.tgz
cd packages/vue   && pnpm pack    # → ocean-office-viewer-vue-1.0.0.tgz
cd packages/react && pnpm pack    # → ocean-office-viewer-react-1.0.0.tgz
```

在新项目里安装：

```bash
pnpm add /abs/path/ocean-office-viewer-core-1.0.0.tgz \
         /abs/path/ocean-office-viewer-vue-1.0.0.tgz
```

也可以直接指目录（软链方式，本仓库重新 build 后新项目立即生效）：

```bash
pnpm add file:/abs/path/to/viewer/packages/core \
         file:/abs/path/to/viewer/packages/vue
```

### 3. 直接拷贝产物（离线 / 无包管理环境）

```bash
mkdir -p new-app/vendor/office-viewer
cp -r packages/core  new-app/vendor/office-viewer/core   # 连 package.json 一起拷（exports 指向 dist/*）
cp -r packages/vue   new-app/vendor/office-viewer/vue
cp -r packages/react new-app/vendor/office-viewer/react
```

在新项目里用 alias 指过去（注意 `package.json` 的 `exports` 指向 `dist/*`）：

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const vendor = '/vendor/office-viewer';

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@ocean-office-viewer\/core$/, replacement: `${vendor}/core/index.js` },
      { find: /^@ocean-office-viewer\/core\/(.*)$/, replacement: `${vendor}/core/$1` },
      { find: /^@ocean-office-viewer\/vue$/, replacement: `${vendor}/vue/index.js` },
      { find: /^@ocean-office-viewer\/vue\/(.*)$/, replacement: `${vendor}/vue/$1` },
    ],
  },
});
```

### 4. 新项目构建时的几个要点

- **`?url` 资源由新项目的打包器解析**：`libarchive-wasm` 的 `.wasm`（`.rar`/`.7z` 用）与 `pdfjs-dist` 的 worker（PDF 用）在 core 包里是 `?url` 引用，打包时会被产出到**你项目**的 `assets/` 下，nginx 需保证 `/assets/` 可访问。Vite 默认即可；webpack 需要给 `.wasm` 配 `type: 'asset/resource'`。
- **全局 `Buffer` 由 core 自行补齐，不用你处理**：ExcelJS 解析 xlsx 会走 JSZip 的 nodebuffer 分支，而 JSZip 用 `typeof Buffer` 判断该分支能否使用——打包器会把 browserify 注入的 `Buffer` 丢掉，导致 `xlsx` 报 `nodebuffer is not supported by this platform`（dev 下 esbuild 会内联 polyfill，所以只有打包产物会挂）。core 已在 `packages/core/src/node_buffer.ts` 内联 `buffer` polyfill 并在入口装上全局 `Buffer`，使用方无需任何配置（webpack 用户也不要再手动 polyfill `buffer`）。
- **样式无需额外引入**：渲染器自带样式注入（`packages/core/src/excel/spreadsheet/styles.ts`），只在本仓库内注入一次、不污染宿主页面；若想统一覆盖引擎样式，再显式引 `@ocean-office-viewer/core/style.css`。
- **core 与 vue/react 要配套**：框架包依赖 core 的接口约定，两边请使用**同一次构建**的产物。
- **字体、图标等静态资源都在包内**，无需额外下载。

### 5. CI 中如何处理（指目录 / 软链方式）

#### 5.1 本仓库自带的 CI 流水线（`.gitlab-ci.yml`）

本仓库已带 GitLab CI，三个 stage：

| stage       | job         | 做什么                                                                                                                                                   | 产物                                                                            |
| ----------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `verify`  | `verify`  | `pnpm install --frozen-lockfile` → `pnpm typecheck` → `pnpm lint` → `pnpm build` → 产物体检（core/vue/react 的入口文件必须存在，缺一即失败） | 失败时保留 `packages/*/dist` 便于排查                                         |
| `pack`    | `pack`    | 重新构建 → `pnpm pack` 三个包到 `out/`                                                                                                              | `ocean-office-viewer-{core,vue,react}-1.0.0.tgz` 作为 GitLab Artifact（保留 30 天） |
| `publish` | `publish` | **仅 tag 触发、手动执行**：把 tarball 推到 GitLab Package Registry（不推公共 npm）                                                                 | 同上（保留 90 天）                                                              |

环境：Node 20 镜像 + corepack 固定 pnpm 10.9.0；pnpm store 落在仓库内（`.pnpm-store`）按分支缓存。
`verify` 的产物体检是刻意加的：pnpm 不会自动构建依赖包，缺了 `dist/` 时 tarball 会打成空壳。

**消费方怎么取产物**：

- **方式一：GitLab 制品下载**（无需任何 registry 配置）

  打开本仓库流水线 → `pack` job → Artifacts → 下载 `office-viewer-tarballs` → 解压得到 3 个 `.tgz` → 放进消费方的 `vendor/` 目录后安装：

  ```bash
  pnpm add ./vendor/ocean-office-viewer-core-1.0.0.tgz ./vendor/ocean-office-viewer-vue-1.0.0.tgz
  ```
- **方式二：Package Registry**（tag 流水线手动跑 `publish` 之后）

  ```ini
  # 消费方 .npmrc
  @ocean-office-viewer:registry=https://<gitlab-host>/api/v4/projects/<project-id>/packages/npm/
  //<gitlab-host>/api/v4/projects/<project-id>/packages/npm/:_authToken=${CI_JOB_TOKEN}
  ```

  ```bash
  pnpm add @ocean-office-viewer/core@1.0.0
  ```

  `CI_JOB_TOKEN` 需带 `api` scope；不配 registry 时用方式一即可。

#### 5.2 消费方 CI 的三条硬约束（指目录 / 软链方式）

**前提**：viewer 的构建产物由上面 5.1 的 `pack` job 产出（本地构建则用 `pnpm build`）；消费方若用「指目录」方式依赖，CI 上有三条硬约束：

1. **目录必须真实存在**：pnpm 对 `file:` / `link:` 依赖是**软链**（不是拷贝）→ CI 机器上没有该目录，`pnpm install` 直接失败。
2. **不会自动构建**：pnpm 不执行依赖包的 build → 被依赖包的 `dist/` 必须已构建，否则装上的是空壳（`exports` 指向 `dist/index.js`，文件却不存在）。
3. **路径要一致**：lockfile 里 `file:` 依赖记的是相对/绝对路径 → CI 的目录布局须与本地一致，否则 `--frozen-lockfile` 失败。

**推荐口径：本地开发用软链（即时生效），CI 用 tarball / 制品（可复现）**，两边用同一个版本号对齐。

**A. CI 里先构建 viewer 仓库**（适合 monorepo，或两个仓库同级检出的场景）

```yaml
# GitLab CI（消费方项目）
stages: [build, deploy]

viewer:
  stage: build
  script:
    - git clone --depth 1 -b v1.0.0 https://your.git/office-viewer.git vendor/office-viewer
    - cd vendor/office-viewer && pnpm install --frozen-lockfile && pnpm build
  artifacts:
    paths:
      - vendor/office-viewer/packages/core/dist
      - vendor/office-viewer/packages/vue/dist
    expire_in: 1 day

app:
  stage: build
  script:
    # 依赖写成相对路径，CI 与本地布局一致时 lockfile 可复用
    - pnpm install --no-frozen-lockfile
    - pnpm build
```

消费方 `package.json`：

```jsonc
{
  "dependencies": {
    "@ocean-office-viewer/core": "file:./vendor/office-viewer/packages/core",
    "@ocean-office-viewer/vue": "file:./vendor/office-viewer/packages/vue"
  }
}
```

**B. 用 tarball 制品（跨仓库最省事、最可复现）**

```yaml
# viewer 仓库（本仓库的 pack job，见 5.1）
pack:
  script:
    - pnpm install --frozen-lockfile
    - pnpm build
    - ( cd packages/core && pnpm pack --pack-destination $CI_PROJECT_DIR/out )
  artifacts:
    paths: [out/*.tgz]

# 消费方仓库
app:
  script:
    # 制品已在 vendor/ 里（流水线下载或 vendor 目录提交），写进 package.json 才能进 lockfile
    - pnpm add ./vendor/ocean-office-viewer-core-1.0.0.tgz ./vendor/ocean-office-viewer-vue-1.0.0.tgz
    - pnpm build
```

> tarball 依赖要写进 `package.json`（`"file:./vendor/ocean-office-viewer-core-1.0.0.tgz"`）并提交 lockfile，
> 否则每次 CI 都要 `--no-save`，`--frozen-lockfile` 的依赖安装阶段拿不到它。

**C. 把产物提交进消费方仓库（vendor 目录）**：CI 无需任何额外步骤；代价是每次升级 viewer 都要手工同步一次。

**其余容易踩的点**：

- **Docker 构建**：软链方式必须把 viewer 源码一起 `COPY` 进镜像（或在构建阶段先 `pnpm pack`、再 `COPY` tarball），否则镜像内 `node_modules` 的软链会指向不存在的路径。
- **缓存**：缓存 pnpm store（`pnpm store path`）；viewer 的 `dist` 可按 commit sha 缓存，避免重复构建。
- **版本对齐**：软链方式没有版本约束，CI 建议按 tag / commit sha 固定 clone（`git clone -b v1.0.0` 或 `--depth 1` + 指定 sha），否则每次构建结果都可能不同。
- **`?url` 资源**：core 包里的 wasm（`.rar`/`.7z`）与 pdf.js worker（PDF）在**消费方**的打包阶段解析并产出到消费方的 `assets/`，CI 无需额外拷贝，但 Docker 里要保证打包步骤执行。
- **lockfile**：`file:` 依赖在 lockfile 里的解析结果随路径变化；CI 目录布局与本地不一致时用 `--no-frozen-lockfile`，或统一使用相对路径（推荐）。

## 在项目中使用

### Vue 3

```vue
<script setup lang="ts">
import { OfficeViewer } from '@ocean-office-viewer/vue';
const source = '/samples/sample.docx';
</script>

<template>
  <OfficeViewer
    :source="source"
    file-name="sample.docx"
    :read-only="false"
    @ready="onReady"
    @error="onError"
    @page-change="onPageChange"
  />
</template>
```

### React

```tsx
import { OfficeViewer } from '@ocean-office-viewer/react';

<OfficeViewer
  source="/samples/sample.docx"
  fileName="sample.docx"
  readOnly={false}
  onReady={() => console.log('ok')}
  onError={(e) => console.error(e)}
  onPageChange={(p) => console.log(p.index, p.total)}
/>
```

### 框架无关（core）

```ts
import { render, detectType, toArrayBuffer } from '@ocean-office-viewer/core';

const container = document.querySelector('#viewer')!;
const bytes = await toArrayBuffer('/samples/sample.xlsx');

const handle = await render({
  source: bytes,
  fileName: 'sample.xlsx',
  readOnly: false
}, {
  container,
  readOnly: false
});

handle.destroy();
```

### 组件 API

| 名称             | 类型                                              | 说明                                              |
| ---------------- | ------------------------------------------------- | ------------------------------------------------- |
| `source`       | `string \| ArrayBuffer \| Uint8Array \| Blob`      | 文档来源，URL 会被自动 fetch                      |
| `fileName`     | `string`                                        | 用于类型识别与下载命名                            |
| `type`         | `PreviewType`                                   | 强制指定类型，跳过扩展名识别                      |
| `readOnly`     | `boolean`                                       | 只读模式；`false` 时 Word/Excel/Markdown/XMind 可编辑 |
| `zoom`         | `number`                                        | 初始缩放                                          |
| `theme`        | `'light' \| 'dark'`                              | 主题                                              |
| `pdfWorkerSrc` | `string`                                        | 自定义 pdf.js worker 地址（默认用打包进来的）     |
| `showToolbar`  | `boolean`                                       | 是否显示顶部工具栏                                |
| `@ready`       | `() => void`                                    | 渲染完成                                          |
| `@error`       | `(e: Error) => void`                            | 渲染失败                                          |
| `@page-change` | `(p: { index: number; total: number }) => void` | 页/张/表切换                                      |

### 自定义渲染器

向 `RENDERERS` 注册表追加一项即可（`packages/core/src/adapters.ts`）：

```ts
RENDERERS.myType = {
  type: 'myType',
  label: 'My Format',
  extensions: ['.myf'],
  editable: false,
  create: async (payload, options) => {
    const el = document.createElement('div');
    options.container.appendChild(el);
    return { destroy: () => el.remove() };
  }
};
```

---

## 部署

### 产物结构

`pnpm build` 后：

```
packages/core/dist/
├─ index.js               # 主入口（含注册表）
├─ <format>/*.js          # 各格式的懒加载 chunk
├─ core.css               # 引擎样式表（可选引入，见下）
└─ assets/…               # 由使用方打包器产生的 wasm 等资源
```

> **样式**：渲染器自带样式注入，正常使用**不需要**额外引 CSS；
> 若宿主要统一控制引擎样式，可再引入 `@ocean-office-viewer/core/style.css`。

### nginx 配置

```nginx
server {
    listen 80;
    server_name viewer.example.com;
    root /var/www/viewer;
    index index.html;

    # 1) WASM 资源
    #    .rar/.7z 走 libarchive（WASM）、PDF 走 pdf.js worker（.mjs），
    #    这些资源由使用方的打包器产出，需要正确的 MIME。
    types {
        application/wasm    wasm;
        application/javascript  js mjs;
    }

    # 2) 带 hash 的静态资源长缓存
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    # 3) HTML 不缓存，保证发版后立即生效
    location = /index.html {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
    }

    # 4) 单页应用回退
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 5) 压缩（wasm 不压缩收益低，可排除）
    gzip on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;
}

# 若要跨源隔离（SharedArrayBuffer），再补这两个头；
# 本项目默认不依赖 SharedArrayBuffer，通常不需要。
# add_header Cross-Origin-Opener-Policy "same-origin";
# add_header Cross-Origin-Embedder-Policy "require-corp";
```

要点说明：

1. **wasm 的 MIME**：本项目读取压缩包时用 `fetch` + `arrayBuffer` 后把 `wasmBinary` 注入 emscripten，**不依赖流式编译**，因此 MIME 不匹配也不会失败；
   但打包器产出的 `.wasm` 仍建议配置 `application/wasm`，避免浏览器控制台告警，也方便将来切换到流式编译。
2. **`?url` 资源由使用方打包器处理**：`libarchive-wasm` 的 `.wasm` 与 `pdfjs-dist` 的 worker 在 core 包里以 `?url` 形式引用，
   由 Vite/webpack 在**你的应用构建时**解析并产出到你的 `assets/`，因此 nginx 只需保证 `/assets/` 可访问 ✓。
   webpack 用户需为 `.wasm` 配置 `type: 'asset/resource'`。
3. **全局 `Buffer` 不用你补**：core 已内联 `buffer` polyfill 并在入口装好全局 `Buffer`（ExcelJS/JSZip 的 nodebuffer 分支需要它），
   使用方不需要额外安装或配置 `buffer`。
4. **libheif（HEIC/HEIF）** 的 wasm 已内嵌在 JS 里（`libheif-js/wasm-bundle`），不产生额外请求 ✓。
5. **跨源**：文档建议同源部署；若要跨源读取文档，需给 `Access-Control-Allow-Origin`（并允许 `Range` 请求，视频拖动进度条需要）。



## 上游与致谢

- [cweijan/vscode-office](https://github.com/cweijan/vscode-office) —— 整体设计与格式覆盖
- [myliang/x-spreadsheet](https://github.com/myliang/x-spreadsheet) —— Excel 渲染
- [SheetJS/sheetjs](https://github.com/SheetJS/sheetjs) —— 表格解析
- [@eigenpal/docx-editor](https://github.com/eigenpal/docx-editor) —— Word 渲染
- [pptxviewjs](https://github.com/meshesha/pptxviewjs) —— PPT 渲染
- [mozilla/pdf.js](https://github.com/mozilla/pdf.js) —— PDF 渲染
- [futurepress/epub.js](https://github.com/futurepress/epub.js) —— EPUB 渲染
- [ag-psd](https://github.com/Agamnentzar/ag-psd) —— PSD 解析
- [mind-elixir](https://github.com/SylarLong/mind-elixir) —— XMind 渲染
- [hyparquet](https://github.com/hyparam/hyparquet) —— Parquet 解析
- [opentype.js](https://github.com/opentypejs/opentype.js) —— 字体解析
- [libheif-js](https://github.com/catdad-experiments/libheif-js) —— HEIC/HEIF 解码
- [libarchive-wasm](https://github.com/ofk/libarchive-wasm) —— RAR / 7z 解包

## License

MIT
