import React, { useEffect, useMemo, useState } from 'react';
import { OfficeViewer } from '@ocean-office-viewer/react';
import type { PreviewSource, ViewerPlugin, ViewerTypeOptions } from '@ocean-office-viewer/core';
import { configTextPlugin, jsonPlugin } from '@ocean-office-viewer/core-plugins';

export default function App(): React.ReactElement {
  const [url, setUrl] = useState('/samples/sample.docx');
  const [source, setSource] = useState<PreviewSource | null>(null);
  const [fileName, setFileName] = useState('sample.docx');
  const [loading, setLoading] = useState(false);
  const [editable, setEditable] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState<{ index: number; total: number } | null>(null);
  /** 类型配置：文本框编辑，点「应用」后生效 */
  const [typeOptionsText, setTypeOptionsText] = useState('');
  const [typeOptions, setTypeOptions] = useState<ViewerTypeOptions>({});
  const [configError, setConfigError] = useState('');
  /** 插件：内置类型不支持的格式（json / ini / conf / toml）靠插件预览 */
  const [usePlugins, setUsePlugins] = useState(false);

  const plugins = useMemo<ViewerPlugin[]>(
    () => (usePlugins ? [jsonPlugin, configTextPlugin] : []),
    [usePlugins]
  );

  function applyTypeOptions(): void {
    const text = typeOptionsText.trim();
    if (!text) {
      setTypeOptions({});
      setConfigError('');
      return;
    }
    try {
      setTypeOptions(JSON.parse(text) as ViewerTypeOptions);
      setConfigError('');
    } catch (e) {
      setConfigError('类型配置 JSON 解析失败：' + (e instanceof Error ? e.message : String(e)));
    }
  }

  async function load(target?: string): Promise<void> {
    const source = target ?? url;
    if (!source) return;
    setLoading(true);
    setError('');
    setReady(false);
    setPage(null);

    try {
      // 直接传 URL：loader 内部会拉取，同时保留原始地址（HLS 的相对分片需要它）
      setSource(source);
      setFileName(source.split('/').pop() || 'document');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError('');
    setReady(false);

    try {
      setSource(await file.arrayBuffer());
      setFileName(file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('doc');
    const target = requested ? '/samples/' + requested : undefined;
    if (target) {
      setUrl(target);
    }
    void load(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="demo">
      <header className="demo__header">
        <h1>Office Viewer &mdash; React Demo</h1>
        <p className="demo__hint">
          Choose a local file or enter a URL; the component detects the format and renders it.
        </p>
      </header>

      <section className="demo__controls">
        <label className="demo__field">
          <span>File URL</span>
          <input
            value={url}
            type="text"
            placeholder="e.g. /samples/sample.docx"
            onChange={(e) => setUrl(e.target.value)}
            onKeyUp={(e) => {
              if (e.key === 'Enter') void load();
            }}
          />
        </label>

        <label className="demo__field demo__field--file">
          <span>Local file</span>
          <input type="file" onChange={(e) => void onFile(e)} />
        </label>

        <button className="demo__btn" disabled={loading} onClick={() => void load()}>
          {loading ? 'Loading...' : 'Load'}
        </button>

        <label className="demo__field demo__field--switch">
          <span>Edit mode</span>
          <input
            type="checkbox"
            checked={editable}
            onChange={(e) => setEditable(e.target.checked)}
          />
        </label>

        <label className="demo__field demo__field--switch">
          <span>Plugins (JSON / config)</span>
          <input
            type="checkbox"
            checked={usePlugins}
            onChange={(e) => setUsePlugins(e.target.checked)}
          />
        </label>

        <label className="demo__field demo__field--wide">
          <span>typeOptions (JSON, click Apply)</span>
          <textarea
            value={typeOptionsText}
            rows={3}
            placeholder='{ "video": { "autoplay": true }, "pdf": { "showThumbnails": false } }'
            onChange={(e) => setTypeOptionsText(e.target.value)}
          />
        </label>

        <button className="demo__btn demo__btn--ghost" onClick={applyTypeOptions}>
          Apply
        </button>

        {configError && <span className="demo__error">{configError}</span>}
        {error && <span className="demo__error">{error}</span>}
      </section>

      <section className="demo__stage">
        {source ? (
          <OfficeViewer
            source={source}
            fileName={fileName}
            readOnly={!editable}
            typeOptions={typeOptions}
            plugins={plugins}
            onReady={() => setReady(true)}
            onError={(e) => setError(e.message)}
            onPageChange={(payload) => setPage(payload)}
          />
        ) : (
          <p className="demo__placeholder">No document loaded</p>
        )}
      </section>

      <footer className="demo__footer">
        {ready && <span>Rendered</span>}
        {page && (
          <span>
            Page {page.index + 1} / {page.total}
          </span>
        )}
      </footer>
    </div>
  );
}
