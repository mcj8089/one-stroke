/* ============================================================
 * 本地存储封装（带命名空间前缀与异常兜底）
 * ============================================================ */
import { STORAGE_KEY } from '@config/game.config.js';

export const Storage = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem(STORAGE_KEY + key);
      return v == null ? fallback : JSON.parse(v);
    } catch (_) { return fallback; }
  },
  set(key, value) {
    try {
      localStorage.setItem(STORAGE_KEY + key, JSON.stringify(value));
      return true;
    } catch (_) { return false; }
  },
  del(key) {
    try { localStorage.removeItem(STORAGE_KEY + key); } catch (_) {}
  },
};
