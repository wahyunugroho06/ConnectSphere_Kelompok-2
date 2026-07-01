import moment from 'moment';

/**
 * Format waktu untuk chat (e.g. "just now", "2m ago", "Yesterday")
 */
export const formatChatTime = (timestamp) => {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diffMinutes = Math.floor((now - date) / 60000);
  
  if (diffMinutes < 1) return 'Baru saja';
  if (diffMinutes < 60) return `${diffMinutes}m`;
  
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}j`;
  
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Kemarin';
  if (diffDays < 7) return `${diffDays}h`;
  
  return moment(date).format('DD/MM/YY');
};

/**
 * Format waktu untuk timestamp pesan dalam chat
 */
export const formatMessageTime = (timestamp) => {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return moment(date).format('HH:mm');
};

/**
 * Format angka (e.g. 1500 -> "1.5K")
 */
export const formatCount = (count) => {
  if (!count) return '0';
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return count.toString();
};

/**
 * Generate chat room ID dari dua user ID (selalu konsisten)
 */
export const generateChatId = (uid1, uid2) => {
  return [uid1, uid2].sort().join('_');
};

/**
 * Cek apakah URL adalah gambar
 */
export const isImageUrl = (url) => {
  if (!url) return false;
  return /\.(jpg|jpeg|png|gif|webp)$/i.test(url);
};

/**
 * Truncate teks panjang
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

/**
 * Validasi email
 */
export const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

/**
 * Validasi password (min 6 karakter)
 */
export const isValidPassword = (password) => {
  return password && password.length >= 6;
};

/**
 * Validasi username (hanya huruf, angka, underscore)
 */
export const isValidUsername = (username) => {
  return /^[a-zA-Z0-9_]{3,20}$/.test(username);
};
