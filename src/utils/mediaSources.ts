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
      if (Array.isArray(parsed) && parsed.length > 0) {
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
    console.error('Lỗi khi lưu danh sách audio sources vào LocalStorage:', err);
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
      if (Array.isArray(parsed) && parsed.length > 0) {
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
    console.error('Lỗi khi lưu danh sách video sources vào LocalStorage:', err);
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
