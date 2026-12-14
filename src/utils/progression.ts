import type { FocusSession, StreakData, Task } from '../types';
import { getTodayDateString, processCompletedPomodoro } from './streak';

export const COSMETICS = [
  { id: 'forest', slot: 'theme', name: 'Rừng đêm', price: 40, preview: 'Nền xanh rêu · điểm nhấn lục lam' },
  { id: 'dusk', slot: 'theme', name: 'Chạng vạng', price: 40, preview: 'Nền tím than · điểm nhấn tím nhạt' },
  { id: 'soft-chime', slot: 'sound', name: 'Chuông dịu', price: 30, preview: 'Một nốt chuông nhẹ khi hết phiên' },
  { id: 'task-glow', slot: 'effect', name: 'Ánh sáng', price: 30, preview: 'Ánh sáng xanh quanh task hoàn thành' },
  { id: 'steady', slot: 'title', name: 'Người học bền bỉ', price: 50, preview: 'Danh hiệu hiển thị ở hồ sơ' },
] as const;

export const MILESTONES = [
  { count: 10, coins: 15 },
  { count: 25, coins: 25 },
  { count: 50, coins: 40 },
];

export function completeFocus(data: StreakData, session: FocusSession) {
  if (data.sessions?.some(entry => entry.id === session.id)) return null;
  const date = getTodayDateString();
  const count = data.combo?.date === date ? data.combo.count + 1 : 1;
  const result = processCompletedPomodoro(data, session.minutes, Math.min(count - 1, 2) * 10);
  const milestone = MILESTONES.find(entry => entry.count === result.updatedData.totalPomodorosCompleted);
  return {
    ...result,
    milestone,
    updatedData: {
      ...result.updatedData,
      coins: result.updatedData.coins + (milestone?.coins ?? 0),
      combo: { date, count },
      sessions: [...(data.sessions ?? []), { ...session, date }],
    },
  };
}

export function questComplete(data: StreakData, tasks: Task[]) {
  const quest = data.quest;
  const date = getTodayDateString();
  if (!quest || quest.date !== date || quest.claimed) return false;
  const today = data.sessions?.filter(session => session.date === date) ?? [];
  return quest.goal === 'sessions'
    ? today.length >= 2
    : tasks.some(task => task.id === quest.taskId && task.completed)
      && today.some(session => session.taskId === quest.taskId);
}
