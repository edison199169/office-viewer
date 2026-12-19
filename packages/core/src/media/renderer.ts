import { extensionOf } from '../builtin_types';
import type { RendererHandle, RendererOptions, RenderPayload, VideoTypeOptions } from '../types';
import { typeOptionsFor } from '../type_options';
import { createOfficeChrome, el } from '../ui/office_chrome';
import { aiffToWav } from './aiff';
import { inspectOgg } from './ogg';

export async function create(payload: RenderPayload, options: RendererOptions): Promise<RendererHandle> {
  const fileName = payload.fileName || 'media';
  const ext = extensionOf(fileName);
  const kind = payload.type === 'audio' || isAudio(ext) ? 'audio' : 'video';
  const prefs = typeOptionsFor<VideoTypeOptions>(kind, options.typeOptions);
  const chrome = createOfficeChrome(options.container, fileName);
  const wrap = el('div', { class: 'ov-media' });
  chrome.main.appendChild(wrap);
  let url = '';
  const revoke: string[] = [];

  if (ext === '.m3u8') {
    if (!payload.sourceUrl) {
      wrap.appendChild(note('m3u8 清单里的分片是相对路径，字节流无法解析。请用 URL 打开。'));
      return { destroy: () => chrome.destroy() };
    }
    const video = document.createElement('video');
    video.controls = prefs.controls !== false;
    video.autoplay = Boolean(prefs.autoplay);
    video.style.maxWidth = '100%';
    wrap.appendChild(video);
    const Hls = (await import('hls.js')).default;
    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(payload.sourceUrl);
      hls.attachMedia(video);
      return { destroy() { hls.destroy(); chrome.destroy(); } };
    }
    video.src = payload.sourceUrl;
    return { destroy: () => chrome.destroy() };
  }

  if (ext === '.aif' || ext === '.aiff') {
    const wav = aiffToWav(payload.bytes ?? new ArrayBuffer(0));
    url = URL.createObjectURL(wav);
    revoke.push(url);
    wrap.appendChild(note('浏览器没有 AIFF 解码器，已转成 WAV 播放。'));
  } else if (ext === '.ogv') {
    const info = inspectOgg(payload.bytes ?? new ArrayBuffer(0));
    url = URL.createObjectURL(new Blob([payload.bytes ?? new ArrayBuffer(0)]));
    revoke.push(url);
    wrap.appendChild(note(info.hasTheora
      ? '浏览器没有 Theora 视频解码器，.ogv 只播放抽出的音轨。'
      : '该 Ogg 文件没有画面轨道。'));
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.src = url;
    wrap.appendChild(audio);
    chrome.setStatus('Ogg');
    return { destroy() { revoke.forEach((item) => URL.revokeObjectURL(item)); chrome.destroy(); } };
  } else {
    url = URL.createObjectURL(new Blob([payload.bytes ?? new ArrayBuffer(0)]));
    revoke.push(url);
  }

  const media = document.createElement(kind === 'audio' ? 'audio' : 'video');
  media.controls = prefs.controls !== false;
  media.autoplay = Boolean(prefs.autoplay);
  media.muted = Boolean(prefs.muted);
  media.loop = Boolean(prefs.loop);
  media.src = url;
  if (kind === 'video') media.style.maxWidth = '100%';
  wrap.appendChild(media);
  chrome.setStatus(kind);
  return {
    destroy() {
      media.pause();
      revoke.forEach((item) => URL.revokeObjectURL(item));
      chrome.destroy();
    },
  };
}

function isAudio(ext: string): boolean {
  return ['.mp3', '.wav', '.ogg', '.oga', '.opus', '.flac', '.m4a', '.aac', '.aif', '.aiff'].includes(ext);
}

function note(text: string): HTMLElement {
  const node = el('div', { class: 'ov-note' }, text);
  return node;
}
