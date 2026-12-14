import { useCallback, useEffect, useRef, useState } from 'react';
import { ChillMediaSettings, FocusSession, GachaReward, PomodoroSettings, StreakData, Task, DEFAULT_POMODORO_SETTINGS } from './types';
import { MacHeader } from './components/MacHeader';
import { PomodoroTimer } from './components/PomodoroTimer';
import { TaskList } from './components/TaskList';
import { ChillZoneControls } from './components/ChillZoneControls';
import { GachaWheelModal } from './components/GachaWheel';
import { RewardBreakTimerModal } from './components/RewardBreakTimer';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { GamificationStatsModal } from './components/GamificationStatsModal';
import { InventoryModal } from './components/InventoryModal';
import { BackgroundMedia } from './components/BackgroundMedia';
import { ProgressPanel } from './components/ProgressPanel';
import { Dialog } from './components/Dialog';
import { calculateLevel, loadStreakData, saveStreakData, getTodayDateString } from './utils/streak';
import { calculateGachaReward, loadGachaRewards, saveGachaRewards } from './utils/gacha';
import { addGiftTicketToInventory } from './utils/inventory';
import { completeFocus, questComplete } from './utils/progression';
import { soundManager } from './utils/audio';

const TASKS_STORAGE_KEY = 'pomodoro_gamified_tasks_v1';
const CHILL_STORAGE_KEY = 'pomodoro_gamified_chill_v1';
const POMODORO_SETTINGS_STORAGE_KEY = 'FOCUSFLOW_POMODORO_SETTINGS_CONFIG';

export default function App() {
  // 1. Quản lý trạng thái Task (To-do list) lưu trữ LocalStorage
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = localStorage.getItem(TASKS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return [
      {
        id: '1',
        text: 'Đọc tài liệu ôn tập và tóm tắt ý chính',
        completed: false,
        createdAt: Date.now(),
        priority: 'high',
        estimatedPomodoros: 2,
        completedPomodoros: 0,
      },
      {
        id: '2',
        text: 'Làm bài tập thực hành chương 3',
        completed: false,
        createdAt: Date.now() - 10000,
        priority: 'medium',
        estimatedPomodoros: 1,
        completedPomodoros: 0,
      },
    ];
  });

  // Task đang được chọn làm mục tiêu trong phiên Pomodoro hiện tại
  const [activeTaskId, setActiveTaskId] = useState<string | null>(() => tasks.find(task => !task.completed)?.id ?? null);

  // 2. Quản lý dữ liệu Streak & Gamification (Xu, Level, Băng Bảo Vệ, Mảnh Ghép, Heatmap)
  const [streakData, setStreakData] = useState<StreakData>(() => loadStreakData());

  // 3. Quản lý Cài đặt Pomodoro linh hoạt (Thời gian tập trung, Nghỉ ngắn, Đọc sách)
  const [pomodoroSettings, setPomodoroSettings] = useState<PomodoroSettings>(() => {
    try {
      const saved = localStorage.getItem(POMODORO_SETTINGS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_POMODORO_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // fallback
    }
    return DEFAULT_POMODORO_SETTINGS;
  });

  // 4. Quản lý Danh sách phần thưởng Gacha động (Lưu trữ LocalStorage)
  const [gachaRewards, setGachaRewards] = useState<GachaReward[]>(() => loadGachaRewards());

  // 5. Quản lý Cài đặt Không gian Chill & Media (Video nền + Nhạc Lofi)
  const [chillSettings, setChillSettings] = useState<ChillMediaSettings>(() => {
    try {
      const saved = localStorage.getItem(CHILL_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return {
      sceneId: 'minimal',
      videoUrl: '/video_default.mp4',
      audioUrl: '/music_default.mp3',
      isAudioPlaying: false,
      volume: 0.5,
      ambientType: 'lofi',
      videoPreset: 'lofi_room',
      isVideoEnabled: false,
      videoOpacity: 0.8,
    };
  });

  const [modal, setModal] = useState<'rewards' | 'gacha' | 'shop' | 'settings' | 'inventory' | 'progress' | 'profile' | null>(null);
  const [activeReward, setActiveReward] = useState<GachaReward | null>(null);
  const [summary, setSummary] = useState<{ minutes: number; xp: number; coins: number; milestone: number } | null>(null);
  const [breakRequest, setBreakRequest] = useState(0);
  const [zen, setZen] = useState(false);
  const [isFocusRunning, setIsFocusRunning] = useState(false);
  const [autoZen, setAutoZen] = useState(() => pomodoroSettings.autoZen ?? false);
  const [effects, setEffects] = useState(() => localStorage.getItem('tfocus_sound_effects') !== 'off');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [mediaRetry, setMediaRetry] = useState(0);
  const [storageError, setStorageError] = useState(false);
  const [freezeNotice, setFreezeNotice] = useState(() => streakData.lastFreezeUsedDate === getTodayDateString());
  const [today, setToday] = useState(getTodayDateString);
  const ledger = useRef(streakData);
  const pendingCompletion = useRef<FocusSession | null>(null);

  const commit = useCallback((data: typeof streakData) => {
    if (!saveStreakData(data)) {
      setStorageError(true);
      return false;
    }
    ledger.current = data;
    setStreakData(data);
    setStorageError(false);
    return true;
  }, []);

  useEffect(() => {
    function updateDay() { setToday(getTodayDateString()); }
    const id = window.setInterval(updateDay, 30_000);
    window.addEventListener('focus', updateDay);
    return () => { clearInterval(id); window.removeEventListener('focus', updateDay); };
  }, []);

  useEffect(() => {
    soundManager.enabled = effects;
    soundManager.softChime = streakData.equippedCosmetics?.sound === 'soft-chime';
    localStorage.setItem('tfocus_sound_effects', effects ? 'on' : 'off');
  }, [effects, streakData.equippedCosmetics?.sound]);

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      setStorageError(true);
    }
  }, [tasks]);
  useEffect(() => {
    try {
      localStorage.setItem(POMODORO_SETTINGS_STORAGE_KEY, JSON.stringify({ ...pomodoroSettings, autoZen }));
    } catch {
      setStorageError(true);
    }
  }, [pomodoroSettings, autoZen]);
  useEffect(() => {
    try {
      localStorage.setItem(CHILL_STORAGE_KEY, JSON.stringify(chillSettings));
    } catch {
      setStorageError(true);
    }
  }, [chillSettings]);

  // Reconcile writes after restart if the app closed between recording a session and saving its task.
  useEffect(() => {
    const sessionsByTask = new Map<string, string[]>();
    for (const session of streakData.sessions ?? []) {
      if (!session.taskId) continue;
      const ids = sessionsByTask.get(session.taskId) ?? [];
      ids.push(session.id);
      sessionsByTask.set(session.taskId, ids);
    }
    if (!sessionsByTask.size) return;
    setTasks(current => current.map(task => {
      const applied = new Set(task.appliedSessionIds ?? []);
      const missing = sessionsByTask.get(task.id)?.filter(id => !applied.has(id)) ?? [];
      return missing.length ? {
        ...task,
        completedPomodoros: (task.completedPomodoros ?? 0) + missing.length,
        appliedSessionIds: [...applied, ...missing],
      } : task;
    }));
  }, [streakData.sessions]);

  const complete = useCallback((session: FocusSession) => {
    const result = completeFocus(ledger.current, session);
    if (!result) return;
    if (!commit(result.updatedData)) {
      pendingCompletion.current = session;
      return;
    }
    pendingCompletion.current = null;
    setSummary({ minutes: session.minutes, xp: result.xpEarned, coins: result.coinsEarned, milestone: result.milestone?.coins ?? 0 });
  }, [commit]);

  const startFocus = () => {
    setSummary(null);
    if (autoZen) setZen(true);
  };

  const cancelFocus = useCallback(() => {
    const data = ledger.current;
    if (data.combo?.count) commit({ ...data, combo: undefined });
  }, [commit]);

  const openPack = () => {
    const data = ledger.current;
    if (data.pendingPack) return true;
    if (data.gachaTickets < 1) return false;
    const { reward } = calculateGachaReward(gachaRewards);
    return commit({ ...data, gachaTickets: data.gachaTickets - 1, pendingPack: { id: crypto.randomUUID(), reward } });
  };

  const claimPack = () => {
    const data = ledger.current;
    if (!data.pendingPack) return;
    const { id, reward } = data.pendingPack;
    if (reward.type === 'GiftTicket' || reward.type === 'gift_ticket') {
      const giftId = 'gacha_' + id;
      const inventory = addGiftTicketToInventory({
        id: giftId,
        nameOnUI: reward.giftTicket?.nameOnUI || reward.label,
        description: reward.giftTicket?.description || reward.description,
        code: reward.giftTicket?.code,
      });
      if (!inventory.some(item => item.id === giftId)) { setStorageError(true); return; }
    }
    const xp = data.xp + (reward.bonusXp ?? 0);
    const saved = commit({
      ...data, pendingPack: undefined, xp, level: calculateLevel(xp).level,
      coins: data.coins + (reward.bonusCoins ?? 0),
      spinHistory: [{ rewardLabel: reward.label, rarity: reward.rarity, timestamp: Date.now() }, ...data.spinHistory].slice(0, 30),
    });
    if (!saved) return;
    setModal(null);
    if (reward.type === 'break' || reward.type === 'reading') setActiveReward(reward);
  };

  const selectQuest = (goal: 'sessions' | 'task', taskId?: string) => {
    const data = ledger.current;
    const date = getTodayDateString();
    if (data.quest?.date !== date) commit({ ...data, quest: { date, goal, taskId } });
  };

  const claimQuest = () => {
    const data = ledger.current;
    if (data.quest && questComplete(data, tasks)) {
      commit({ ...data, coins: data.coins + 15, quest: { ...data.quest, claimed: true } });
    }
  };

  const updateChill = (value: Partial<ChillMediaSettings>) => setChillSettings(current => ({ ...current, ...value }));
  const toggleAudio = () => {
    if (chillSettings.isAudioPlaying && !audioPlaying) setMediaRetry(value => value + 1);
    else updateChill({ isAudioPlaying: !chillSettings.isAudioPlaying });
  };

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const element = event.target instanceof HTMLElement ? event.target : null;
      if (event.defaultPrevented || event.repeat || document.querySelector('dialog[open]')) return;
      if (event.key === 'Escape' && zen) { setZen(false); return; }
      if (!event.metaKey || event.altKey || event.ctrlKey || element?.closest('input, textarea, select, [contenteditable]')) return;
      if (event.shiftKey && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setZen(value => !value);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        document.getElementById('pomodoro-toggle-btn')?.click();
      } else if (event.key.toLowerCase() === 'n') {
        event.preventDefault();
        setZen(false);
        requestAnimationFrame(() => document.getElementById('task-entry')?.focus());
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zen]);

  const closeModal = () => setModal(null);
  const activeTask = tasks.find(task => task.id === activeTaskId && !task.completed) ?? null;
  const panelButton = 'rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-100 hover:bg-slate-800';

  return (
    <div
      onClickCapture={event => {
        if (event.target instanceof Element) {
          const button = event.target.closest('button');
          if (button instanceof HTMLButtonElement && !button.disabled) button.focus({ preventScroll: true });
        }
      }}
      onDragOver={event => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); }}
      onDrop={event => { if (event.dataTransfer.files.length) event.preventDefault(); }}
      className="relative min-h-dvh bg-[#10131c] text-slate-200" data-theme={streakData.equippedCosmetics?.theme} data-task-effect={streakData.equippedCosmetics?.effect}>
      <BackgroundMedia settings={chillSettings} onPlaying={setAudioPlaying} retry={mediaRetry} onRetry={() => setMediaRetry(value => value + 1)} />
      <MacHeader zen={zen} onZen={() => setZen(value => !value)} audioPlaying={audioPlaying} onAudio={toggleAudio} hasAudio={Boolean(chillSettings.audioUrl)} data={streakData}
        onProgress={() => setModal('progress')} onSettings={() => setModal('settings')} onRewards={() => setModal('rewards')} />
      {storageError && <div role="alert" className="relative mx-auto mt-2 max-w-fit rounded bg-rose-950 px-3 py-2 text-sm">
        Không thể lưu dữ liệu. Hãy kiểm tra dung lượng.
        {pendingCompletion.current && <button className="ml-2 underline" onClick={() => pendingCompletion.current && complete(pendingCompletion.current)}>Lưu lại phiên</button>}
      </div>}
      {freezeNotice && !zen && <div className="relative mx-auto mt-2 max-w-fit rounded bg-slate-950 px-3 py-2 text-sm">Đã dùng Băng Bảo Vệ Chuỗi. <button className="ml-2 underline" onClick={() => setFreezeNotice(false)}>Đóng</button></div>}
      <main className={'relative mx-auto grid max-w-6xl items-start gap-4 p-4 ' + (zen ? 'max-w-lg' : 'md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]')}>
        <div className="space-y-3">
          <PomodoroTimer
            activeTask={activeTask} isFocusRunning={isFocusRunning} setIsFocusRunning={setIsFocusRunning}
            onCompletePomodoro={complete} onCancelPomodoro={cancelFocus} onStartFocus={startFocus} pomodoroSettings={pomodoroSettings}
            sessionCountToday={streakData.dailyHistory[today] ?? 0} zen={zen} breakRequest={breakRequest}
            onOpenSettings={() => setModal('settings')}
          />
          {summary && (
            <section role="status" className="rounded-2xl border border-slate-700 bg-slate-950 p-4">
              <p className="font-semibold text-white">Hoàn thành {summary.minutes} phút</p>
              <p className="mt-1 text-sm">+{summary.xp} XP · +{summary.coins} Xu · +1 vé{summary.milestone ? ' · Mốc mới +' + summary.milestone + ' Xu' : ''}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="rounded-lg bg-cyan-200 px-3 py-2 text-sm font-semibold text-slate-950" onClick={() => { setBreakRequest(value => value + 1); setSummary(null); }}>Nghỉ</button>
                <button className={panelButton} onClick={() => { setSummary(null); setModal('gacha'); }}>Mở thưởng</button>
                <button className={panelButton} onClick={() => setSummary(null)}>Đóng</button>
              </div>
            </section>
          )}
        </div>
        <div className={zen ? 'hidden' : 'space-y-4'}>
          <div className="h-[min(25rem,65dvh)] min-h-64">
            <TaskList tasks={tasks} activeTaskId={activeTaskId} onSetActiveTask={setActiveTaskId} onReorderTasks={setTasks}
              onAddTask={(text, priority = 'medium') => {
                const id = crypto.randomUUID();
                setTasks(current => [...current, { id, text, priority, completed: false, createdAt: Date.now(), estimatedPomodoros: 1, completedPomodoros: 0 }]);
                setActiveTaskId(current => current ?? id);
              }}
              onToggleTask={id => setTasks(current => current.map(task => task.id === id ? { ...task, completed: !task.completed } : task))}
              onDeleteTask={id => { setTasks(current => current.filter(task => task.id !== id)); setActiveTaskId(current => current === id ? null : current); }}
            />
          </div>
          <ChillZoneControls settings={chillSettings} onUpdateSettings={updateChill} />
        </div>
      </main>

      {modal === 'rewards' && (
        <Dialog title="Phần thưởng" onClose={closeModal}>
          <section className="w-full max-w-md space-y-3 rounded-2xl border border-slate-700 bg-[#111118] p-5">
            <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Phần thưởng</h2><button className={panelButton} onClick={closeModal}>Đóng</button></div>
            <p>{streakData.coins} Xu · {streakData.gachaTickets} vé</p>
            <div className="flex flex-wrap gap-2">
              <button className={panelButton} onClick={() => setModal('gacha')}>Mở thẻ{streakData.pendingPack ? ' · 1 chờ nhận' : ''}</button>
              <button className={panelButton} onClick={() => setModal('shop')}>Cửa hàng</button>
              <button className={panelButton} onClick={() => setModal('inventory')}>Kho vé quà</button>
            </div>
          </section>
        </Dialog>
      )}
      {modal === 'progress' && (
        <Dialog title="Tiến trình" onClose={closeModal}>
          <section className="w-full space-y-3 rounded-2xl bg-[#111118] p-4">
            <div className="flex justify-end gap-2"><button className={panelButton} onClick={() => setModal('profile')}>Hồ sơ và lịch sử thưởng</button><button className={panelButton} onClick={closeModal}>Đóng</button></div>
            <ProgressPanel data={streakData} tasks={tasks} onQuest={selectQuest} onClaim={claimQuest} />
          </section>
        </Dialog>
      )}
      <GachaWheelModal isOpen={modal === 'gacha'} onClose={closeModal} ticketCount={streakData.gachaTickets}
        pending={streakData.pendingPack} onOpenPack={openPack} onClaim={claimPack} rewards={gachaRewards} onOpenSettings={() => setModal('settings')} />
      <ShopModal isOpen={modal === 'shop'} onClose={closeModal} streakData={streakData} onUpdateStreakData={commit} onOpenGacha={() => setModal('gacha')} />
      <GamificationStatsModal isOpen={modal === 'profile'} onClose={closeModal} streakData={streakData}
        onOpenGacha={() => setModal('gacha')} onOpenShop={() => setModal('shop')} />
      <InventoryModal isOpen={modal === 'inventory'} onClose={closeModal} />
      <RewardBreakTimerModal reward={activeReward} onClose={() => setActiveReward(null)} />
      <SettingsModal isOpen={modal === 'settings'} onClose={closeModal} pomodoroSettings={pomodoroSettings} onUpdatePomodoroSettings={setPomodoroSettings}
        gachaRewards={gachaRewards} onUpdateGachaRewards={value => { setGachaRewards(value); saveGachaRewards(value); }}
        autoZen={autoZen} onAutoZen={setAutoZen} effects={effects} onEffects={setEffects} />
    </div>
  );
}
