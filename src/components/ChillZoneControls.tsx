import { useEffect, useRef, useState } from 'react';
import type { ChillMediaItem, ChillMediaSettings } from '../types';
import { Dialog } from './Dialog';
import {
  formatMediaUrl, importMediaFile, loadAudioSources, loadVideoSources,
  removeImportedMedia, saveAudioSources, saveVideoSources, SCENES,
} from '../utils/mediaSources';

type Kind = 'audio' | 'video';
const button = 'rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-100 hover:bg-slate-800 disabled:opacity-50';

export function ChillZoneControls({ settings, onUpdateSettings }: {
  settings: ChillMediaSettings;
  onUpdateSettings: (value: Partial<ChillMediaSettings>) => void;
}) {
  const [audioList, setAudioList] = useState(loadAudioSources);
  const [videoList, setVideoList] = useState(loadVideoSources);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>('audio');
  const [filename, setFilename] = useState('');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<ChillMediaItem | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const audio = kind === 'audio';
  const list = audio ? audioList : videoList;
  const activeUrl = audio ? settings.audioUrl : settings.videoUrl;
  const mediaExtensions = audio ? ['mp3', 'm4a', 'wav', 'aac', 'flac', 'ogg'] : ['mp4', 'm4v', 'mov', 'webm'];

  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function select(item: ChillMediaItem) {
    onUpdateSettings(audio ? { audioUrl: item.url } : { videoUrl: item.url, isVideoEnabled: true });
  }

  function save(items: ChillMediaItem[]) {
    if (audio) { saveAudioSources(items); setAudioList(items); }
    else { saveVideoSources(items); setVideoList(items); }
  }

  function clearForm() {
    setFile(null); setEditing(null); setFilename(''); setName(''); setError(''); setPreviewFailed(false);
    if (picker.current) picker.current.value = '';
  }

  function chooseFile(value: File | undefined) {
    if (!value) return;
    if (!mediaExtensions.includes(value.name.split('.').pop()?.toLowerCase() ?? '')) {
      setError(audio ? 'Chọn tệp âm thanh được hỗ trợ.' : 'Chọn tệp video được hỗ trợ.');
      return;
    }
    setError('');
    setPreviewFailed(false);
    setFile(value);
    setName(value.name.replace(/\.[^.]+$/, ''));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || previewFailed) return;
    setError('');
    if (!name.trim() || (!file && !filename.trim())) {
      setError('Nhập tên và chọn file hoặc nhập địa chỉ nguồn.');
      return;
    }
    setBusy(true);
    try {
      const formatted = formatMediaUrl(filename, kind);
      const item = file ? await importMediaFile(file) : {
        id: editing?.id ?? crypto.randomUUID(),
        name: name.trim(),
        filename: editing?.url.startsWith('tfocus-media:') ? editing.filename : formatted.cleanFilename,
        url: editing?.url.startsWith('tfocus-media:') ? editing.url : formatted.url,
        isOnline: formatted.isOnline,
      };
      item.name = name.trim();
      save(editing ? list.map(entry => entry.id === editing.id ? item : entry) : [...list, item]);
      select(item);
      if (editing && editing.url !== item.url && !list.some(entry => entry.id !== editing.id && entry.url === editing.url)) {
        await removeImportedMedia(editing.url);
      }
      clearForm();
    } catch (error) {
      console.warn('Không thể lưu media:', error);
      setError('Không thể lưu file. Hãy kiểm tra dung lượng rồi thử lại.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: ChillMediaItem) {
    if (busy) return;
    setBusy(true);
    try {
      if (!list.some(entry => entry.id !== item.id && entry.url === item.url)) await removeImportedMedia(item.url);
      save(list.filter(entry => entry.id !== item.id));
      if (activeUrl === item.url) onUpdateSettings(audio ? { audioUrl: '', isAudioPlaying: false } : { videoUrl: '', isVideoEnabled: false });
      if (editing?.id === item.id) clearForm();
    } catch {
      setError('Không thể xóa file khỏi thư viện.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-700 bg-[#111118] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-white">Không gian học</h2>
        <button className={button} onClick={() => { clearForm(); setOpen(true); }}>Thư viện media</button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {SCENES.map(scene => (
          <button key={scene.id} aria-pressed={settings.sceneId === scene.id} className="overflow-hidden rounded-lg border border-slate-600 text-left text-xs aria-pressed:border-cyan-300"
            onClick={() => onUpdateSettings({ sceneId: scene.id, audioUrl: scene.audio, videoUrl: scene.video, isVideoEnabled: Boolean(scene.video), videoOpacity: scene.opacity, isAudioPlaying: settings.isAudioPlaying && Boolean(scene.audio) })}>
            <span aria-hidden="true" className="block h-10" style={{ background: scene.background }} />
            <span className="block px-2 py-2">{scene.name}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        <label>Nhạc <input type="range" aria-label="Âm lượng nhạc" min="0" max="1" step="0.01" value={settings.volume} onChange={event => onUpdateSettings({ volume: Number(event.target.value) })} /></label>
        <label><input type="checkbox" checked={settings.isVideoEnabled} onChange={event => onUpdateSettings({ isVideoEnabled: event.target.checked })} /> Video nền</label>
        {settings.isVideoEnabled && <label>Độ hiện video <input type="range" min="0" max="1" step="0.01" value={settings.videoOpacity} onChange={event => onUpdateSettings({ videoOpacity: Number(event.target.value) })} /></label>}
      </div>
      {open && (
        <Dialog title="Thư viện media" onClose={() => { if (!busy) setOpen(false); }}>
          <section className="w-full rounded-2xl border border-slate-700 bg-[#111118] p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Thư viện media</h2>
              <button className={button} disabled={busy} onClick={() => setOpen(false)}>Đóng</button>
            </div>
            <div className="mb-3 flex gap-2">
              {(['audio', 'video'] as const).map(tab => <button key={tab} className={button + ' aria-pressed:bg-slate-700'} disabled={busy} aria-pressed={kind === tab} onClick={() => { setKind(tab); clearForm(); }}>{tab === 'audio' ? 'Nhạc' : 'Video'}</button>)}
            </div>
            <ul className="mb-4 max-h-52 space-y-2 overflow-auto">
              {list.map(item => <li key={item.id} className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
                <button className="min-w-0 flex-1 break-words text-left aria-pressed:text-cyan-300" onClick={() => select(item)} aria-pressed={item.url === activeUrl}>{item.name}</button>
                <button className={button} disabled={busy} onClick={() => { clearForm(); setEditing(item); setName(item.name); setFilename(item.url.startsWith('tfocus-media:') ? item.filename : item.url); }}>Sửa</button>
                <button className={button} disabled={busy} onClick={() => void remove(item)} aria-label={'Xóa ' + item.name}>Xóa</button>
              </li>)}
            </ul>
            <form onSubmit={submit} className="space-y-3">
              <h3 className="font-semibold">{editing ? 'Chỉnh sửa nguồn' : 'Thêm nguồn'}</h3>
              <fieldset disabled={busy} className="space-y-3">
                <div className="rounded-xl border border-dashed border-slate-500 p-4" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); chooseFile(e.dataTransfer.files[0]); }}>
                  <label className={button + ' inline-block cursor-pointer focus-within:ring-2 focus-within:ring-cyan-300'}>
                    Chọn file
                    <input ref={picker} className="sr-only" type="file" accept={mediaExtensions.map(ext => '.' + ext).join(',')} onChange={e => chooseFile(e.target.files?.[0])} />
                  </label>
                  <span className="ml-2 text-sm text-slate-300">{file?.name ?? 'hoặc kéo thả file vào đây'}</span>
                </div>
                {file && preview && (audio
                  ? <audio key={preview} src={preview} controls preload="metadata" onError={() => { setPreviewFailed(true); setError('Không thể phát thử file này. Kiểm tra định dạng hoặc codec.'); }} />
                  : <video key={preview} className="max-h-44 rounded-lg" src={preview} controls playsInline preload="metadata" onError={() => { setPreviewFailed(true); setError('Không thể phát thử file này. Kiểm tra định dạng hoặc codec.'); }} />)}
                <label className="block text-sm">Tên hiển thị <input className="mt-1 block w-full rounded border border-slate-600 bg-slate-900 p-2" value={name} onChange={e => setName(e.target.value)} /></label>
                {!file && !editing?.url.startsWith('tfocus-media:') && <label className="block text-sm">URL media hoặc tên tài nguyên cũ <input className="mt-1 block w-full rounded border border-slate-600 bg-slate-900 p-2" value={filename} onChange={e => setFilename(e.target.value)} placeholder="https://…" /></label>}
                <div className="flex gap-2"><button type="submit" disabled={previewFailed} className={button}>{busy ? 'Đang lưu…' : 'Lưu nguồn'}</button><button type="button" className={button} onClick={clearForm}>Đặt lại form</button></div>
              </fieldset>
              {error && <p role="status" className="text-sm text-rose-300">{error}</p>}
            </form>
          </section>
        </Dialog>
      )}
    </section>
  );
}
