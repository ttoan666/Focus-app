import React, { useState } from 'react';
import { Check, Plus, Trash2, Sparkles, GripVertical } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '../types';
import { soundManager } from '../utils/audio';

interface TaskListProps {
  tasks: Task[];
  onAddTask: (text: string, priority?: 'low' | 'medium' | 'high') => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onReorderTasks?: (newTasks: Task[]) => void;
  activeTaskId: string | null;
  onSetActiveTask: (id: string | null) => void;
  isDimmed?: boolean;
}

interface SortableTaskItemProps {
  task: Task;
  isActiveFocus: boolean;
  onToggle: (task: Task) => void;
  onSetActive: (id: string | null) => void;
  onDelete: (id: string) => void;
}

const SortableTaskItem: React.FC<SortableTaskItemProps> = React.memo(({
  task,
  isActiveFocus,
  onToggle,
  onSetActive,
  onDelete,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });

  const reduceMotion = useReducedMotion();
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      data-task-completed={task.completed}
      style={style}
      id={`task-item-${task.id}`}
      className={`group flex items-center justify-between p-2.5 sm:p-3 rounded-2xl border transition-all ${
        isDragging
          ? 'bg-purple-950/60 border-purple-500 shadow-2xl scale-[1.02]'
          : task.completed
          ? 'bg-[#16161e]/40 border-slate-900 text-slate-500'
          : isActiveFocus
          ? 'bg-orange-500/10 border-orange-500/40 text-slate-100 shadow-[0_0_15px_rgba(249,115,22,0.08)]'
          : 'bg-[#16161e] border-slate-800 hover:border-slate-700 text-slate-200'
      }`}
    >
      <div className="flex items-center gap-2 sm:gap-2.5 flex-1 min-w-0">
        {/* Drag Handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="p-1 text-slate-600 hover:text-slate-300 cursor-grab active:cursor-grabbing rounded-lg hover:bg-slate-800/60 transition-colors shrink-0"
          title="Kéo thả để sắp xếp thứ tự"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>

        {/* Bento Checkbox */}
        <button
          type="button"
          onClick={() => onToggle(task)}
          className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all shrink-0 ${
            task.completed
              ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-950/60'
              : 'border-slate-700 hover:border-emerald-500 bg-[#0a0a0c]'
          }`}
        >
          {task.completed && <motion.span initial={reduceMotion ? false : { scale: 0.75, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.14 }}><Check className="w-3.5 h-3.5 stroke-[3]" /></motion.span>}
        </button>

        {/* Task Text with Strikethrough when completed */}
        <span
          onClick={() => onToggle(task)}
          className={`text-xs select-none cursor-pointer truncate flex-1 transition-all ${
            task.completed ? 'line-through text-slate-500' : 'text-slate-200'
          }`}
        >
          {task.text}
        </span>
      </div>

      {/* Actions: Set active focus task & Delete */}
      <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity ml-2 shrink-0">
        {!task.completed && (
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onSetActive(isActiveFocus ? null : task.id);
            }}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
              isActiveFocus
                ? 'bg-orange-500/20 border-orange-500/50 text-orange-400'
                : 'bg-[#111118] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
            title={isActiveFocus ? 'Đang tập trung task này' : 'Chọn làm mục tiêu chính'}
          >
            {isActiveFocus ? 'Đang focus' : 'Chọn focus'}
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            onDelete(task.id);
          }}
          className="p-1.5 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-all"
          title="Xóa công việc"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
});

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onReorderTasks,
  activeTaskId,
  onSetActiveTask,
  isDimmed = false,
}) => {
  const [inputText, setInputText] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    soundManager.playClick();
    onAddTask(inputText.trim(), priority);
    setInputText('');
  };

  const [undoId, setUndoId] = useState<string | null>(null);
  const handleToggle = (task: Task) => {
    if (!task.completed) soundManager.playTaskComplete();
    setUndoId(task.completed ? null : task.id);
    onToggleTask(task.id);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = tasks.findIndex((t) => t.id === active.id);
      const newIndex = tasks.findIndex((t) => t.id === over.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        soundManager.playClick();
        const reordered = arrayMove(tasks, oldIndex, newIndex);
        if (onReorderTasks) {
          onReorderTasks(reordered);
        }
      }
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div
      className={`flex flex-col h-full min-h-0 bg-[#111118] border border-slate-800/80 rounded-3xl p-5 pb-6 shadow-xl backdrop-blur-xl transition-all duration-300 relative overflow-hidden ${
        isDimmed ? 'opacity-40 hover:opacity-100' : 'opacity-100'
      }`}
    >
      {/* Bento Header with Blue Accent Pill & Stats */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4">
        <div className="flex items-center">
          <div className="w-2 h-5 bg-blue-500 rounded-full mr-2.5 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
          <h2 className="font-bold text-white text-sm sm:text-base tracking-wide">
            Danh Sách Mục Tiêu
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-[#16161e] border border-slate-800 px-3 py-1 rounded-full text-xs font-semibold text-slate-400">
            {completedCount}/{tasks.length} xong
          </span>
        </div>
      </div>

      {undoId && tasks.some(task => task.id === undoId && task.completed) && (
        <p role="status" className="mb-2 flex items-center gap-2 text-xs text-emerald-300">
          Đã hoàn thành <button type="button" className="underline" onClick={() => { onToggleTask(undoId); setUndoId(null); }}>Hoàn tác</button>
        </p>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="mb-4">
        <div className="relative flex items-center">
          <input
            id="task-entry"
            aria-label="Tên công việc"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Nhập công việc cần làm và nhấn Enter..."
            className="w-full bg-[#16161e] border border-slate-800 text-slate-200 text-xs rounded-2xl pl-4 pr-12 py-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-500"
          />
          <div className="absolute right-2 flex items-center">
            <button
              id="add-task-btn"
              type="submit"
              disabled={!inputText.trim()}
              className="p-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-30 disabled:hover:bg-blue-600 text-white transition-all shadow-md shadow-blue-900/30 cursor-pointer"
              title="Thêm công việc"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </form>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between gap-1 mb-3 text-xs">
        <div className="flex items-center gap-1 bg-[#16161e] p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => {
              soundManager.playClick();
              setFilter('all');
            }}
            className={`px-3 py-1 rounded-lg font-medium transition-all ${
              filter === 'all'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tất cả ({tasks.length})
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setFilter('active');
            }}
            className={`px-3 py-1 rounded-lg font-medium transition-all ${
              filter === 'active'
                ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Đang làm ({tasks.length - completedCount})
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setFilter('completed');
            }}
            className={`px-3 py-1 rounded-lg font-medium transition-all ${
              filter === 'completed'
                ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Đã xong ({completedCount})
          </button>
        </div>
      </div>

      {/* Task Item List with Sortable Context */}
      <div className="flex-1 overflow-y-auto min-h-0 pr-2 space-y-2.5 custom-scrollbar">
        {filteredTasks.length === 0 ? (
          <div className="h-36 flex flex-col items-center justify-center text-center text-slate-500 text-xs">
            <Sparkles className="w-6 h-6 text-slate-600 mb-2 opacity-50" />
            <p className="font-medium text-slate-400">Chưa có mục tiêu nào trong danh sách.</p>
            <p className="text-[11px] text-slate-600 mt-1">
              Thêm một mục tiêu để bắt đầu phiên tập trung 20 phút!
            </p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredTasks.map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              {filteredTasks.map((task) => (
                <SortableTaskItem
                  key={task.id}
                  task={task}
                  isActiveFocus={activeTaskId === task.id}
                  onToggle={handleToggle}
                  onSetActive={(id) => onSetActiveTask(id)}
                  onDelete={(id) => onDeleteTask(id)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
};
