import React, { useState, useEffect } from 'react';
import { Sparkles, X, Gift, Package, CheckCircle2, Music, Flame, Award, BookOpen, Smile, Coins, Sliders, Coffee } from 'lucide-react';
import confetti from 'canvas-confetti';
import { GachaReward } from '../types';
import { DEFAULT_GACHA_REWARDS, calculateGachaReward, formatProbability } from '../utils/gacha';
import { soundManager } from '../utils/audio';

interface GachaWheelModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketCount: number;
  onUseTicket: () => boolean; // return true if ticket used
  onRewardReceived: (reward: GachaReward) => void;
  rewards?: GachaReward[];
  onOpenSettings?: () => void;
  onOpenInventory?: () => void;
}

type Step = 'idle' | 'opening' | 'selecting' | 'revealed';

export const GachaWheelModal: React.FC<GachaWheelModalProps> = ({
  isOpen,
  onClose,
  ticketCount,
  onUseTicket,
  onRewardReceived,
  rewards = DEFAULT_GACHA_REWARDS,
  onOpenSettings,
  onOpenInventory,
}) => {
  const [step, setStep] = useState<Step>('idle');
  const [wonReward, setWonReward] = useState<GachaReward | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);

  const activeRewards = rewards && rewards.length > 0 ? rewards : DEFAULT_GACHA_REWARDS;

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('idle');
      setWonReward(null);
      setSelectedCardId(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const triggerConfetti = (isEpic: boolean = false) => {
    if (isEpic) {
      confetti({
        particleCount: 120,
        spread: 100,
        origin: { y: 0.5 },
        colors: ['#F59E0B', '#EC4899', '#8B5CF6', '#10B981', '#3B82F6'],
      });
      setTimeout(() => {
        confetti({ particleCount: 80, angle: 60, spread: 55, origin: { x: 0 } });
        confetti({ particleCount: 80, angle: 120, spread: 55, origin: { x: 1 } });
      }, 250);
    } else {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    }
  };

  const handleOpenPack = () => {
    if (ticketCount <= 0) {
      alert('Bạn chưa có Vé! Hãy hoàn thành 1 phiên Pomodoro tập trung để nhận vé.');
      return;
    }

    const success = onUseTicket();
    if (!success) return;

    soundManager.playClick();
    setStep('opening');

    // Tích tắc âm thanh trong lúc mở gói
    let ticks = 0;
    const tickInterval = setInterval(() => {
      soundManager.playTick();
      ticks++;
      if (ticks > 8) clearInterval(tickInterval);
    }, 150);

    // Thời gian mở gói
    setTimeout(() => {
      setStep('selecting');
    }, 1500);
  };

  const handleSelectCard = (id: number) => {
    if (step !== 'selecting') return;
    
    soundManager.playClick();
    setSelectedCardId(id);
    
    // Tính toán kết quả
    const { reward } = calculateGachaReward(activeRewards);
    setWonReward(reward);
    setStep('revealed');

    // Chờ animation lật xong rồi bắn pháo hoa
    setTimeout(() => {
      if (reward.rarity === 'epic') {
        soundManager.playEpicFanfare();
        triggerConfetti(true);
      } else {
        soundManager.playWinFanfare();
        triggerConfetti(false);
      }
    }, 400);
  };

  const handleClaimReward = () => {
    if (wonReward) {
      soundManager.playClick();
      onRewardReceived(wonReward); // THỰC THI PHẦN THƯỞNG KHI BẤM NÚT NÀY
      onClose();
    }
  };

  const handleClose = () => {
    // Không cho phép đóng nếu đã mở vé và đang ở trạng thái chưa nhận thưởng
    if (step === 'opening' || step === 'selecting' || step === 'revealed') {
      return;
    }
    soundManager.playClick();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#111118] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden flex flex-col items-center max-h-[92vh] overflow-y-auto custom-scrollbar">
        {/* Decorative Glow */}
        <div className="absolute -top-24 -left-24 w-60 h-60 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-60 h-60 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Top Controls */}
        <div className="absolute top-4 right-4 flex items-center gap-1.5 z-10">
          {step === 'idle' && onOpenInventory && (
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
                onOpenInventory();
              }}
              className="p-1.5 sm:px-3 sm:py-1.5 rounded-full text-purple-300 bg-purple-950/50 hover:bg-purple-900/60 border border-purple-500/40 transition-all flex items-center gap-1.5 text-xs font-bold"
              title="Mở Kho Đồ (Inventory)"
            >
              <Package className="w-4 h-4 text-purple-400" />
              <span className="hidden sm:inline">Kho Đồ</span>
            </button>
          )}
          {step === 'idle' && onOpenSettings && (
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
                onOpenSettings();
              }}
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
              title="Cài đặt tỷ lệ phần thưởng"
            >
              <Sliders className="w-5 h-5" />
            </button>
          )}
          {step === 'idle' && (
            <button
              onClick={handleClose}
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Header */}
        <div className="text-center mb-6 z-10">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-bold mb-2">
            <Package className="w-3.5 h-3.5 text-indigo-400" />
            <span>Mở Thẻ Phần Thưởng</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Gói Thẻ May Mắn
          </h2>
          {step === 'idle' && (
            <p className="text-xs text-slate-400 mt-2 max-w-sm mx-auto">
              Sử dụng 1 vé để mở gói thẻ. Bên trong ẩn chứa các phần thưởng giá trị.
            </p>
          )}
        </div>

        {/* CÁC TRẠNG THÁI */}
        <div className="w-full flex-1 flex flex-col items-center justify-center min-h-[300px] z-10">
          
          {step === 'idle' && (
            <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
              <div className="relative w-40 h-48 mb-8 bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-900 rounded-xl shadow-2xl shadow-indigo-900/50 border-2 border-indigo-400/50 flex flex-col items-center justify-center transform hover:scale-105 hover:-translate-y-2 transition-all cursor-pointer" onClick={handleOpenPack}>
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20 rounded-xl" />
                <Sparkles className="w-12 h-12 text-white/80 mb-2 drop-shadow-lg" />
                <span className="font-black text-white tracking-widest uppercase text-sm drop-shadow-md">EPIC PACK</span>
              </div>
              
              <button
                onClick={handleOpenPack}
                disabled={ticketCount <= 0}
                className="py-3 px-8 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-lg shadow-indigo-900/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Package className="w-5 h-5" />
                <span>Mở Gói Thẻ (Cần 1 Vé)</span>
              </button>
              <div className="mt-4 text-slate-400 text-sm font-medium">
                Bạn đang có: <strong className="text-indigo-400">{ticketCount} Vé</strong>
              </div>
            </div>
          )}

          {step === 'opening' && (
            <div className="flex flex-col items-center animate-pulse">
              <div className="relative w-40 h-48 mb-8 bg-gradient-to-br from-indigo-500 via-purple-500 to-indigo-800 rounded-xl shadow-[0_0_50px_rgba(99,102,241,0.6)] border-2 border-indigo-300 flex flex-col items-center justify-center animate-bounce">
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-30 rounded-xl" />
                <Sparkles className="w-16 h-16 text-white animate-spin-slow" />
              </div>
              <p className="text-indigo-400 font-bold animate-pulse">Đang xé gói thẻ...</p>
            </div>
          )}

          {(step === 'selecting' || step === 'revealed') && (
            <div className="w-full flex flex-col items-center">
              <h3 className="text-white font-bold text-lg mb-8">
                {step === 'selecting' ? 'Chọn 1 thẻ bài bí ẩn' : 'Phần thưởng của bạn!'}
              </h3>
              
              <div className="flex flex-row justify-center gap-4 sm:gap-6 w-full max-w-xl perspective-1000">
                {[1, 2, 3].map((id) => {
                  const isSelected = selectedCardId === id;
                  const isRevealed = step === 'revealed';
                  const isOtherCard = isRevealed && !isSelected;
                  
                  return (
                    <div 
                      key={id}
                      onClick={() => !isRevealed && handleSelectCard(id)}
                      className={`relative w-28 sm:w-36 aspect-[2/3] preserve-3d transition-all duration-700 ${
                        !isRevealed ? 'cursor-pointer hover:-translate-y-4 hover:shadow-2xl hover:shadow-indigo-500/30' : ''
                      } ${isSelected ? 'rotate-y-180 scale-110 z-20' : ''} ${
                        isOtherCard ? 'opacity-30 scale-95 grayscale' : ''
                      }`}
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      {/* Lưng bài (Mặt úp) */}
                      <div 
                        className="absolute inset-0 rounded-xl border-2 border-indigo-500/50 bg-gradient-to-br from-[#1e1e2e] to-[#111118] flex items-center justify-center shadow-xl backface-hidden"
                        style={{ backfaceVisibility: 'hidden' }}
                      >
                        <div className="w-[85%] h-[85%] rounded-lg border border-indigo-500/20 bg-indigo-900/20 flex items-center justify-center">
                           <Sparkles className="w-8 h-8 text-indigo-500/50" />
                        </div>
                      </div>

                      {/* Mặt trước (Khi đã lật) */}
                      <div 
                        className="absolute inset-0 rounded-xl border-2 flex flex-col items-center justify-center shadow-2xl backface-hidden p-3 text-center rotate-y-180"
                        style={{ 
                          backfaceVisibility: 'hidden', 
                          transform: 'rotateY(180deg)',
                          backgroundColor: wonReward?.color || '#16161e',
                          borderColor: wonReward?.color ? `${wonReward.color}80` : '#4b5563'
                        }}
                      >
                        {isSelected && wonReward && (
                          <div className="flex flex-col items-center w-full h-full justify-between py-2">
                            <div className="w-full flex justify-end">
                              <span className="text-[10px] font-black text-white/60 bg-black/20 px-1.5 py-0.5 rounded uppercase">
                                {wonReward.rarity}
                              </span>
                            </div>
                            
                            <div className="p-3 bg-black/20 rounded-full my-1">
                              {wonReward.type === 'break' && <Coffee className="w-8 h-8 text-white" />}
                              {wonReward.type === 'reading' && <BookOpen className="w-8 h-8 text-white" />}
                              {wonReward.type === 'luck' && <Smile className="w-8 h-8 text-white" />}
                              {wonReward.type === 'bonus_xp' && <Award className="w-8 h-8 text-white" />}
                              {(wonReward.type === 'GiftTicket' || (wonReward.type as string) === 'gift_ticket') && <Gift className="w-8 h-8 text-white" />}
                              {wonReward.type === 'custom' && <Music className="w-8 h-8 text-white" />}
                            </div>
                            
                            <span className="font-bold text-white text-sm leading-tight drop-shadow-md">
                              {wonReward.label}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {step === 'revealed' && wonReward && (
                <div className="mt-10 flex flex-col items-center animate-in slide-in-from-bottom-4 fade-in duration-500">
                  <p className="text-slate-300 text-sm mb-5 max-w-md text-center bg-white/5 p-4 rounded-xl border border-white/10">
                    {wonReward.description}
                  </p>
                  
                  <button
                    onClick={handleClaimReward}
                    className="py-3 px-10 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg shadow-emerald-900/40 transition-all flex items-center justify-center gap-2 transform active:scale-95"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="text-base">Nhận phần thưởng</span>
                  </button>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
