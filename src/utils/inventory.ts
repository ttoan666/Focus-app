/**
 * ============================================================================
 * QUẢN LÝ KHO ĐỒ (INVENTORY) & VÉ QUÀ TẶNG (GIFT TICKETS) TRONG LOCALSTORAGE
 * ============================================================================
 * Lưu trữ danh sách vé quà nhận được khi quay Gacha (ví dụ: Vé nạp game 10k, Vé cà phê...).
 * Cho phép xem chi tiết, sao chép mã và đánh dấu đã sử dụng.
 */

import { InventoryGiftItem } from '../types';

export const INVENTORY_STORAGE_KEY = 'pomodoro_inventory_items';

/**
 * Danh sách vé quà mẫu ban đầu nếu người dùng mới mở kho đồ
 */
export const DEFAULT_INVENTORY_ITEMS: InventoryGiftItem[] = [
  {
    id: 'gift_sample_welcome',
    type: 'GiftTicket',
    nameOnUI: 'Vé nạp game 10k',
    description: 'Vé nộp 10k vào game, nộp vào game nhé!',
    code: 'NAP10K-LUCKY-2026',
    acquiredAt: Date.now() - 3600000,
    used: false,
  },
];

/**
 * Đọc toàn bộ danh sách vé quà trong kho từ LocalStorage
 */
export function loadInventory(): InventoryGiftItem[] {
  try {
    const saved = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.map((item: Partial<InventoryGiftItem>, idx: number) => ({
          id: item.id || `gift_${Date.now()}_${idx}`,
          type: item.type || 'GiftTicket',
          nameOnUI: item.nameOnUI || 'Vé Quà Tặng',
          description: item.description || '',
          code: item.code || `GIFT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          acquiredAt: Number(item.acquiredAt) || Date.now(),
          used: Boolean(item.used),
          usedAt: item.usedAt ? Number(item.usedAt) : undefined,
        }));
      }
    }
  } catch (error) {
    console.error('Lỗi khi đọc Kho đồ (Inventory) từ LocalStorage:', error);
  }
  return DEFAULT_INVENTORY_ITEMS;
}

/**
 * Lưu danh sách vé quà vào LocalStorage
 */
export function saveInventory(items: InventoryGiftItem[]): boolean {
  try {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch (error) {
    console.error('Lỗi khi lưu Kho đồ vào LocalStorage:', error);
    return false;
  }
}

/**
 * Thêm một Vé Quà Mới vào Kho đồ
 */
export function addGiftTicketToInventory(item: {
  id?: string;
  nameOnUI: string;
  description: string;
  code?: string;
}): InventoryGiftItem[] {
  const currentList = loadInventory();
  if (item.id && currentList.some(entry => entry.id === item.id)) return currentList;
  const newItem: InventoryGiftItem = {
    id: item.id || `gift_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    type: 'GiftTicket',
    nameOnUI: item.nameOnUI.trim(),
    description: item.description.trim(),
    code: item.code || `GIFT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
    acquiredAt: Date.now(),
    used: false,
  };

  const updated = [newItem, ...currentList];
  if (!saveInventory(updated)) return currentList;
  return updated;
}

/**
 * Đánh dấu sử dụng hoặc hoàn tác vé quà
 */
export function toggleUseInventoryItem(id: string): InventoryGiftItem[] {
  const currentList = loadInventory();
  const updated = currentList.map((item) => {
    if (item.id === id) {
      const isNowUsed = !item.used;
      return {
        ...item,
        used: isNowUsed,
        usedAt: isNowUsed ? Date.now() : undefined,
      };
    }
    return item;
  });
  saveInventory(updated);
  return updated;
}

/**
 * Xóa một vé quà khỏi kho
 */
export function removeInventoryItem(id: string): InventoryGiftItem[] {
  const currentList = loadInventory();
  const updated = currentList.filter((item) => item.id !== id);
  saveInventory(updated);
  return updated;
}
