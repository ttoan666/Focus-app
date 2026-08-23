import React, { useState, useEffect } from 'react';
import {
  X,
  Gift,
  Package,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Trash2,
  Sparkles,
  Plus,
  Tag,
  AlertCircle
} from 'lucide-react';
import { InventoryGiftItem } from '../types';
import {
  loadInventory,
  toggleUseInventoryItem,
  removeInventoryItem,
  addGiftTicketToInventory,
} from '../utils/inventory';
import { soundManager } from '../utils/audio';

interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({ isOpen, onClose }) => {
  const [items, setItems] = useState<InventoryGiftItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'active' | 'used'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  // Tải danh sách vật phẩm mỗi khi mở modal
  useEffect(() => {
    if (isOpen) {
      setItems(loadInventory());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleUse = (item: InventoryGiftItem) => {
    soundManager.playClick();
    const updated = toggleUseInventoryItem(item.id);
    setItems(updated);
  };

  const handleDelete = (id: string) => {
    soundManager.playClick();
    const updated = removeInventoryItem(id);
    setItems(updated);
  };

  const handleCopyCode = (id: string, code?: string) => {
    if (!code) return;
    soundManager.playClick();
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    soundManager.playWinFanfare();
    const updated = addGiftTicketToInventory({
      nameOnUI: newTitle.trim(),
      description: newDesc.trim() || 'Vé quà tùy chỉnh cá nhân',
    });
    setItems(updated);
    setNewTitle('');
    setNewDesc('');
    setIsAddingCustom(false);
  };

  const filteredItems = items.filter((item) => {
    if (filter === 'active') return !item.used;
    if (filter === 'used') return item.used;
    return true;
  });

  const activeCount = items.filter((item) => !item.used).length;
  const usedCount = items.filter((item) => item.used).length;

  return (
    <div
      id="inventory_modal_backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        id="inventory_modal_content"
        className="relative w-full max-w-2xl bg-[#0f0f15] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Mac OS Window Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-[#14141c]">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e]" />
            <div className="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123]" />
            <div className="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29]" />
            <span className="ml-2 font-bold text-sm text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-amber-400" />
              Kho Đồ & Vé Quà Tặng (Inventory)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                soundManager.playClick();
                setIsAddingCustom(!isAddingCustom);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm Vé Mới</span>
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Navigation Bar */}
        <div className="px-6 py-3 border-b border-slate-800/60 bg-[#111119] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 bg-[#161622] p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => {
                soundManager.playClick();
                setFilter('all');
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                filter === 'all'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tất cả ({items.length})
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                setFilter('active');
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                filter === 'active'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Chưa sử dụng ({activeCount})
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                setFilter('used');
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                filter === 'used'
                  ? 'bg-slate-800 text-slate-300 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Đã sử dụng ({usedCount})
            </button>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Quay Gacha để nhận thêm Vé Quà may mắn!</span>
          </div>
        </div>

        {/* Inline Add Custom Gift Ticket Form */}
        {isAddingCustom && (
          <form
            onSubmit={handleAddCustom}
            className="p-4 mx-6 mt-4 rounded-2xl bg-[#161622] border border-amber-500/40 space-y-3 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs font-bold text-amber-300">
              <span className="flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                Tạo Thẻ Quà Tặng / Phần Thưởng Tự Đặt Mới
              </span>
              <button
                type="button"
                onClick={() => setIsAddingCustom(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="Tên vé (VD: Vé Xem Phim Cuối Tuần, Vé Trà Sữa...)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#101018] border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                placeholder="Ghi chú chi tiết điều kiện hoặc phần thưởng..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#101018] border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddingCustom(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-medium"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md shadow-amber-950/40"
              >
                Lưu vào Kho
              </button>
            </div>
          </form>
        )}

        {/* Inventory Item List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
          {filteredItems.length === 0 ? (
            <div className="py-14 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-3">
                <Gift className="w-8 h-8 text-amber-400 opacity-60" />
              </div>
              <h4 className="font-bold text-sm text-slate-300 mb-1">
                {filter === 'used'
                  ? 'Chưa có vé nào đã sử dụng.'
                  : filter === 'active'
                  ? 'Kho đồ đang trống vé quà khả dụng.'
                  : 'Chưa có vé quà tặng nào trong kho đồ.'}
              </h4>
              <p className="text-xs text-slate-500 max-w-sm">
                Hãy hoàn thành các phiên Pomodoro 20 phút để tích lũy vé quay và thử vận may rinh Vé Quà Tặng!
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const formattedDate = new Date(item.acquiredAt).toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={item.id}
                  className={`group relative p-4 rounded-2xl border transition-all ${
                    item.used
                      ? 'bg-[#14141d]/60 border-slate-800/60 opacity-60'
                      : 'bg-[#161622] border-slate-800 hover:border-amber-500/40 shadow-lg shadow-black/20'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3.5">
                      {/* Ticket Icon / Badge */}
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                          item.used
                            ? 'bg-slate-800/40 text-slate-500 border-slate-800'
                            : 'bg-amber-500/20 text-amber-400 border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
                        }`}
                      >
                        <Gift className="w-6 h-6" />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4
                            className={`font-bold text-sm ${
                              item.used ? 'text-slate-400 line-through' : 'text-white'
                            }`}
                          >
                            {item.nameOnUI}
                          </h4>

                          {/* Status Badge */}
                          {item.used ? (
                            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[10px] font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-slate-400" />
                              Đã sử dụng
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-emerald-400" />
                              Sẵn sàng dùng
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-400">{item.description}</p>

                        <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Nhận lúc: {formattedDate}
                          </span>

                          {item.code && (
                            <span className="font-mono bg-[#111118] px-2 py-0.5 rounded border border-slate-800 text-amber-300/90 text-[10px]">
                              Mã: {item.code}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      {item.code && (
                        <button
                          onClick={() => handleCopyCode(item.id, item.code)}
                          className="px-3 py-1.5 rounded-xl bg-[#111118] hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all"
                          title="Sao chép mã quà"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-slate-400" />
                              <span>Mã</span>
                            </>
                          )}
                        </button>
                      )}

                      <button
                        onClick={() => handleToggleUse(item)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                          item.used
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-950/40'
                        }`}
                      >
                        {item.used ? (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Hoàn tác</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Sử dụng vé</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-all"
                        title="Xóa vé"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Info */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-[#14141c] flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>
              Tổng cộng: <strong className="text-white">{items.length}</strong> vé quà (
              <strong className="text-emerald-400">{activeCount}</strong> chưa dùng)
            </span>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-all"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
