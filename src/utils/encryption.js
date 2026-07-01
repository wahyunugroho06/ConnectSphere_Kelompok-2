/**
 * encryption.js
 * Enkripsi XOR — tidak butuh crypto API, jalan 100% di Hermes/React Native
 */

import 'react-native-get-random-values';
import CryptoJS from 'crypto-js';
const deriveKey = (chatId, length) => {
  const secret = chatId + 'connectsphere_secret_2025';
  const keyBytes = [];
  for (let i = 0; i < length; i++) {
    const charCode = secret.charCodeAt(i % secret.length);
    const charCode2 = secret.charCodeAt((i * 7 + 13) % secret.length);
    const charCode3 = secret.charCodeAt((i * 3 + 5) % secret.length);
    keyBytes.push((charCode ^ charCode2 ^ charCode3 ^ i) & 0xff);
  }
  return keyBytes;
};

export const encryptMessage = (message, chatId) => {
  try {
    if (!message || !chatId) return message;
    const msgBytes = [];
    for (let i = 0; i < message.length; i++) {
      msgBytes.push(message.charCodeAt(i));
    }
    const keyBytes = deriveKey(chatId, msgBytes.length);
    const encryptedBytes = msgBytes.map((byte, i) => byte ^ keyBytes[i]);
    const hex = encryptedBytes
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    return 'enc:' + hex;
  } catch (error) {
    console.error('Encryption error:', error);
    return message;
  }
};

export const decryptMessage = (encryptedMessage, chatId) => {
  try {
    if (!encryptedMessage || !chatId) return encryptedMessage;
    if (!encryptedMessage.startsWith('enc:')) {
      return encryptedMessage;
    }
    const hex = encryptedMessage.slice(4);
    const encryptedBytes = [];
    for (let i = 0; i < hex.length; i += 2) {
      encryptedBytes.push(parseInt(hex.slice(i, i + 2), 16));
    }
    const keyBytes = deriveKey(chatId, encryptedBytes.length);
    const decryptedBytes = encryptedBytes.map((byte, i) => byte ^ keyBytes[i]);
    return String.fromCharCode(...decryptedBytes);
  } catch (error) {
    console.error('Decryption error:', error);
    return encryptedMessage;
  }
};