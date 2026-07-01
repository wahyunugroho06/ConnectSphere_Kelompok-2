import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../constants/firebase';
import { encryptMessage, decryptMessage } from './encryption';
import { generateChatId } from './helpers';

/**
 * Pastikan dokumen chat sudah ada sebelum di-subscribe ke messages.
 * WAJIB dipanggil sebelum subscribeToMessages, supaya security rule
 * (yang pakai get() ke parent doc) tidak gagal saat chat baru belum
 * punya pesan sama sekali -> penyebab error permission-denied.
 */
export const ensureChatExists = async (fromUid, toUid) => {
  const chatId = generateChatId(fromUid, toUid);
  const chatRef = doc(db, 'chats', chatId);
  const chatSnap = await getDoc(chatRef);

  if (!chatSnap.exists()) {
    await setDoc(chatRef, {
      participants: [fromUid, toUid],
      lastMessage: '',
      lastMessageTime: serverTimestamp(),
      lastMessageFrom: '',
      unreadCount: { [fromUid]: 0, [toUid]: 0 },
      typing: {},
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }

  return chatId;
};

/**
 * Kirim pesan DM
 */
export const sendMessage = async (fromUid, toUid, text, type = 'text', mediaUrl = '') => {
  const chatId = generateChatId(fromUid, toUid);

  // Enkripsi pesan teks
  const encryptedText = type === 'text' ? encryptMessage(text, chatId) : text;

  const message = {
    fromUid,
    toUid,
    text: encryptedText,
    type, // 'text' | 'image' | 'audio'
    mediaUrl,
    readBy: [fromUid],
    reactions: {},
    replyTo: null,
    createdAt: serverTimestamp(),
  };

  // Simpan pesan ke subcollection
  const msgRef = await addDoc(
    collection(db, 'chats', chatId, 'messages'),
    message
  );

  // Update chat metadata (untuk list chat)
  await setDoc(doc(db, 'chats', chatId), {
    participants: [fromUid, toUid],
    lastMessage: type === 'text' ? text.substring(0, 50) : `[${type}]`,
    lastMessageTime: serverTimestamp(),
    lastMessageFrom: fromUid,
    unreadCount: {
      [toUid]: (await getChatUnreadCount(chatId, toUid)) + 1,
      [fromUid]: 0,
    },
    updatedAt: serverTimestamp(),
  }, { merge: true });

  return { id: msgRef.id, ...message };
};

/**
 * Ambil unread count untuk user tertentu
 */
const getChatUnreadCount = async (chatId, uid) => {
  try {
    const chatSnap = await getDoc(doc(db, 'chats', chatId));
    if (chatSnap.exists()) {
      return chatSnap.data()?.unreadCount?.[uid] || 0;
    }
    return 0;
  } catch {
    return 0;
  }
};

/**
 * Subscribe real-time ke pesan dalam chat.
 * PENTING: panggil ensureChatExists(fromUid, toUid) dan await
 * hasilnya SEBELUM memanggil fungsi ini, supaya dokumen chat
 * parent sudah pasti ada saat listener ini jalan.
 */
export const subscribeToMessages = (fromUid, toUid, callback) => {
  const chatId = generateChatId(fromUid, toUid);

  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );

  return onSnapshot(
    q,
    (snap) => {
      const messages = snap.docs.map(d => {
        const data = d.data();
        // Dekripsi pesan teks
        const decryptedText = data.type === 'text'
          ? decryptMessage(data.text, chatId)
          : data.text;
        return { id: d.id, ...data, text: decryptedText };
      });
      callback(messages);
    },
    (error) => {
      console.error('subscribeToMessages error:', error);
    }
  );
};

/**
 * Subscribe ke list chat user (real-time)
 */
export const subscribeToChatList = (uid, callback, onError) => {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', uid),
    orderBy('updatedAt', 'desc')
  );

  return onSnapshot(
    q,
    async (snap) => {
      const chats = await Promise.all(
        snap.docs.map(async (d) => {
          const data = d.data();
          // Ambil profil partner
          const partnerId = data.participants.find(p => p !== uid);
          let partnerProfile = null;
          if (partnerId) {
            const pSnap = await getDoc(doc(db, 'users', partnerId));
            partnerProfile = pSnap.exists() ? { uid: pSnap.id, ...pSnap.data() } : null;
          }
          return {
            id: d.id,
            ...data,
            partnerProfile,
            unreadCount: data.unreadCount?.[uid] || 0,
          };
        })
      );
      callback(chats);
    },
    (error) => {
      console.error('subscribeToChatList error:', error);
      if (onError) onError(error);
    }
  );
};

/**
 * Mark pesan sebagai dibaca
 */
export const markMessagesAsRead = async (fromUid, toUid, uid) => {
  const chatId = generateChatId(fromUid, toUid);

  // Reset unread count
  await updateDoc(doc(db, 'chats', chatId), {
    [`unreadCount.${uid}`]: 0,
  });

  // Update readBy pada semua pesan yang belum dibaca
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    where('toUid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  const snap = await getDocs(q);
  const updates = snap.docs
    .filter(d => !d.data().readBy?.includes(uid))
    .map(d => updateDoc(d.ref, { readBy: arrayUnion(uid) }));

  await Promise.all(updates);
};

/**
 * Update typing indicator
 */
export const setTypingStatus = async (fromUid, toUid, isTyping) => {
  const chatId = generateChatId(fromUid, toUid);
  await setDoc(
    doc(db, 'chats', chatId),
    { [`typing.${fromUid}`]: isTyping },
    { merge: true }
  );
};

/**
 * Subscribe ke typing indicator
 */
export const subscribeToTyping = (fromUid, toUid, callback) => {
  const chatId = generateChatId(fromUid, toUid);
  return onSnapshot(doc(db, 'chats', chatId), (snap) => {
    if (snap.exists()) {
      const typing = snap.data()?.typing || {};
      callback(!!typing[toUid]); // toUid adalah partner kita
    }
  });
};

/**
 * Tambahkan emoji reaction ke pesan
 */
export const addReaction = async (fromUid, toUid, messageId, emoji) => {
  const chatId = generateChatId(fromUid, toUid);
  const msgRef = doc(db, 'chats', chatId, 'messages', messageId);
  const msgSnap = await getDoc(msgRef);

  if (!msgSnap.exists()) return;

  const reactions = msgSnap.data().reactions || {};

  if (reactions[fromUid] === emoji) {
    // Remove reaction jika sama
    delete reactions[fromUid];
  } else {
    reactions[fromUid] = emoji;
  }

  await updateDoc(msgRef, { reactions });
};

/**
 * Upload gambar untuk dikirim di chat
 */
export const uploadChatImage = async (uri, fromUid) => {
  const response = await fetch(uri);
  const blob = await response.blob();
  const path = `chat_images/${fromUid}/${Date.now()}.jpg`;
  const storageRef = ref(storage, path);

  await uploadBytesResumable(storageRef, blob);
  return getDownloadURL(storageRef);
};
