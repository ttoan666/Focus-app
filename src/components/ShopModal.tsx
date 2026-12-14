import { Dialog } from './Dialog';
import React, { useState } from 'react';
import { X, Coins, ShieldCheck, Snowflake, Ticket, Check, AlertCircle, ShoppingBag, Sparkles } from 'lucide-react';
import { StreakData } from '../types';
import { buyShopItem } from '../utils/streak';
import { soundManager } from '../utils/audio';
import { COSMETICS } from '../utils/progression';

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  streakData: StreakData;
  onUpdateStreakData: (newData: StreakData) => boolean;
  onOpenGacha?: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  isOpen,
  onClose,
  streakData,
  onUpdateStreakData,
  onOpenGacha,
}) => {
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [preview, setPreview] = useState<string | null>(null);
  if (!isOpen) return null;

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  /**
   * XỬ LÝ MUA VẬT PHẨM
   * Trừ Xu trong ví và tăng số lượng vật phẩm trong túi đồ
   */
  const handlePurchase = (itemId: string, itemPrice: number) => {
    soundManager.playClick();
    const result = buyShopItem(streakData, itemId, itemPrice);

    if (result.success && onUpdateStreakData(result.updatedData)) {
      if (itemId === 'streak_freeze') {
        soundManager.playFreezeBuy();
      } else {
        soundManager.playCoin();
      }
      showToast('success', result.message);
    } else {
      showToast('error', result.success ? 'Không thể lưu giao dịch.' : result.message);
    }
  };

  return (
    <Dialog title="Cửa hàng" onClose={onClose}>
      <div className="relative w-full max-w-2xl bg-[#111118] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar">
        {/* Nút đóng */}
        <button
          aria-label="Đóng cửa hàng"
          onClick={() => {
            soundManager.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-all z-10"
        >
          <X aria-hidden="true" className="w-5 h-5" />
        </button>

        {/* Tiêu đề & Ví tiền Xu */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 border-b border-slate-800 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold mb-2">
              <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
              <span>Tiệm Vật Phẩm Pomodoro</span>
            </div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2">
              Cửa Hàng & Túi Đồ
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Đổi Xu thưởng tích lũy từ các phiên Pomodoro để bảo vệ chuỗi Streak và mua thêm vé quay may mắn.
            </p>
          </div>

          {/* Hộp số dư Xu vàng rực rỡ */}
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#16161e] border border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.15)] shrink-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner">
              <Coins className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] text-amber-400/80 font-bold uppercase tracking-wider block">
                Số Dư Ví Của Bạn
              </span>
              <span className="text-lg font-black text-amber-300 font-mono">
                {streakData.coins ?? 0} <span className="text-xs font-semibold">Xu</span>
              </span>
            </div>
          </div>
        </div>

        {/* Toast thông báo */}
        {toastMessage && (
          <div role="status"
            className={`p-3.5 rounded-2xl mb-5 flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-300 ${
              toastMessage.type === 'success'
                ? 'bg-emerald-950/80 border border-emerald-500/60 text-emerald-200'
                : 'bg-rose-950/80 border border-rose-500/60 text-rose-200'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        )}

        {/* DANH SÁCH VẬT PHẨM TRONG CỬA HÀNG */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {/* VẬT PHẨM 1: ĐÓNG BĂNG CHUỖI (STREAK FREEZE) - 50 XU (TRỌNG TÂM) */}
          <div className="relative p-5 rounded-2xl bg-gradient-to-br from-[#121a29] to-[#16161e] border-2 border-cyan-500/50 hover:border-cyan-400 transition-all shadow-[0_0_20px_rgba(6,182,212,0.12)] flex flex-col justify-between group">
            {/* Huy hiệu khuyên dùng */}
            <div className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-md">
              Bảo Vệ Streak 🔥
            </div>

            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)] group-hover:scale-110 transition-transform">
                  <Snowflake className="w-7 h-7 text-cyan-300 animate-spin" style={{ animationDuration: '12s' }} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white flex items-center gap-1.5">
                    Đóng Băng Chuỗi
                  </h3>
                  <span className="text-[11px] text-cyan-400 font-semibold">
                    Streak Freeze Shield
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                Tự động kích hoạt khi bạn lỡ quên học <strong>&gt; 24 giờ</strong>, giữ nguyên toàn bộ chuỗi ngày học liên tục (Streak) không bị mất!
              </p>

              {/* Tình trạng trong túi đồ */}
              <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs mb-4">
                <span className="text-slate-400">Đang có trong túi đồ:</span>
                <span className="font-bold text-cyan-300 font-mono">
                  {streakData.streakFreezes ?? 0} vật phẩm
                </span>
              </div>
            </div>

            {/* Nút Mua 50 Xu */}
            <button
              id="shop-buy-streak-freeze-btn"
              onClick={() => handlePurchase('streak_freeze', 50)}
              disabled={(streakData.coins ?? 0) < 50}
              className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg ${
                (streakData.coins ?? 0) >= 50
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-cyan-950/40 active:scale-95 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
              }`}
            >
              <Coins className="w-4 h-4 text-amber-400" />
              <span>Mua 1 Băng Bảo Vệ (50 Xu)</span>
            </button>
          </div>

          {/* VẬT PHẨM 2: VÉ QUAY GACHA THÊM - 25 XU */}
          <div className="p-5 rounded-2xl bg-[#16161e] border border-slate-800 hover:border-purple-500/50 transition-all flex flex-col justify-between group">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 group-hover:scale-110 transition-transform">
                  <Ticket className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">
                    Vé Quay Gacha
                  </h3>
                  <span className="text-[11px] text-purple-400 font-semibold">
                    Lucky Spin Ticket
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                Nhận thêm 1 lượt quay vòng quay may mắn ngay lập tức để săn phần thưởng nghỉ ngơi hoặc kho báu tài nguyên.
              </p>

              <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs mb-4">
                <span className="text-slate-400">Vé quay hiện có:</span>
                <span className="font-bold text-purple-300 font-mono">
                  {streakData.gachaTickets ?? 0} vé
                </span>
              </div>
            </div>

            <button
              id="shop-buy-ticket-btn"
              onClick={() => handlePurchase('extra_ticket', 25)}
              disabled={(streakData.coins ?? 0) < 25}
              className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                (streakData.coins ?? 0) >= 25
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white active:scale-95 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
              }`}
            >
              <Coins className="w-4 h-4 text-amber-400" />
              <span>Mua 1 Vé Quay (25 Xu)</span>
            </button>
          </div>
        </div>

        <section className="mb-5 space-y-3">
          <h3 className="font-semibold text-white">Cá nhân hóa</h3>
          {COSMETICS.map(item => {
            const equipped = streakData.equippedCosmetics?.[item.slot] === item.id;
            const owned = streakData.ownedCosmetics?.includes(item.id);
            return (
              <article key={item.id} className="rounded-xl border border-slate-700 bg-[#16161e] p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <h4 className="mr-auto font-medium">{item.name}</h4>
                  <button className="rounded border border-slate-600 px-2 py-1" aria-pressed={preview === item.id} onClick={() => {
                    setPreview(value => value === item.id ? null : item.id);
                    if (item.slot === 'sound') soundManager.playPomodoroComplete(true);
                  }}>Xem thử</button>
                  <button className="rounded bg-cyan-200 px-2 py-1 font-semibold text-slate-950 disabled:opacity-50"
                    disabled={!owned && streakData.coins < item.price}
                    onClick={() => {
                      if (!owned) {
                        const ok = onUpdateStreakData({ ...streakData, coins: streakData.coins - item.price, ownedCosmetics: [...(streakData.ownedCosmetics ?? []), item.id] });
                        if (ok) showToast('success', 'Đã mở khóa ' + item.name);
                        return;
                      }
                      const next = { ...streakData.equippedCosmetics };
                      if (equipped) delete next[item.slot];
                      else next[item.slot] = item.id;
                      onUpdateStreakData({ ...streakData, equippedCosmetics: next });
                    }}>
                    {owned ? equipped ? 'Đang dùng · Gỡ' : 'Đã sở hữu · Dùng' : 'Mở khóa · ' + item.price + ' Xu'}
                  </button>
                </div>
                {preview === item.id && <div className="mt-3 rounded border border-slate-600 p-2 text-xs" data-preview={item.id}>{item.preview}</div>}
              </article>
            );
          })}
        </section>

        {/* Footer ghi chú */}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Tự động lưu trữ an toàn trong LocalStorage
          </span>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="px-5 py-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all"
          >
            Đóng Tiệm
          </button>
        </div>
      </div>
    </Dialog>
  );
};
