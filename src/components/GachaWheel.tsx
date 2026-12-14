import { useState } from 'react';
import { Gift, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Dialog } from './Dialog';
import type { StreakData, GachaReward } from '../types';
import { DEFAULT_GACHA_REWARDS, formatProbability } from '../utils/gacha';
import { soundManager } from '../utils/audio';

export function GachaWheelModal(props: {
  isOpen: boolean;
  onClose: () => void;
  ticketCount: number;
  pending: StreakData['pendingPack'];
  onOpenPack: () => boolean;
  onClaim: () => void;
  rewards: GachaReward[];
  onOpenSettings: () => void;
}) {
  return props.isOpen ? <GachaDialog {...props} /> : null;
}

function GachaDialog({ onClose, ticketCount, pending, onOpenPack, onClaim, rewards, onOpenSettings }: Parameters<typeof GachaWheelModal>[0]) {
  const [revealed, setRevealed] = useState(false);
  const reduceMotion = useReducedMotion();
  const weights = rewards.filter(item => Number.isFinite(item.probability) && item.probability > 0);
  const pool = weights.length ? weights : DEFAULT_GACHA_REWARDS;
  const total = pool.reduce((sum, item) => sum + item.probability, 0);

  function reveal() {
    if (!pending && !onOpenPack()) return;
    setRevealed(true);
    if (pending?.reward.rarity === 'epic') soundManager.playEpicFanfare();
    else soundManager.playWinFanfare();
  }

  return (
    <Dialog title="Thẻ phần thưởng" onClose={onClose}>
      <section className="relative w-full max-w-md rounded-2xl border border-slate-700 bg-[#111118] p-6">
        <button className="absolute right-4 top-4 p-2" onClick={onClose} aria-label="Đóng phần thưởng"><X size={18} /></button>
        <h2 className="mb-1 text-xl font-semibold text-white">Thẻ phần thưởng</h2>
        <p className="mb-5 text-sm text-slate-300">{ticketCount} vé {pending ? '· 1 gói chờ nhận' : ''}</p>
        {revealed && pending ? (
          <motion.div initial={reduceMotion ? false : { rotateY: -75, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} className="rounded-xl border border-violet-500/40 bg-violet-500/10 p-4">
            <p className="text-xs font-semibold uppercase text-violet-300">{{ common: 'Thường', rare: 'Hiếm', epic: 'Sử thi' }[pending.reward.rarity]}</p>
            <h3 className="mt-1 font-semibold text-white">{pending.reward.label}</h3>
            <p className="mt-2 text-sm">{pending.reward.description}</p>
            <button className="mt-4 rounded-lg bg-violet-300 px-4 py-2 font-semibold text-slate-950" onClick={onClaim}>Nhận thưởng</button>
          </motion.div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button onClick={reveal} disabled={!pending && ticketCount < 1} className="inline-flex items-center gap-2 rounded-lg bg-violet-300 px-4 py-2 font-semibold text-slate-950 disabled:opacity-50"><Gift size={16} />{pending ? 'Lật thẻ' : 'Mở một gói'}</button>
            {pending && <button onClick={onClaim} className="rounded-lg border border-slate-600 px-4 py-2">Nhận nhanh</button>}
          </div>
        )}
        <details className="mt-5 text-sm">
          <summary className="cursor-pointer">Xác suất phần thưởng</summary>
          <ul className="mt-2 space-y-1">
            {pool.map(item => <li className="flex justify-between gap-3" key={item.id}><span>{item.label}</span><span>{formatProbability(item.probability / total * 100)}</span></li>)}
          </ul>
          <button onClick={onOpenSettings} className="mt-3 underline">Cấu hình phần thưởng</button>
        </details>
      </section>
    </Dialog>
  );
}
