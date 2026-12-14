/**
 * ============================================================================
 * QUẢN LÝ NGUỒN NHẠC VÀ VIDEO NỀN ĐỘNG CHO CHILLZONE (LOCALSTORAGE)
 * ============================================================================
 */

import { ChillMediaItem } from '../types';

export const CHILL_AUDIO_SOURCES_STORAGE_KEY = 'FOCUSFLOW_CHILL_AUDIO_SOURCES_V2';
export const CHILL_VIDEO_SOURCES_STORAGE_KEY = 'FOCUSFLOW_CHILL_VIDEO_SOURCES_V2';

/**
 * Danh sách nguồn nhạc mặc định ban đầu:
 * Bao gồm file assets cục bộ chuẩn (assets/nhac_nen.mp3) và các preset Lofi online.
 */
export const DEFAULT_AUDIO_SOURCES: ChillMediaItem[] = [
  {
    id: 'audio_assets_default',
    name: 'File /music_default.mp3 (Mặc định)',
    filename: 'music_default.mp3',
    url: '/music_default.mp3',
    isOnline: false,
  },
  {
    id: 'audio_lofi_hiphop',
    name: 'Lofi Chill Study Beats (Online)',
    filename: 'lofi-study.mp3',
    url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3',
    isOnline: true,
  },
  {
    id: 'audio_gentle_rain',
    name: 'Tiếng Mưa Êm Dịu (Rain Chill)',
    filename: 'soft-rain.mp3',
    url: 'https://cdn.pixabay.com/download/audio/2022/05/16/audio_db6591201e.mp3?filename=soft-rain-ambient-111154.mp3',
    isOnline: true,
  },
  {
    id: 'audio_night_cafe',
    name: 'Không Gian Quán Cafe Đêm',
    filename: 'coffee-shop.mp3',
    url: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=coffee-shop-ambience-19812.mp3',
    isOnline: true,
  },
];

/**
 * Danh sách nguồn video nền mặc định ban đầu:
 * Bao gồm file assets cục bộ chuẩn (assets/video_nen.mp4) và các preset video online.
 */
export const DEFAULT_VIDEO_SOURCES: ChillMediaItem[] = [
  {
    id: 'video_assets_default',
    name: 'File /video_default.mp4 (Mặc định)',
    filename: 'video_default.mp4',
    url: '/video_default.mp4',
    isOnline: false,
  },
  {
    id: 'video_lofi_girl',
    name: 'Phòng học Anime Lofi Đêm (Online)',
    filename: 'lofi-girl.mp4',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-girl-studying-with-headphones-at-night-42867-large.mp4',
    isOnline: true,
  },
  {
    id: 'video_rain_window',
    name: 'Mưa Rơi Bên Khung Cửa Sổ (Online)',
    filename: 'rain-window.mp4',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-raindrops-falling-on-a-window-pane-1678-large.mp4',
    isOnline: true,
  },
  {
    id: 'video_night_city',
    name: 'Thành Phố Tokyo Về Đêm (Online)',
    filename: 'city-traffic.mp4',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-city-traffic-at-night-41551-large.mp4',
    isOnline: true,
  },
];

/**
 * Tải danh sách nguồn nhạc từ LocalStorage
 */
export function loadAudioSources(): ChillMediaItem[] {
  try {
    const saved = localStorage.getItem(CHILL_AUDIO_SOURCES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Lỗi khi nạp danh sách audio sources từ LocalStorage:', err);
  }
  return DEFAULT_AUDIO_SOURCES;
}

/**
 * Lưu danh sách nguồn nhạc vào LocalStorage
 */
export function saveAudioSources(sources: ChillMediaItem[]): void {
  try {
    localStorage.setItem(CHILL_AUDIO_SOURCES_STORAGE_KEY, JSON.stringify(sources));
  } catch (err) {
    throw new Error('Không thể lưu danh sách nhạc.', { cause: err });
  }
}

/**
 * Tải danh sách nguồn video từ LocalStorage
 */
export function loadVideoSources(): ChillMediaItem[] {
  try {
    const saved = localStorage.getItem(CHILL_VIDEO_SOURCES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Lỗi khi nạp danh sách video sources từ LocalStorage:', err);
  }
  return DEFAULT_VIDEO_SOURCES;
}

/**
 * Lưu danh sách nguồn video vào LocalStorage
 */
export function saveVideoSources(sources: ChillMediaItem[]): void {
  try {
    localStorage.setItem(CHILL_VIDEO_SOURCES_STORAGE_KEY, JSON.stringify(sources));
  } catch (err) {
    throw new Error('Không thể lưu danh sách video.', { cause: err });
  }
}

/**
 * Xử lý chuẩn hóa đường dẫn URL từ tên file người dùng nhập
 */
export function formatMediaUrl(filename: string, defaultType: 'audio' | 'video' = 'audio'): {
  url: string;
  isOnline: boolean;
  cleanFilename: string;
} {
  const trimmed = filename.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return {
      url: trimmed,
      isOnline: true,
      cleanFilename: trimmed.split('/').pop() || (defaultType === 'audio' ? 'online-audio.mp3' : 'online-video.mp4'),
    };
  }

  // Loại bỏ tiền tố thừa nếu người dùng nhập sẵn "/"
  const cleanFilename = trimmed.replace(/^\//, '');
  return {
    url: `/${cleanFilename}`,
    isOnline: false,
    cleanFilename,
  };
}

const LOCAL_PREFIX = 'tfocus-media:';

async function mediaDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('tfocus-media-library', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function importMediaFile(file: File): Promise<ChillMediaItem> {
  const id = crypto.randomUUID();
  const contents = await file.arrayBuffer();
  const db = await mediaDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('files', 'readwrite');
      transaction.objectStore('files').put({ contents, type: file.type }, id);
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
  return { id, name: file.name.replace(/\.[^.]+$/, ''), filename: file.name, url: LOCAL_PREFIX + id };
}

export async function resolveMediaUrl(url: string): Promise<string> {
  if (!url.startsWith(LOCAL_PREFIX)) return url;
  const db = await mediaDatabase();
  try {
    const file = await new Promise<{ contents: ArrayBuffer; type: string }>((resolve, reject) => {
      const request = db.transaction('files').objectStore('files').get(url.slice(LOCAL_PREFIX.length));
      request.onsuccess = () => request.result ? resolve(request.result) : reject(new Error('File unavailable'));
      request.onerror = () => reject(request.error);
    });
    return URL.createObjectURL(new Blob([file.contents], { type: file.type }));
  } finally {
    db.close();
  }
}

export async function removeImportedMedia(url: string): Promise<void> {
  if (!url.startsWith(LOCAL_PREFIX)) return;
  const db = await mediaDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('files', 'readwrite');
      transaction.objectStore('files').delete(url.slice(LOCAL_PREFIX.length));
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const SCENES = [
  { id: 'minimal', name: 'Tối giản', background: 'radial-gradient(ellipse at top, #26344b, #10131c 65%)', audio: '', video: '', opacity: 0 },
  { id: 'rain', name: 'Mưa đêm', background: 'radial-gradient(ellipse at top left, #244859, #0a1824 70%)', audio: DEFAULT_AUDIO_SOURCES[2].url, video: DEFAULT_VIDEO_SOURCES[2].url, opacity: 0.35 },
  { id: 'cafe', name: 'Quán cà phê', background: 'radial-gradient(ellipse at top right, #503340, #201621 70%)', audio: DEFAULT_AUDIO_SOURCES[3].url, video: '', opacity: 0 },
] as const;

export function backgroundForScene(id: string | undefined) {
  return SCENES.find(scene => scene.id === id)?.background ?? SCENES[0].background;
}
