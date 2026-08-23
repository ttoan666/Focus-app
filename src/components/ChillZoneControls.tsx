import React, { useState, useRef, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Music,
  Video,
  Sliders,
  Disc,
  Play,
  Pause,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  FileAudio,
  FileVideo,
  Sparkles,
  Layers,
  HelpCircle,
  Sun,
} from 'lucide-react';
import { ChillMediaSettings, ChillMediaItem } from '../types';
import {
  loadAudioSources,
  saveAudioSources,
  loadVideoSources,
  saveVideoSources,
  formatMediaUrl,
  DEFAULT_AUDIO_SOURCES,
  DEFAULT_VIDEO_SOURCES,
} from '../utils/mediaSources';
import { soundManager } from '../utils/audio';

interface ChillZoneControlsProps {
  settings: ChillMediaSettings;
  onUpdateSettings: (newSettings: Partial<ChillMediaSettings>) => void;
  isFocusDimmed?: boolean;
}

type ModalMode = 'add_audio' | 'edit_audio' | 'add_video' | 'edit_video' | null;

export const ChillZoneControls: React.FC<ChillZoneControlsProps> = ({
  settings,
  onUpdateSettings,
  isFocusDimmed = false,
}) => {
  const [showConfig, setShowConfig] = useState<boolean>(false);
  const [activeMediaTab, setActiveMediaTab] = useState<'audio' | 'video'>('audio');

  // Danh sách nguồn nhạc & video động từ LocalStorage
  const [audioList, setAudioList] = useState<ChillMediaItem[]>(() => loadAudioSources());
  const [videoList, setVideoList] = useState<ChillMediaItem[]>(() => loadVideoSources());

  // Trạng thái modal Thêm / Sửa nguồn Media
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingItem, setEditingItem] = useState<ChillMediaItem | null>(null);
  const [formDisplayName, setFormDisplayName] = useState<string>('');
  const [formFilename, setFormFilename] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Đồng bộ lưu LocalStorage khi danh sách audio thay đổi
  useEffect(() => {
    saveAudioSources(audioList);
  }, [audioList]);

  // Đồng bộ lưu LocalStorage khi danh sách video thay đổi
  useEffect(() => {
    saveVideoSources(videoList);
  }, [videoList]);

  // Đồng bộ Audio play/pause và volume
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = settings.volume;

    if (settings.isAudioPlaying) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Trình duyệt có thể chặn autoplay nếu chưa có tương tác
        });
      }
    } else {
      audio.pause();
    }
  }, [settings.isAudioPlaying, settings.audioUrl, settings.volume]);

  // Bật/tắt phát nhạc
  const toggleAudio = () => {
    soundManager.playClick();
    onUpdateSettings({ isAudioPlaying: !settings.isAudioPlaying });
  };

  // Mở modal Thêm mới
  const handleOpenAddModal = (type: 'audio' | 'video') => {
    soundManager.playClick();
    setEditingItem(null);
    setFormDisplayName('');
    setFormFilename(type === 'audio' ? 'nhac_nen_2.mp3' : 'video_nen_2.mp4');
    setFormError(null);
    setModalMode(type === 'audio' ? 'add_audio' : 'add_video');
  };

  // Mở modal Sửa
  const handleOpenEditModal = (item: ChillMediaItem, type: 'audio' | 'video') => {
    soundManager.playClick();
    setEditingItem(item);
    setFormDisplayName(item.name);
    setFormFilename(item.filename || item.url);
    setFormError(null);
    setModalMode(type === 'audio' ? 'edit_audio' : 'edit_video');
  };

  // Lưu Form Thêm / Sửa
  const handleSaveMediaForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDisplayName.trim()) {
      setFormError('Vui lòng nhập tên hiển thị trên giao diện!');
      return;
    }
    if (!formFilename.trim()) {
      setFormError('Vui lòng nhập tên file trong thư mục assets hoặc đường dẫn URL!');
      return;
    }

    soundManager.playClick();
    const isAudioType = modalMode === 'add_audio' || modalMode === 'edit_audio';
    const mediaType = isAudioType ? 'audio' : 'video';
    const formatted = formatMediaUrl(formFilename, mediaType);

    if (modalMode === 'add_audio') {
      const newItem: ChillMediaItem = {
        id: `audio_custom_${Date.now()}`,
        name: formDisplayName.trim(),
        filename: formatted.cleanFilename,
        url: formatted.url,
        isOnline: formatted.isOnline,
      };
      const updated = [...audioList, newItem];
      setAudioList(updated);
      // Tự động kích hoạt ngay nguồn vừa thêm
      onUpdateSettings({ audioUrl: newItem.url, isAudioPlaying: true });
    } else if (modalMode === 'edit_audio' && editingItem) {
      const updated = audioList.map((item) =>
        item.id === editingItem.id
          ? {
              ...item,
              name: formDisplayName.trim(),
              filename: formatted.cleanFilename,
              url: formatted.url,
              isOnline: formatted.isOnline,
            }
          : item
      );
      setAudioList(updated);
      if (settings.audioUrl === editingItem.url) {
        onUpdateSettings({ audioUrl: formatted.url });
      }
    } else if (modalMode === 'add_video') {
      const newItem: ChillMediaItem = {
        id: `video_custom_${Date.now()}`,
        name: formDisplayName.trim(),
        filename: formatted.cleanFilename,
        url: formatted.url,
        isOnline: formatted.isOnline,
      };
      const updated = [...videoList, newItem];
      setVideoList(updated);
      // Tự động kích hoạt ngay video vừa thêm
      onUpdateSettings({ videoUrl: newItem.url, isVideoEnabled: true });
    } else if (modalMode === 'edit_video' && editingItem) {
      const updated = videoList.map((item) =>
        item.id === editingItem.id
          ? {
              ...item,
              name: formDisplayName.trim(),
              filename: formatted.cleanFilename,
              url: formatted.url,
              isOnline: formatted.isOnline,
            }
          : item
      );
      setVideoList(updated);
      if (settings.videoUrl === editingItem.url) {
        onUpdateSettings({ videoUrl: formatted.url });
      }
    }

    setModalMode(null);
    setEditingItem(null);
  };

  // Xóa mục khỏi danh sách
  const handleDeleteItem = (id: string, type: 'audio' | 'video') => {
    soundManager.playClick();
    if (type === 'audio') {
      if (audioList.length <= 1) {
        alert('Danh sách cần giữ lại ít nhất 1 nguồn nhạc!');
        return;
      }
      const updated = audioList.filter((item) => item.id !== id);
      setAudioList(updated);
      // Nếu xóa trúng mục đang phát, chuyển sang mục đầu tiên
      const deletedItem = audioList.find((i) => i.id === id);
      if (deletedItem && settings.audioUrl === deletedItem.url) {
        onUpdateSettings({ audioUrl: updated[0].url });
      }
    } else {
      if (videoList.length <= 1) {
        alert('Danh sách cần giữ lại ít nhất 1 nguồn video!');
        return;
      }
      const updated = videoList.filter((item) => item.id !== id);
      setVideoList(updated);
      // Nếu xóa trúng video đang chạy, chuyển sang mục đầu tiên
      const deletedItem = videoList.find((i) => i.id === id);
      if (deletedItem && settings.videoUrl === deletedItem.url) {
        onUpdateSettings({ videoUrl: updated[0].url });
      }
    }
  };

  // Tìm tên hiển thị của audio đang phát
  const currentAudioName =
    audioList.find((a) => a.url === settings.audioUrl)?.name ||
    'Nhạc Nền Lofi Thư Giãn';

  return (
    <div
      className={`bg-[#111118] border border-slate-800/80 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-xl transition-all duration-300 relative overflow-hidden ${
        isFocusDimmed ? 'opacity-40 hover:opacity-100' : 'opacity-100'
      }`}
    >
      {/* 
        ========================================================================
        THẺ <audio> NỀN CHUẨN TỰ ĐỘNG XỬ LÝ FALLBACK PREVIEW:
        Load chính xác src="assets/..." hoặc URL online.
        ========================================================================
      */}
      <audio
        ref={audioRef}
        src={settings.audioUrl || '/music_default.mp3'}
        loop
        preload="auto"
        onError={() => {
          console.warn('Không tìm thấy file audio local, chuyển sang âm thanh Lofi online...');
          const fallbackOnlineAudio =
            'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3';
          if (settings.audioUrl !== fallbackOnlineAudio) {
            onUpdateSettings({ audioUrl: fallbackOnlineAudio });
          }
        }}
      />

      {/* Header with Emerald Pulse & Config Button */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4">
        <div className="flex items-center">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse mr-2.5 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          <h2 className="font-bold text-white text-sm sm:text-base tracking-wide">
            Không Gian Chill & Nhạc
          </h2>
        </div>

        <button
          id="chill-settings-toggle-btn"
          onClick={() => {
            soundManager.playClick();
            setShowConfig(!showConfig);
          }}
          className={`p-2 rounded-xl border transition-all text-xs flex items-center gap-1.5 ${
            showConfig
              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
              : 'bg-[#16161e] border-slate-800 hover:border-slate-700 text-slate-300'
          }`}
          title="Tùy chỉnh nguồn nhạc và video"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-medium">
            {showConfig ? 'Đóng tùy biến' : 'Tùy biến nguồn'}
          </span>
        </button>
      </div>

      {/* Bento Quick Player Bar */}
      <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#16161e] border border-slate-800 mb-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${
              settings.isAudioPlaying
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-spin'
                : 'bg-[#111118] text-slate-400 border border-slate-800'
            }`}
            style={{ animationDuration: '6s' }}
          >
            <Disc className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-200 truncate">
              {currentAudioName}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {settings.isAudioPlaying ? 'Đang phát âm thanh nền' : 'Đang tạm dừng'}
            </p>
          </div>
        </div>

        {/* Action button */}
        <div className="flex items-center gap-2">
          <button
            id="chill-play-pause-btn"
            onClick={toggleAudio}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-md active:scale-95 ${
              settings.isAudioPlaying
                ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-950/50'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
            title={settings.isAudioPlaying ? 'Tắt nhạc' : 'Bật nhạc'}
          >
            {settings.isAudioPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
        </div>
      </div>

      {/* Bento Volume & Video Toggle & Background Opacity Controls */}
      <div className="grid grid-cols-1 gap-2.5 text-xs">
        {/* Volume Slider */}
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#16161e] border border-slate-800">
          <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            id="chill-volume-slider"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.volume}
            onChange={(e) =>
              onUpdateSettings({ volume: parseFloat(e.target.value) })
            }
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />
          <span className="text-[11px] font-mono text-slate-400 w-8 text-right font-bold">
            {Math.round(settings.volume * 100)}%
          </span>
        </div>

        {/* Video Background Toggle */}
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[#16161e] border border-slate-800">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-slate-400" />
            <span className="text-slate-300 font-medium">Video Nền</span>
          </div>
          <button
            id="chill-video-toggle-btn"
            onClick={() => {
              soundManager.playClick();
              onUpdateSettings({ isVideoEnabled: !settings.isVideoEnabled });
            }}
            className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
              settings.isVideoEnabled
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                : 'bg-[#111118] border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            {settings.isVideoEnabled ? 'Đang Bật' : 'Đang Tắt'}
          </button>
        </div>

        {/* Background Opacity Slider (Độ rõ nét / trong suốt video nền - Tối đa 100%) */}
        {settings.isVideoEnabled && (
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#16161e] border border-slate-800 animate-in fade-in duration-200">
            <Sun className="w-4 h-4 text-orange-400 shrink-0" />
            <div className="flex-1 flex flex-col gap-1 min-w-0">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-300 font-medium">Độ Rõ Nền</span>
                <span className="font-mono text-orange-400 font-bold">
                  {Math.round(Math.min(Math.max(settings.videoOpacity ?? 0.8, 0), 1) * 100)}%
                </span>
              </div>
              <input
                id="chill-opacity-slider"
                type="range"
                min="0"
                max="100"
                step="1"
                value={Math.round(Math.min(Math.max(settings.videoOpacity ?? 0.8, 0), 1) * 100)}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  const opacityFloat = Math.min(Math.max(val / 100, 0), 1.0); // float 0.0 -> 1.0
                  onUpdateSettings({ videoOpacity: opacityFloat });
                }}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* ====================================================================
          BẢNG TÙY BIẾN NGUỒN NHẠC / VIDEO GỌN GÀNG DẠNG DANH SÁCH THẲNG ĐỨNG
          ==================================================================== */}
      {showConfig && (
        <div className="mt-4 pt-4 border-t border-slate-800 space-y-4 text-xs animate-in fade-in duration-200">
          {/* Sub-tabs: Chọn Quản Lý Nhạc vs Video */}
          <div className="flex items-center gap-1.5 p-1 bg-[#16161e] rounded-2xl border border-slate-800">
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveMediaTab('audio');
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold transition-all text-xs ${
                activeMediaTab === 'audio'
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-950/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>Nguồn Nhạc ({audioList.length})</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setActiveMediaTab('video');
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl font-bold transition-all text-xs ${
                activeMediaTab === 'video'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-950/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Video Nền ({videoList.length})</span>
            </button>
          </div>

          {/* TAB 1: DANH SÁCH NGUỒN NHẠC (AUDIO) */}
          {activeMediaTab === 'audio' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Danh Sách Nhạc Nền (Lofi / Rain / Assets)
                </span>

                {/* NÚT THÊM (+) NHẠC MỚI */}
                <button
                  id="chill-add-audio-btn"
                  onClick={() => handleOpenAddModal('audio')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-emerald-300 font-bold text-[11px] transition-all"
                  title="Thêm file nhạc mới từ thư mục assets"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Nhạc</span>
                </button>
              </div>

              {/* Vertical List Items */}
              <div className="space-y-1.5 max-h-52 overflow-y-auto custom-scrollbar pr-0.5">
                {audioList.map((item) => {
                  const isSelected = settings.audioUrl === item.url;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        soundManager.playClick();
                        onUpdateSettings({ audioUrl: item.url, isAudioPlaying: true });
                      }}
                      className={`group flex items-center justify-between p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-white shadow-sm'
                          : 'bg-[#16161e]/70 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:bg-[#16161e]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        {/* Radio indicator */}
                        <div
                          className={`w-3.5 h-3.5 rounded-full flex items-center justify-center border shrink-0 ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-slate-700 bg-transparent'
                          }`}
                        >
                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>

                        <FileAudio
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        />

                        <div className="min-w-0">
                          <p className="font-bold text-xs truncate leading-snug">
                            {item.name}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {item.isOnline ? '🌐 Link trực tuyến' : `📁 assets/${item.filename}`}
                          </p>
                        </div>
                      </div>

                      {/* Action buttons (Sửa / Xóa) */}
                      <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100">
                        {/* Nút Sửa (Cây bút) */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditModal(item, 'audio');
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                          title="Đổi tên hoặc sửa file"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Nút Xóa (Thùng rác / Dấu -) */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteItem(item.id, 'audio');
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                          title="Xóa khỏi danh sách"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: DANH SÁCH NGUỒN VIDEO NỀN */}
          {activeMediaTab === 'video' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Danh Sách Video Nền (Looping)
                </span>

                {/* NÚT THÊM (+) VIDEO MỚI */}
                <button
                  id="chill-add-video-btn"
                  onClick={() => handleOpenAddModal('video')}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-500/10 border border-orange-500/30 hover:bg-orange-500/20 text-orange-300 font-bold text-[11px] transition-all"
                  title="Thêm video mới từ thư mục assets"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Video</span>
                </button>
              </div>

              {/* Vertical List Items */}
              <div className="space-y-1.5 max-h-52 overflow-y-auto custom-scrollbar pr-0.5">
                {videoList.map((item) => {
                  const isSelected = settings.videoUrl === item.url;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        soundManager.playClick();
                        onUpdateSettings({ videoUrl: item.url, isVideoEnabled: true });
                      }}
                      className={`group flex items-center justify-between p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-orange-500/10 border-orange-500/40 text-white shadow-sm'
                          : 'bg-[#16161e]/70 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:bg-[#16161e]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        {/* Radio indicator */}
                        <div
                          className={`w-3.5 h-3.5 rounded-full flex items-center justify-center border shrink-0 ${
                            isSelected
                              ? 'border-orange-500 bg-orange-500 text-white'
                              : 'border-slate-700 bg-transparent'
                          }`}
                        >
                          {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </div>

                        <FileVideo
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-orange-400' : 'text-slate-500'
                          }`}
                        />

                        <div className="min-w-0">
                          <p className="font-bold text-xs truncate leading-snug">
                            {item.name}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {item.isOnline ? '🌐 Link trực tuyến' : `📁 assets/${item.filename}`}
                          </p>
                        </div>
                      </div>

                      {/* Action buttons (Sửa / Xóa) */}
                      <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100">
                        {/* Nút Sửa (Cây bút) */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditModal(item, 'video');
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                          title="Đổi tên hoặc sửa file"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Nút Xóa (Thùng rác / Dấu -) */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteItem(item.id, 'video');
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                          title="Xóa khỏi danh sách"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Video Opacity Slider (Cấu hình 0% - 50%, Giới hạn CSS opacity tối đa 0.5) */}
              <div className="pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between mb-1.5 text-slate-300">
                  <span className="font-medium text-[11px]">Độ sáng rõ video nền (Opacity 0% - 50%):</span>
                  <span className="font-mono text-slate-400 font-bold text-[11px]">
                    {Math.round(
                      Math.min(
                        0.5,
                        (settings.videoOpacity ?? 0.3) > 1
                          ? (settings.videoOpacity ?? 30) / 100
                          : (settings.videoOpacity ?? 0.3)
                      ) * 100
                    )}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50"
                  step="1"
                  value={Math.round(
                    Math.min(
                      0.5,
                      (settings.videoOpacity ?? 0.3) > 1
                        ? (settings.videoOpacity ?? 30) / 100
                        : (settings.videoOpacity ?? 0.3)
                    ) * 100
                  )}
                  onChange={(e) => {
                    const sliderVal = Number(e.target.value); // 0 -> 50
                    const safeCssOpacity = Math.min(0.5, Math.max(0, sliderVal / 100)); // 0.0 -> 0.5
                    onUpdateSettings({ videoOpacity: safeCssOpacity });
                  }}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          MODAL FORM THÊM / SỬA NGUỒN MEDIA (NHẠC HOẶC VIDEO)
          Yêu cầu 2 trường: "Tên hiển thị trên giao diện" và "Tên file trong thư mục assets"
          ==================================================================== */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-[#111118] border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                {modalMode.includes('audio') ? (
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <Music className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                    <Video className="w-4 h-4" />
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-sm text-white">
                    {modalMode === 'add_audio' && 'Thêm Nguồn Nhạc Mới'}
                    {modalMode === 'edit_audio' && 'Chỉnh Sửa Nguồn Nhạc'}
                    {modalMode === 'add_video' && 'Thêm Video Nền Mới'}
                    {modalMode === 'edit_video' && 'Chỉnh Sửa Video Nền'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Cấu hình đường dẫn file cục bộ trong thư mục assets
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveMediaForm} className="space-y-3.5">
              {/* TRƯỜNG 1: Tên hiển thị trên giao diện */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  1. Tên hiển thị trên giao diện:
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    modalMode.includes('audio')
                      ? 'Ví dụ: Nhạc Lofi Piano 2, Tiếng Suối Chảy...'
                      : 'Ví dụ: Video Anime Học Bài, Mưa Rơi Phố Đêm...'
                  }
                  value={formDisplayName}
                  onChange={(e) => setFormDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161e] border border-slate-800 text-white text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* TRƯỜNG 2: Tên file trong thư mục assets */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  2. Tên file trong thư mục assets (hoặc link URL):
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    modalMode.includes('audio')
                      ? 'nhac_nen_2.mp3 (hoặc dán link http...)'
                      : 'video_nen_2.mp4 (hoặc dán link http...)'
                  }
                  value={formFilename}
                  onChange={(e) => setFormFilename(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#16161e] border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-emerald-500"
                />
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  💡 <strong>Quy ước</strong>: Thả file vào thư mục <code>assets/</code>.
                  Ứng dụng sẽ tự động tải từ đường dẫn{' '}
                  <code className="text-slate-300 font-mono">
                    assets/{formFilename.trim().replace(/^assets\//, '') || (modalMode.includes('audio') ? 'nhac_nen.mp3' : 'video_nen.mp4')}
                  </code>
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-950/50 transition-all"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Lưu vào danh sách</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
