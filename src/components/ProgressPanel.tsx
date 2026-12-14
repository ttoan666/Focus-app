import { useState } from 'react';
import type { StreakData, Task } from '../types';
import { getTodayDateString } from '../utils/streak';
import { COSMETICS, MILESTONES, questComplete } from '../utils/progression';
import { JourneyHeatmap } from './JourneyHeatmap';

export function ProgressPanel({ data, tasks, onQuest, onClaim }: {
  data: StreakData;
  tasks: Task[];
  onQuest: (goal: 'sessions' | 'task', taskId?: string) => void;
  onClaim: () => void;
}) {
  const today = getTodayDateString();
  const date = new Date();
  const dayOfWeek = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - dayOfWeek);
  const weekStart = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  const weekMinutes = (data.sessions ?? []).filter(session => session.date >= weekStart && session.date <= today)
    .reduce((sum, session) => sum + session.minutes, 0);
  const quest = data.quest?.date === today ? data.quest : undefined;
  const milestone = MILESTONES.find(entry => data.totalPomodorosCompleted < entry.count);
  const title = COSMETICS.find(item => item.id === data.equippedCosmetics?.title);
  const activeTasks = tasks.filter(task => !task.completed);
  const [questTask, setQuestTask] = useState('');
  const selectedTask = activeTasks.find(task => task.id === questTask) ?? activeTasks[0];
  const goalLabel = quest?.goal === 'task' ? tasks.find(task => task.id === quest.taskId)?.text ?? 'Task đã chọn' : undefined;
  const countToday = data.sessions?.filter(session => session.date === today).length ?? 0;

  return (
    <div className="w-full space-y-4">
      <section className="rounded-2xl border border-slate-700 bg-[#111118] p-4">
        <h2 className="font-semibold text-white">Tiến trình học</h2>
        {title && <p className="mt-1 text-sm text-cyan-200">{title.name}</p>}
        <div className="my-3 flex flex-wrap gap-4 text-sm">
          <span><strong>{weekMinutes}</strong> phút tuần này · phiên ghi theo thời lượng</span>
          <span><strong>{data.totalMinutesFocused}</strong> phút tích lũy</span>
          <span><strong>{data.xp} XP</strong> · cấp {data.level}</span>
          <span><strong>{data.currentStreak}</strong> ngày liên tục</span>
        </div>
        {milestone && <div className="mb-3 text-sm"><label>Cột mốc kế tiếp · {data.totalPomodorosCompleted}/{milestone.count} phiên <progress className="ml-2" max={milestone.count} value={data.totalPomodorosCompleted} /></label></div>}
        <details className="text-sm">
          <summary className="cursor-pointer">Số phiên theo task</summary>
          <ul className="mt-2 space-y-1">{tasks.map(task => <li key={task.id}>{task.text} · {task.completedPomodoros} phiên</li>)}</ul>
        </details>
      </section>
      <section className="rounded-2xl border border-slate-700 bg-[#111118] p-4 text-sm">
        <h2 className="mb-2 font-semibold text-white">Nhiệm vụ hôm nay</h2>
        {quest ? (
          <>
            <p>{quest.goal === 'sessions' ? 'Hoàn thành hai phiên tập trung' : 'Hoàn thành một phiên và đánh dấu xong task: ' + goalLabel}</p>
            <p className="mt-1 text-slate-300">{quest.goal === 'sessions' ? Math.min(countToday, 2) + '/2 phiên · ' : ''}{quest.claimed ? 'Đã nhận 15 Xu' : 'Thưởng 15 Xu'}</p>
            {questComplete(data, tasks) && <button className="mt-2 rounded bg-cyan-200 px-3 py-2 font-semibold text-slate-950" onClick={onClaim}>Nhận 15 Xu</button>}
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button className="rounded border border-slate-600 px-3 py-2" onClick={() => onQuest('sessions')}>Chọn mục tiêu hai phiên</button>
            {selectedTask && <>
              <select aria-label="Task cho nhiệm vụ hôm nay" className="max-w-52 rounded border border-slate-600 bg-slate-900 p-2" value={selectedTask.id} onChange={e => setQuestTask(e.target.value)}>
                {activeTasks.map(task => <option key={task.id} value={task.id}>{task.text}</option>)}
              </select>
              <button className="rounded border border-slate-600 px-3 py-2" onClick={() => onQuest('task', selectedTask.id)}>Chọn task</button>
            </>}
          </div>
        )}
      </section>
      <JourneyHeatmap streakData={data} />
    </div>
  );
}
