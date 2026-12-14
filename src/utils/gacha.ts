/**
 * ============================================================================
 * THUẬT TOÁN TÍNH TOÁN XÁC SUẤT GACHA (VARIABLE REWARD - THE HOOK MODEL)
 * ============================================================================
 * 
 * Mô tả cơ chế hoạt động:
 * 1. Thuật toán sử dụng phương pháp "Chọn ngẫu nhiên có trọng số" (Weighted Random Selection / Roulette Wheel Selection).
 * 2. Mỗi phần thưởng trong danh sách cấu hình sở hữu một trọng số xác suất (probability), biểu thị theo tỷ lệ phần trăm (%).
 * 3. Tổng các trọng số được tính toán động (Total Weight = sum of all probabilities).
 * 4. Hệ thống sinh một số ngẫu nhiên thực R trong khoảng từ 0 đến Total Weight.
 * 5. Duyệt qua mảng phần thưởng và tích lũy trọng số (Cumulative Weight). Khi R <= Cumulative Weight,
 *    phần thưởng tại vị trí đó chính là kết quả trúng thưởng.
 * 6. Góc quay (Target Angle) được tính toán tương ứng với góc quét của ô trúng thưởng trên vòng tròn Canvas/SVG (360 độ),
 *    kèm theo nhiều vòng quay ngẫu nhiên (5 - 8 vòng xoay) để tạo trải nghiệm hồi hộp, kích thích dopamine.
 */

import { GachaReward } from '../types';

export const GACHA_REWARDS_STORAGE_KEY = 'FOCUSFLOW_GACHA_REWARDS_CONFIG_V2';

/**
 * DANH SÁCH PHẦN THƯỞNG MẶC ĐỊNH THEO YÊU CẦU:
 * - Common (Thường - 60%): Màu xám / xanh dương (Nghỉ 5p: 35%, Uống nước & duỗi người: 25%)
 * - Rare (Hiếm - 30%): Màu tím có hiệu ứng glow sáng (Đọc sách 10p: 15%, Nghe nhạc Lofi: 15%)
 * - Epic (Cực hiếm - 10%): Màu cam / vàng rực rỡ + Pháo hoa (Kho Báu Kỷ Luật +30 Xu & +100 XP: 10%)
 */
export const DEFAULT_GACHA_REWARDS: GachaReward[] = [
  // 1. Common (Thường - ~60%)
  {
    id: 'reward_break_5m',
    label: 'Nghỉ ngơi 5 phút',
    description: 'Thư giãn mắt, uống một ngụm nước và hít thở sâu 5 phút nhé!',
    probability: 34.98, // Tỷ lệ float chính xác đến 2 chữ số thập phân
    icon: 'Coffee',
    color: '#2563EB', // Xanh Dương Royal Blue
    textColor: '#FFFFFF',
    durationMinutes: 5,
    type: 'break',
    rarity: 'common',
    quote: 'Nghỉ ngơi đúng lúc giúp não bộ hồi phục và tăng cường khả năng ghi nhớ dài hạn.'
  },
  {
    id: 'reward_stretch_water',
    label: 'Uống nước & Duỗi người',
    description: 'Uống 1 cốc nước ấm, đứng dậy vươn vai và thả lỏng toàn bộ cơ thể.',
    probability: 25.00, // 25.00%
    icon: 'Sparkles',
    color: '#0D9488', // Xanh Teal Slate
    textColor: '#FFFFFF',
    durationMinutes: 5,
    type: 'break',
    rarity: 'common',
    quote: 'Uống nước đủ và vận động nhẹ giúp tăng lưu thông máu lên não bộ thêm 15%!'
  },

  // 2. Rare (Hiếm - 30%)
  {
    id: 'reward_reading_10m',
    label: 'Đọc sách 10 phút',
    description: 'Mở cuốn sách yêu thích hoặc tài liệu chuyên ngành ra đọc 10 phút!',
    probability: 15.00, // 15.00%
    icon: 'BookOpen',
    color: '#7C3AED', // Tím Ánh Kim Purple Glow
    textColor: '#FFFFFF',
    durationMinutes: 10,
    type: 'reading',
    rarity: 'rare',
    quote: 'Đọc sách là khoản đầu tư sinh lời vô tận cho tư duy và tương lai của bạn.'
  },
  {
    id: 'reward_lofi_song',
    label: 'Nghe 1 bài nhạc yêu thích',
    description: 'Thưởng thức trọn vẹn 1 bản nhạc Lofi Chill hoặc giai điệu bạn yêu thích!',
    probability: 15.00, // 15.00%
    icon: 'Music',
    color: '#9333EA', // Tím Neon Glow
    textColor: '#FFFFFF',
    durationMinutes: 5,
    type: 'custom',
    rarity: 'rare',
    quote: 'Âm nhạc kích thích sóng não Alpha, đưa tâm trí vào trạng thái cân bằng tuyệt đối.'
  },

  // 3. Epic (Cực hiếm) - Thưởng tài nguyên & Vé quà tặng đặc biệt
  {
    id: 'reward_epic_treasure',
    label: 'Kho Báu Kỷ Luật ✨',
    description: 'Chúc mừng bạn! Nhận ngay +30 Xu Thưởng và +100 XP Thăng Cấp!',
    probability: 9.98, // 9.98%
    icon: 'Trophy',
    color: '#EA580C', // Cam / Vàng Hổ Phách Rực Rỡ
    textColor: '#FFFFFF',
    type: 'bonus_xp',
    rarity: 'epic',
    bonusCoins: 30,
    bonusXp: 100,
    quote: 'Sự kiên trì không bao giờ phản bội bạn. Bạn xứng đáng với phần thưởng lớn nhất!'
  },
  {
    id: 'reward_gift_nap10k',
    label: 'Vé nạp game 10k 🎟️',
    description: 'Vé nộp 10k vào game, nộp vào game nhé!',
    probability: 0.04, // Tỷ lệ cực hiếm dạng float 0.04%
    icon: 'Gift',
    color: '#F59E0B', // Vàng hoàng kim Gold
    textColor: '#FFFFFF',
    type: 'GiftTicket',
    rarity: 'epic',
    quote: 'May mắn tột cùng! Vé quà tặng đã được thêm vào Kho đồ của bạn!',
    giftTicket: {
      nameOnUI: 'Vé nạp game 10k',
      description: 'Vé nộp 10k vào game, nộp vào game nhé!'
    }
  }
];

/**
 * BẢNG MÀU GỢI Ý KHI NGƯỜI DÙNG THÊM PHẦN THƯỞNG MỚI
 */
export const PRESET_REWARD_COLORS = [
  '#F97316', // Cam Bento
  '#10B981', // Xanh Ngọc
  '#8B5CF6', // Tím Ánh Kim
  '#3B82F6', // Xanh Dương
  '#EC4899', // Hồng Neon
  '#EAB308', // Vàng Hổ Phách
  '#06B6D4', // Xanh Cyan
  '#64748B', // Xám Kim Loại
];

/**
 * HÀM ĐỊNH DẠNG TỶ LỆ XÁC SUẤT HIỂN THỊ CHÍNH XÁC ĐẾN 2 CHỮ SỐ THẬP PHÂN
 * Ví dụ: 0.02 -> "0.02%", 35 -> "35.00%" hoặc "35.00%"
 */
export function formatProbability(prob: number | undefined): string {
  if (prob === undefined || isNaN(Number(prob))) return '0.00%';
  const num = Number(prob);
  return `${num.toFixed(2)}%`;
}

/**
 * HÀM TẢI DANH SÁCH CẤU HÌNH PHẦN THƯỞNG TỪ LOCALSTORAGE
 * Nếu chưa có dữ liệu lưu trữ, sẽ nạp danh sách mặc định.
 */
export function loadGachaRewards(): GachaReward[] {
  try {
    const saved = localStorage.getItem(GACHA_REWARDS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter((r: any) => r.type !== 'puzzle_shard' && r.id !== 'reward_puzzle_shard')
          .map((r: any, idx: number) => {
            const probFloat = parseFloat(Number(r.probability ?? 10).toFixed(2));
            return {
              id: r.id || `reward_${idx}`,
              label: r.label || 'Phần thưởng',
              description: r.description || '',
              probability: isNaN(probFloat) ? 10.00 : Math.max(0, probFloat),
              icon: r.icon || (r.type === 'GiftTicket' ? 'Gift' : 'Sparkles'),
              color: r.color || '#3B82F6',
              textColor: r.textColor || '#FFFFFF',
              durationMinutes: r.durationMinutes,
              type: r.type || 'break',
              rarity: (r.rarity as 'common' | 'rare' | 'epic') || (probFloat <= 10 ? 'epic' : probFloat <= 30 ? 'rare' : 'common'),
              quote: r.quote,
              bonusCoins: r.bonusCoins,
              bonusXp: r.bonusXp,
              giftTicket: r.giftTicket || (r.type === 'GiftTicket' ? {
                nameOnUI: r.label || 'Vé Quà Tặng',
                description: r.description || 'Vé quà nhận được từ Vòng quay Gacha',
              } : undefined),
            };
          });
      }
    }
  } catch (error) {
    console.error('Lỗi khi đọc cấu hình Gacha từ LocalStorage:', error);
  }
  return DEFAULT_GACHA_REWARDS;
}

/**
 * HÀM LƯU DANH SÁCH CẤU HÌNH PHẦN THƯỞNG VÀO LOCALSTORAGE
 */
export function saveGachaRewards(rewards: GachaReward[]): void {
  try {
    const formatted = rewards.map((r) => ({
      ...r,
      probability: parseFloat(Number(r.probability ?? 0).toFixed(2)),
    }));
    localStorage.setItem(GACHA_REWARDS_STORAGE_KEY, JSON.stringify(formatted));
  } catch (error) {
    console.error('Lỗi khi lưu cấu hình Gacha vào LocalStorage:', error);
  }
}

/**
 * HÀM TỰ ĐỘNG CHUẨN HÓA TỔNG TỶ LỆ PHẦN TRĂM VỀ ĐÚNG 100.00%
 * Giúp người dùng khi tùy chỉnh tỉ lệ không lo bị sai lệch tổng 100%.
 */
export function normalizeProbabilities(rewards: GachaReward[]): GachaReward[] {
  if (rewards.length === 0) return [];
  const currentTotal = rewards.reduce((sum, r) => sum + Math.max(0, parseFloat(Number(r.probability || 0).toFixed(2))), 0);
  if (currentTotal <= 0) {
    const equalProb = parseFloat((100 / rewards.length).toFixed(2));
    return rewards.map((r, idx) => ({
      ...r,
      probability: idx === 0 ? parseFloat((100 - equalProb * (rewards.length - 1)).toFixed(2)) : equalProb,
    }));
  }

  let accumulated = 0;
  return rewards.map((r, idx) => {
    if (idx === rewards.length - 1) {
      // Ô cuối cùng nhận phần bù còn lại để bảo đảm tổng luôn đúng 100.00%
      const remaining = parseFloat((100 - accumulated).toFixed(2));
      return {
        ...r,
        probability: Math.max(0, remaining),
      };
    }
    const normalized = parseFloat((((Math.max(0, Number(r.probability || 0))) / currentTotal) * 100).toFixed(2));
    accumulated = parseFloat((accumulated + normalized).toFixed(2));
    return {
      ...r,
      probability: normalized,
    };
  });
}

/**
 * HÀM RÚT GỌN CHUỖI NHÃN PHẦN THƯỞNG (TRUNCATE)
 * Nếu tên dài hơn maxLength (mặc định 15 ký tự), cắt ngắn và thêm '...'
 * Đảm bảo hiển thị gọn gàng, không bị tràn hay khuyết chữ trong múi quạt SVG/Canvas
 */
export function truncateRewardLabel(label: string, maxLength: number = 15): string {
  if (!label) return '';
  const trimmed = label.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength)}...`;
}

/**
 * ============================================================================
 * HÀM TÍNH TOÁN KẾT QUẢ QUAY GACHA THEO TRỌNG SỐ ĐỘNG (WEIGHTED RANDOM ALGORITHM)
 * ============================================================================
 * Xử lý xác suất số thực float (hỗ trợ đến 0.00% ví dụ: 0.02%).
 */
export function calculateGachaReward(rewards: GachaReward[] = DEFAULT_GACHA_REWARDS): {
  reward: GachaReward;
  index: number;
  targetAngle: number;
} {
  // 1. Kiểm tra an toàn
  const activeRewards = rewards.length > 0 ? rewards : DEFAULT_GACHA_REWARDS;

  // 2. Tính tổng trọng số xác suất float của tất cả phần thưởng
  const totalWeight = activeRewards.reduce(
    (sum, item) => sum + Math.max(0, parseFloat(Number(item.probability || 0).toFixed(2))),
    0
  );

  if (!Number.isFinite(totalWeight) || totalWeight <= 0) {
    return calculateGachaReward(DEFAULT_GACHA_REWARDS);
  }
  const safeTotalWeight = totalWeight;

  // 3. Sinh một giá trị ngẫu nhiên từ 0 đến tổng trọng số
  const randomValue = Math.random() * safeTotalWeight;

  // 4. Tìm phần thưởng tương ứng theo cơ chế tích lũy (Cumulative Weight Interval)
  let cumulativeWeight = 0;
  let selectedIndex = 0;

  for (let i = 0; i < activeRewards.length; i++) {
    const itemProb = Math.max(0, parseFloat(Number(activeRewards[i].probability || 0).toFixed(2)));
    cumulativeWeight = parseFloat((cumulativeWeight + itemProb).toFixed(4));
    if (randomValue <= cumulativeWeight && itemProb > 0) {
      selectedIndex = i;
      break;
    }
  }

  const selectedReward = activeRewards[selectedIndex] || activeRewards[0];

  // 5. TÍNH TOÁN GÓC QUAY CHO VÒNG TRÒN (CANVAS / SVG WHEEL ROTATION)
  // Mỗi ô chiếm một cung góc bằng: 360 độ / tổng số phần thưởng
  const segmentAngle = 360 / activeRewards.length;

  // Tọa độ góc tâm của ô phần thưởng được chọn
  const centerOfSegment = segmentAngle * selectedIndex + segmentAngle / 2;

  // Tạo hiệu ứng quay nhiều vòng (5 đến 8 vòng xoay = 1800 đến 2880 độ)
  const fullRotations = 360 * (5 + Math.floor(Math.random() * 3));

  // Kim chỉ (Indicator) nằm ở hướng 12 giờ (đỉnh trên của vòng quay = 270 độ tính từ 3 giờ).
  const jitter = (Math.random() * (segmentAngle * 0.4)) - (segmentAngle * 0.2);
  const targetAngle = fullRotations + ((270 - centerOfSegment + 360) % 360) + jitter;

  return {
    reward: selectedReward,
    index: selectedIndex,
    targetAngle,
  };
}
