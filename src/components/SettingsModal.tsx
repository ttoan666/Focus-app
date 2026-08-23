import React, { useState } from 'react';
import {
  X,
  Timer,
  Gift,
  Sliders,
  Plus,
  Trash2,
  Edit2,
  Check,
  RotateCcw,
  Sparkles,
  Coffee,
  BookOpen,
  HelpCircle,
  Percent,
  FileText,
  Video,
  Music,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import {
  PomodoroSettings,
  GachaReward,
  GachaRewardType,
  DEFAULT_POMODORO_SETTINGS,
  ChillMediaSettings,
} from '../types';
import {
  DEFAULT_GACHA_REWARDS,
  PRESET_REWARD_COLORS,
  normalizeProbabilities,
} from '../utils/gacha';
import { soundManager } from '../utils/audio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pomodoroSettings: PomodoroSettings;
  onUpdatePomodoroSettings: (settings: PomodoroSettings) => void;
  gachaRewards: GachaReward[];
  onUpdateGachaRewards: (rewards: GachaReward[]) => void;
  chillSettings: ChillMediaSettings;
  onUpdateChillSettings: (settings: Partial<ChillMediaSettings>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  pomodoroSettings,
  onUpdatePomodoroSettings,
  gachaRewards,
  onUpdateGachaRewards,
  chillSettings,
  onUpdateChillSettings,
}) => {
  const [activeTab, setActiveTab] = useState<'pomodoro' | 'rewards' | 'assets'>('pomodoro');

  // Local state for Pomodoro Settings
  const [focusMin, setFocusMin] = useState<number>(pomodoroSettings.focusDuration || 20);
  const [shortBreakMin, setShortBreakMin] = useState<number>(pomodoroSettings.shortBreakDuration || 5);
  const [readingBreakMin, setReadingBreakMin] = useState<number>(pomodoroSettings.readingBreakDuration || 10);

  // Local state for Rewards List
  const [rewardsList, setRewardsList] = useState<GachaReward[]>(gachaRewards);

  // State for Add/Edit Reward Form
  const [editingRewardId, setEditingRewardId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<GachaReward>>({
    label: '',
    description: '',
    probability: 10,
    type: 'break',
    color: '#10B981',
    durationMinutes: 5,
    quote: '',
  });
  const [isAddingNew, setIsAddingNew] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  // Tính tổng % hiện tại của các phần thưởng (dạng float 2 chữ số thập phân)
  const totalProbability = parseFloat(
    rewardsList
      .reduce((sum, r) => sum + Math.max(0, parseFloat(Number(r.probability || 0).toFixed(2))), 0)
      .toFixed(2)
  );
  const isTotal100 = Math.abs(totalProbability - 100) <= 0.01;

  // Lưu cấu hình Pomodoro
  const handleSavePomodoro = () => {
    soundManager.playClick();
    const updated: PomodoroSettings = {
      focusDuration: Math.max(1, Math.min(180, Number(focusMin) || 20)),
      shortBreakDuration: Math.max(1, Math.min(60, Number(shortBreakMin) || 5)),
      readingBreakDuration: Math.max(1, Math.min(120, Number(readingBreakMin) || 10)),
    };
    onUpdatePomodoroSettings(updated);
    showNotice('Đã lưu cài đặt thời gian Pomodoro thành công!');
  };

  // Nút thiết lập nhanh Pomodoro
  const applyFocusPreset = (min: number) => {
    soundManager.playClick();
    setFocusMin(min);
    const updated = {
      ...pomodoroSettings,
      focusDuration: min,
    };
    onUpdatePomodoroSettings(updated);
    showNotice(`Đã chọn mốc ${min} phút tập trung!`);
  };

  // Khôi phục mặc định Pomodoro
  const handleResetPomodoro = () => {
    soundManager.playClick();
    setFocusMin(DEFAULT_POMODORO_SETTINGS.focusDuration);
    setShortBreakMin(DEFAULT_POMODORO_SETTINGS.shortBreakDuration);
    setReadingBreakMin(DEFAULT_POMODORO_SETTINGS.readingBreakDuration);
    onUpdatePomodoroSettings(DEFAULT_POMODORO_SETTINGS);
    showNotice('Đã khôi phục cài đặt Pomodoro về mặc định (20p - 5p - 10p)');
  };

  // Cập nhật tỷ lệ % trực tiếp của một phần thưởng
  const handleUpdateProbability = (id: string, newProb: number) => {
    const updated = rewardsList.map((r) =>
      r.id === id ? { ...r, probability: Math.max(0, newProb) } : r
    );
    setRewardsList(updated);
    onUpdateGachaRewards(updated);
  };

  // Xóa phần thưởng
  const handleDeleteReward = (id: string) => {
    soundManager.playClick();
    if (rewardsList.length <= 2) {
      alert('Vòng quay cần tối thiểu ít nhất 2 phần thưởng để hoạt động!');
      return;
    }
    const updated = rewardsList.filter((r) => r.id !== id);
    setRewardsList(updated);
    onUpdateGachaRewards(updated);
    showNotice('Đã xóa phần thưởng thành công!');
  };

  // Chuẩn hóa tự động về 100%
  const handleAutoNormalize = () => {
    soundManager.playClick();
    const normalized = normalizeProbabilities(rewardsList);
    setRewardsList(normalized);
    onUpdateGachaRewards(normalized);
    showNotice('Đã tự động cân bằng tổng tỷ lệ trúng về 100%!');
  };

  // Khôi phục phần thưởng mặc định
  const handleResetRewards = () => {
    soundManager.playClick();
    setRewardsList(DEFAULT_GACHA_REWARDS);
    onUpdateGachaRewards(DEFAULT_GACHA_REWARDS);
    showNotice('Đã khôi phục danh sách phần thưởng mặc định!');
  };

  // Bắt đầu chỉnh sửa một phần thưởng
  const startEditReward = (reward: GachaReward) => {
    soundManager.playClick();
    setEditingRewardId(reward.id);
    setIsAddingNew(false);
    setFormData({ ...reward });
  };

  // Bắt đầu thêm phần thưởng mới
  const startAddReward = () => {
    soundManager.playClick();
    setIsAddingNew(true);
    setEditingRewardId(null);
    setFormData({
      label: '',
      description: '',
      probability: 10,
      type: 'break',
      color: PRESET_REWARD_COLORS[rewardsList.length % PRESET_REWARD_COLORS.length],
      durationMinutes: 5,
      quote: '',
    });
  };

  // Lưu form thêm/sửa
  const handleSaveRewardForm = (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.playClick();

    if (!formData.label?.trim()) {
      alert('Vui lòng nhập tên phần thưởng!');
      return;
    }

    if (isAddingNew) {
      const newReward: GachaReward = {
        id: `reward_custom_${Date.now()}`,
        label: formData.label.trim(),
        description: formData.description?.trim() || 'Phần thưởng dành cho người kiên trì!',
        probability: Math.max(1, Number(formData.probability) || 10),
        rarity: (formData.probability && Number(formData.probability) <= 10) ? 'epic' : (formData.probability && Number(formData.probability) <= 30) ? 'rare' : 'common',
        color: formData.color || '#10B981',
        textColor: '#FFFFFF',
        type: formData.type || 'break',
        durationMinutes: formData.durationMinutes || (formData.type === 'break' ? 5 : 10),
        icon: formData.type === 'reading' ? 'BookOpen' : formData.type === 'break' ? 'Coffee' : 'Sparkles',
        quote: formData.quote?.trim() || 'Kỷ luật tự giác tạo nên sự tự do đích thực.',
      };
      const updated = [...rewardsList, newReward];
      setRewardsList(updated);
      onUpdateGachaRewards(updated);
      setIsAddingNew(false);
      showNotice(`Đã thêm phần thưởng "${newReward.label}"!`);
    } else if (editingRewardId) {
      const updated = rewardsList.map((r) => {
        if (r.id === editingRewardId) {
          return {
            ...r,
            label: formData.label?.trim() || r.label,
            description: formData.description?.trim() || r.description,
            probability: Math.max(1, Number(formData.probability) || r.probability),
            color: formData.color || r.color,
            type: formData.type || r.type,
            durationMinutes: formData.durationMinutes || r.durationMinutes,
            quote: formData.quote?.trim() || r.quote,
          };
        }
        return r;
      });
      setRewardsList(updated);
      onUpdateGachaRewards(updated);
      setEditingRewardId(null);
      showNotice('Đã cập nhật phần thưởng thành công!');
    }
  };

  const showNotice = (msg: string) => {
    setSaveSuccessMsg(msg);
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#111118] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Ambient Glow */}
        <div className="absolute -top-32 -left-32 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          id="settings-close-btn"
          onClick={() => {
            soundManager.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-all z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Title */}
        <div className="flex items-center gap-3 mb-5 z-10">
          <div className="w-10 h-10 rounded-2xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shadow-md">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Bảng Cài Đặt Hệ Thống
            </h2>
            <p className="text-xs text-slate-400">
              Tùy chỉnh thời lượng Pomodoro, tỷ lệ xác suất Gacha & quản lý Assets.
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 p-1 bg-[#16161e] border border-slate-800 rounded-2xl mb-5 text-xs z-10 shrink-0">
          <button
            id="tab-pomodoro-settings"
            onClick={() => {
              soundManager.playClick();
              setActiveTab('pomodoro');
            }}
            className={`flex-1 py-2 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'pomodoro'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-950/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>Thời Gian Pomodoro</span>
          </button>

          <button
            id="tab-rewards-settings"
            onClick={() => {
              soundManager.playClick();
              setActiveTab('rewards');
            }}
            className={`flex-1 py-2 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'rewards'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-950/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Quản Lý Phần Thưởng</span>
          </button>

          <button
            id="tab-assets-settings"
            onClick={() => {
              soundManager.playClick();
              setActiveTab('assets');
            }}
            className={`flex-1 py-2 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'assets'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-950/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Hướng Dẫn & Assets</span>
          </button>
        </div>

        {/* Floating Success Notification */}
        {saveSuccessMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200 z-10">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-medium">{saveSuccessMsg}</span>
          </div>
        )}

        {/* Tab Content Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 z-10 space-y-6">
          {/* ================================================================
              TAB 1: CÀI ĐẶT THỜI GIAN POMODORO
              ================================================================ */}
          {activeTab === 'pomodoro' && (
            <div className="space-y-6">
              {/* Focus Time Card */}
              <div className="p-5 rounded-3xl bg-[#16161e] border border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                      <Timer className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">Thời Gian Tập Trung (Focus)</h3>
                      <p className="text-[11px] text-slate-400">Thời lượng mỗi phiên Pomodoro</p>
                    </div>
                  </div>
                  <span className="font-mono font-black text-2xl text-orange-400 bg-[#111118] px-3.5 py-1 rounded-2xl border border-slate-800">
                    {focusMin} <span className="text-xs font-normal text-slate-400">Phút</span>
                  </span>
                </div>

                {/* Quick Presets: 15p, 20p, 25p, 45p, 60p */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Mốc bấm nhanh thông dụng:
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {[15, 20, 25, 45, 60].map((min) => (
                      <button
                        key={min}
                        onClick={() => applyFocusPreset(min)}
                        className={`py-2.5 rounded-2xl font-bold text-xs border transition-all active:scale-95 ${
                          focusMin === min
                            ? 'bg-orange-500 text-white border-orange-400 shadow-md shadow-orange-950/50'
                            : 'bg-[#111118] text-slate-300 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {min} Phút
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Number Input & Slider */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Hoặc nhập số phút tùy ý (1 - 120 phút):
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={120}
                      value={focusMin}
                      onChange={(e) => setFocusMin(Number(e.target.value))}
                      className="flex-1 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
                    />
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={focusMin}
                      onChange={(e) => setFocusMin(Math.max(1, Number(e.target.value)))}
                      className="w-20 px-3 py-2 rounded-xl bg-[#111118] border border-slate-800 text-white font-mono font-bold text-sm text-center focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* Break Times Card */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Short break */}
                <div className="p-4 rounded-3xl bg-[#16161e] border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2">
                    <Coffee className="w-4 h-4 text-emerald-400" />
                    <h4 className="font-bold text-xs text-white">Nghỉ Ngắn (Short Break)</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    {[3, 5, 8].map((min) => (
                      <button
                        key={min}
                        onClick={() => {
                          soundManager.playClick();
                          setShortBreakMin(min);
                        }}
                        className={`flex-1 py-1.5 rounded-xl font-bold text-xs border transition-all ${
                          shortBreakMin === min
                            ? 'bg-emerald-500 text-white border-emerald-400'
                            : 'bg-[#111118] text-slate-400 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {min}P
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={shortBreakMin}
                      onChange={(e) => setShortBreakMin(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-1.5 rounded-xl bg-[#111118] border border-slate-800 text-white font-mono font-bold text-xs text-center"
                    />
                    <span className="text-[11px] text-slate-500 shrink-0">phút</span>
                  </div>
                </div>

                {/* Reading / Long break */}
                <div className="p-4 rounded-3xl bg-[#16161e] border border-slate-800 space-y-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-purple-400" />
                    <h4 className="font-bold text-xs text-white">Đọc Sách / Nghỉ Dài</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    {[10, 15, 20].map((min) => (
                      <button
                        key={min}
                        onClick={() => {
                          soundManager.playClick();
                          setReadingBreakMin(min);
                        }}
                        className={`flex-1 py-1.5 rounded-xl font-bold text-xs border transition-all ${
                          readingBreakMin === min
                            ? 'bg-purple-600 text-white border-purple-400'
                            : 'bg-[#111118] text-slate-400 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        {min}P
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={readingBreakMin}
                      onChange={(e) => setReadingBreakMin(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-1.5 rounded-xl bg-[#111118] border border-slate-800 text-white font-mono font-bold text-xs text-center"
                    />
                    <span className="text-[11px] text-slate-500 shrink-0">phút</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={handleResetPomodoro}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#16161e] hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục mặc định</span>
                </button>

                <button
                  onClick={handleSavePomodoro}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-lg shadow-orange-950/50 transition-all transform active:scale-95"
                >
                  <Check className="w-4 h-4" />
                  <span>Áp dụng cài đặt</span>
                </button>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 2: QUẢN LÝ PHẦN THƯỞNG GACHA
              ================================================================ */}
          {activeTab === 'rewards' && (
            <div className="space-y-5">
              {/* Summary Bar with Probability Counter & Auto Normalize Button */}
              <div className="p-4 rounded-3xl bg-[#16161e] border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`px-3 py-2 rounded-2xl flex items-center justify-center font-mono font-bold text-xs border ${
                      isTotal100
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                    }`}
                  >
                    {totalProbability.toFixed(2)}%
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-white">
                      {isTotal100 ? 'Tỷ Lệ Đã Chuẩn (100.00%)' : 'Tổng Tỷ Lệ Chưa Chuẩn 100.00%'}
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      {isTotal100
                        ? 'Các phần thưởng đã sẵn sàng cho vòng quay may mắn!'
                        : 'Bấm nút "Cân bằng 100%" để tự động chia đều về đúng 100.00%'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {!isTotal100 && (
                    <button
                      onClick={handleAutoNormalize}
                      className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 text-xs font-bold transition-all"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Cân bằng 100%</span>
                    </button>
                  )}
                  <button
                    onClick={startAddReward}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md shadow-purple-950/50 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm Phần Thưởng</span>
                  </button>
                </div>
              </div>

              {/* Add / Edit Form Modal Inline */}
              {(isAddingNew || editingRewardId) && (
                <form
                  onSubmit={handleSaveRewardForm}
                  className="p-5 rounded-3xl bg-[#16161e] border-2 border-purple-500/40 shadow-xl space-y-4 animate-in fade-in duration-200"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <h4 className="font-bold text-sm text-purple-300 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      {isAddingNew ? 'Thêm Phần Thưởng Mới' : 'Chỉnh Sửa Phần Thưởng'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingNew(false);
                        setEditingRewardId(null);
                      }}
                      className="p-1 rounded-full text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Tên phần thưởng */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Tên phần thưởng:
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: Vé nạp game 10k, Uống trà sữa..."
                        value={formData.label || ''}
                        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-[#111118] border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                      />
                    </div>

                    {/* Tỷ lệ trúng % dạng float */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Tỷ lệ trúng thưởng (%):
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          max={100}
                          required
                          value={formData.probability ?? 10}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              probability: Math.max(0, parseFloat(Number(e.target.value).toFixed(2))),
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-xl bg-[#111118] border border-slate-800 text-white font-mono font-bold text-xs focus:outline-none focus:border-purple-500"
                        />
                        <span className="text-xs text-slate-400 font-bold">%</span>
                      </div>
                    </div>

                    {/* Loại phần thưởng */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Loại phần thưởng:
                      </label>
                      <select
                        value={formData.type || 'break'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            type: e.target.value as GachaRewardType,
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl bg-[#111118] border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                      >
                        <option value="break">Nghỉ ngơi (Break Time)</option>
                        <option value="reading">Đọc sách (Reading Time)</option>
                        <option value="luck">Chúc may mắn / Kỷ luật</option>
                        <option value="bonus_xp">Thưởng điểm XP & Xu</option>
                        <option value="GiftTicket">Vé Quà Tặng (Lưu vào Kho đồ Inventory)</option>
                        <option value="custom">Tùy biến khác</option>
                      </select>
                    </div>

                    {/* Thời lượng (nếu là break/reading) */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Thời gian áp dụng (phút):
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={formData.durationMinutes || 5}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            durationMinutes: Math.max(1, Number(e.target.value)),
                          })
                        }
                        className="w-full px-3.5 py-2 rounded-xl bg-[#111118] border border-slate-800 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  {/* Mô tả & Quote */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Mô tả chi tiết:
                    </label>
                    <input
                      type="text"
                      placeholder="Mô tả hành động cần làm khi trúng..."
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#111118] border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  {/* Màu sắc trên vòng quay */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
                      Màu hiển thị trên vòng quay:
                    </label>
                    <div className="flex items-center gap-2">
                      {PRESET_REWARD_COLORS.map((col) => (
                        <button
                          type="button"
                          key={col}
                          onClick={() => setFormData({ ...formData, color: col })}
                          className={`w-7 h-7 rounded-full transition-transform ${
                            formData.color === col ? 'scale-125 ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Form Action Buttons */}
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingNew(false);
                        setEditingRewardId(null);
                      }}
                      className="px-4 py-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2 rounded-full bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md shadow-purple-950/50"
                    >
                      {isAddingNew ? 'Lưu Phần Thưởng' : 'Cập Nhật'}
                    </button>
                  </div>
                </form>
              )}

              {/* List of Current Rewards */}
              <div className="space-y-2.5">
                {rewardsList.map((item, index) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-[#16161e] border border-slate-800 flex items-center justify-between gap-3 hover:border-slate-700 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Color indicator dot */}
                      <div
                        className="w-4 h-4 rounded-full shrink-0 shadow-sm"
                        style={{ backgroundColor: item.color }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-white truncate">
                            {item.label}
                          </span>
                          {item.durationMinutes && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 shrink-0 font-medium">
                              {item.durationMinutes}P
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Weight % and action buttons */}
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 bg-[#111118] px-2.5 py-1 rounded-xl border border-slate-800">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          max={100}
                          value={item.probability}
                          onChange={(e) =>
                            handleUpdateProbability(
                              item.id,
                              Math.max(0, parseFloat(Number(e.target.value).toFixed(2)))
                            )
                          }
                          className="w-14 bg-transparent text-right font-mono font-bold text-xs text-purple-400 focus:outline-none"
                        />
                        <span className="text-[11px] font-bold text-slate-500">%</span>
                      </div>

                      <button
                        onClick={() => startEditReward(item)}
                        className="p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-all"
                        title="Chỉnh sửa"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleDeleteReward(item.id)}
                        className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-all"
                        title="Xóa phần thưởng"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Reset Rewards Button */}
              <div className="pt-2 flex justify-between items-center">
                <button
                  onClick={handleResetRewards}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#16161e] hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục phần thưởng mặc định (50% - 20% - 30%)</span>
                </button>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 3: HƯỚNG DẪN & QUẢN LÝ ASSETS (NHẠC & VIDEO)
              ================================================================ */}
          {activeTab === 'assets' && (
            <div className="space-y-5 text-xs text-slate-300">
              {/* Status Box */}
              <div className="p-4 rounded-3xl bg-[#16161e] border border-slate-800 space-y-3">
                <h4 className="font-bold text-sm text-white flex items-center gap-2">
                  <Video className="w-4 h-4 text-orange-400" />
                  Trạng Thái Media & Chế Độ Dự Phòng (Preview Fallback)
                </h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Khi chạy trên trình duyệt web chưa có file local, hệ thống đã cài đặt cơ chế tự bắt lỗi <code className="text-orange-300 bg-[#111118] px-1 py-0.5 rounded">onError</code>. 
                  Nếu không tìm thấy <code className="text-orange-300 bg-[#111118] px-1 py-0.5 rounded">assets/video_nen.mp4</code>, ứng dụng sẽ tự động chuyển sang video Lofi Chill online chất lượng cao hoặc phông nền tối Bento, đảm bảo không bao giờ bị màn hình đen.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-2xl bg-[#111118] border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Music className="w-4 h-4 text-emerald-400" />
                      <span className="font-semibold text-xs">File nhạc cục bộ:</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">assets/nhac_nen.mp3</span>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#111118] border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Video className="w-4 h-4 text-blue-400" />
                      <span className="font-semibold text-xs">File video cục bộ:</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">assets/video_nen.mp4</span>
                  </div>
                </div>
              </div>

              {/* Instructions Guide */}
              <div className="p-5 rounded-3xl bg-[#16161e] border border-slate-800 space-y-3.5">
                <h4 className="font-bold text-sm text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-400" />
                  Hướng Dẫn Tự Copy File Vào Thư Mục (huong_dan.txt)
                </h4>

                <ol className="list-decimal list-inside space-y-2 text-slate-300 text-xs leading-relaxed">
                  <li>
                    <strong className="text-white">Chuẩn bị file:</strong> 1 file video <code className="text-orange-400">.mp4</code> (720p hoặc 1080p) và 1 file nhạc <code className="text-emerald-400">.mp3</code> (Lofi/Mưa/Ambient).
                  </li>
                  <li>
                    <strong className="text-white">Đổi tên file chuẩn:</strong> Đổi tên chính xác thành:
                    <div className="mt-1 ml-4 space-y-1 font-mono text-[11px] text-orange-300">
                      <div>• video_nen.mp4</div>
                      <div>• nhac_nen.mp3</div>
                    </div>
                  </li>
                  <li>
                    <strong className="text-white">Thả vào thư mục:</strong> Copy 2 file trên vào thư mục <code className="text-purple-400">assets/</code> của dự án.
                  </li>
                  <li>
                    <strong className="text-white">Thưởng thức:</strong> Mở bảng &quot;Không Gian Chill & Nhạc&quot; ở cột phải, chọn nguồn &quot;File cục bộ&quot; và bật Video / Nhạc.
                  </li>
                </ol>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 z-10">
          <span>Tất cả cài đặt được tự động lưu vào LocalStorage</span>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition-all"
          >
            Đóng bảng
          </button>
        </div>
      </div>
    </div>
  );
};
