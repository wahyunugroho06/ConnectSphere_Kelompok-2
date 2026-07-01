import {
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  deleteDoc,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  increment,
  onSnapshot,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from '../constants/firebase';

/**
 * Follow user
 * Jika target private -> kirim follow request
 * Jika target public -> langsung follow
 */
export const followUser = async (currentUid, targetUid) => {
  const targetRef = doc(db, 'users', targetUid);
  const targetSnap = await getDoc(targetRef);
  
  if (!targetSnap.exists()) return;
  const targetData = targetSnap.data();
  
  if (targetData.isPrivate) {
    // Kirim follow request
    await addDoc(collection(db, 'followRequests'), {
      fromUid: currentUid,
      toUid: targetUid,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    return 'requested';
  } else {
    // Langsung follow
    const currentRef = doc(db, 'users', currentUid);
    await updateDoc(currentRef, {
      following: arrayUnion(targetUid),
      followingCount: increment(1),
    });
    await updateDoc(targetRef, {
      followers: arrayUnion(currentUid),
      followersCount: increment(1),
    });
    
    // Buat notifikasi untuk target user
    await addDoc(collection(db, 'notifications'), {
      type: 'new_follower',
      fromUid: currentUid,
      toUid: targetUid,
      read: false,
      createdAt: serverTimestamp(),
    });
    
    return 'following';
  }
};

/**
 * Unfollow user
 */
export const unfollowUser = async (currentUid, targetUid) => {
  const currentRef = doc(db, 'users', currentUid);
  const targetRef = doc(db, 'users', targetUid);
  
  await updateDoc(currentRef, {
    following: arrayRemove(targetUid),
    followingCount: increment(-1),
  });
  await updateDoc(targetRef, {
    followers: arrayRemove(currentUid),
    followersCount: increment(-1),
  });
};

/**
 * Terima follow request
 */
export const acceptFollowRequest = async (requestId, fromUid, toUid) => {
  // Hapus request
  await deleteDoc(doc(db, 'followRequests', requestId));
  
  // Follow langsung
  await updateDoc(doc(db, 'users', fromUid), {
    following: arrayUnion(toUid),
    followingCount: increment(1),
  });
  await updateDoc(doc(db, 'users', toUid), {
    followers: arrayUnion(fromUid),
    followersCount: increment(1),
  });
};

/**
 * Tolak follow request
 */
export const rejectFollowRequest = async (requestId) => {
  await deleteDoc(doc(db, 'followRequests', requestId));
};

/**
 * Block user
 */
export const blockUser = async (currentUid, targetUid) => {
  await updateDoc(doc(db, 'users', currentUid), {
    blocked: arrayUnion(targetUid),
  });
  // Otomatis unfollow jika ada
  await unfollowUser(currentUid, targetUid).catch(() => {});
};

/**
 * Unblock user
 */
export const unblockUser = async (currentUid, targetUid) => {
  await updateDoc(doc(db, 'users', currentUid), {
    blocked: arrayRemove(targetUid),
  });
};

/**
 * Mute user
 */
export const muteUser = async (currentUid, targetUid) => {
  await updateDoc(doc(db, 'users', currentUid), {
    muted: arrayUnion(targetUid),
  });
};

/**
 * Unmute user
 */
export const unmuteUser = async (currentUid, targetUid) => {
  await updateDoc(doc(db, 'users', currentUid), {
    muted: arrayRemove(targetUid),
  });
};

/**
 * Toggle close friend
 */
export const toggleCloseFriend = async (currentUid, targetUid) => {
  const currentSnap = await getDoc(doc(db, 'users', currentUid));
  const closeFriends = currentSnap.data()?.closeFriends || [];
  const isCloseFriend = closeFriends.includes(targetUid);
  
  await updateDoc(doc(db, 'users', currentUid), {
    closeFriends: isCloseFriend ? arrayRemove(targetUid) : arrayUnion(targetUid),
  });
  
  return !isCloseFriend;
};

/**
 * Cari user berdasarkan username
 */
export const searchUsers = async (searchTerm) => {
  const q = query(
    collection(db, 'users'),
    where('username', '>=', searchTerm.toLowerCase()),
    where('username', '<=', searchTerm.toLowerCase() + '\uf8ff'),
    limit(20)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
};

/**
 * Suggestions "People You May Know" - mutual followers
 */
export const getSuggestions = async (currentUid, following) => {
  if (following.length === 0) {
    // Ambil user acak jika belum follow siapapun
    const snap = await getDocs(query(collection(db, 'users'), limit(10)));
    return snap.docs
      .map(d => ({ uid: d.id, ...d.data() }))
      .filter(u => u.uid !== currentUid);
  }
  
  // Ambil followers dari orang yang kita follow
  const suggestions = new Map();
  for (const followedUid of following.slice(0, 5)) {
    const snap = await getDoc(doc(db, 'users', followedUid));
    if (snap.exists()) {
      const followers = snap.data().followers || [];
      for (const uid of followers) {
        if (uid !== currentUid && !following.includes(uid)) {
          if (!suggestions.has(uid)) {
            const userSnap = await getDoc(doc(db, 'users', uid));
            if (userSnap.exists()) {
              suggestions.set(uid, { uid, ...userSnap.data(), mutualCount: 1 });
            }
          } else {
            suggestions.get(uid).mutualCount++;
          }
        }
      }
    }
  }
  
  return Array.from(suggestions.values())
    .sort((a, b) => b.mutualCount - a.mutualCount)
    .slice(0, 10);
};

/**
 * Subscribe to notifications (real-time)
 */
export const subscribeToNotifications = (uid, callback, onError) => {
  const q = query(
    collection(db, 'notifications'),
    where('toUid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const notifications = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      callback(notifications);
    },
    (error) => {
      console.error('subscribeToNotifications error:', error);
      if (onError) onError(error);
    }
  );
};

/**
 * Mark notification as read
 */
export const markNotificationRead = async (notificationId) => {
  await updateDoc(doc(db, 'notifications', notificationId), { read: true });
};
