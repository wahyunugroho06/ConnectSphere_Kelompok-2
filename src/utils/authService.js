import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../constants/firebase';

/**
 * Register user baru dengan email & password
 */
export const registerUser = async (email, password, username, fullName) => {
  // 1. Buat akun di Firebase Auth
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  
  // 2. Update display name
  await updateProfile(user, { displayName: username });
  
  // 3. Simpan profil ke Firestore
  const userProfile = {
    uid: user.uid,
    email: email,
    username: username,
    fullName: fullName,
    bio: '',
    photoURL: '',
    followers: [],
    following: [],
    followersCount: 0,
    followingCount: 0,
    postsCount: 0,
    isPrivate: false,
    blocked: [],
    muted: [],
    closeFriends: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    notificationSettings: {
      likes: true,
      comments: true,
      newFollower: true,
      dm: true,
    },
    fcmToken: '',
    isOnline: true,
    lastSeen: serverTimestamp(),
  };
  
  await setDoc(doc(db, 'users', user.uid), userProfile);
  
  return { user, userProfile };
};

/**
 * Login dengan email & password
 */
export const loginUser = async (email, password) => {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  
  // Ambil profil dari Firestore
  const profileDoc = await getDoc(doc(db, 'users', user.uid));
  const userProfile = profileDoc.exists() ? profileDoc.data() : null;
  
  // Update status online
  if (userProfile) {
    await updateDoc(doc(db, 'users', user.uid), {
      isOnline: true,
      lastSeen: serverTimestamp(),
    });
  }
  
  return { user, userProfile };
};

/**
 * Logout
 */
export const logoutUser = async (uid) => {
  // Update status offline sebelum logout
  if (uid) {
    try {
      await updateDoc(doc(db, 'users', uid), {
        isOnline: false,
        lastSeen: serverTimestamp(),
      });
    } catch (e) {}
  }
  await signOut(auth);
};

/**
 * Ambil profil user dari Firestore
 */
export const getUserProfile = async (uid) => {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  return docSnap.exists() ? { uid: docSnap.id, ...docSnap.data() } : null;
};

/**
 * Update profil user
 */
export const updateUserProfile = async (uid, updates) => {
  await updateDoc(doc(db, 'users', uid), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
};

/**
 * Kirim email reset password
 */
export const resetPassword = async (email) => {
  await sendPasswordResetEmail(auth, email);
};
