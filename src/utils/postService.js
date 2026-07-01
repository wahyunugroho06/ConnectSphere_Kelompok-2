import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  arrayUnion,
  arrayRemove,
  increment,
  serverTimestamp,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '../constants/firebase';
import { uploadImageToCloudinary } from './cloudinaryService';

/**
 * Upload gambar post ke Cloudinary (menggantikan Firebase Storage)
 */
export const uploadImage = async (uri, folder = 'posts', onProgress) => {
  return uploadImageToCloudinary(uri, folder, onProgress);
};

/**
 * Buat post baru
 */
export const createPost = async (uid, caption, imageUri, username, photoURL, onProgress) => {
  let imageURL = '';
  
  if (imageUri) {
    imageURL = await uploadImage(imageUri, 'posts', onProgress);
  }
  
  const post = {
    uid,
    username,
    userPhotoURL: photoURL || '',
    caption,
    imageURL,
    likes: [],
    likesCount: 0,
    commentsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  
  const docRef = await addDoc(collection(db, 'posts'), post);
  
  // Update postsCount user
  await updateDoc(doc(db, 'users', uid), {
    postsCount: increment(1),
  });
  
  return { id: docRef.id, ...post };
};

/**
 * Ambil feed posts (dari orang yang di-follow + diri sendiri)
 */
export const getFeedPosts = async (following, lastDoc = null, pageSize = 10) => {
  const feedUids = [...following].slice(0, 10); // Firestore max 10 in array
  if (feedUids.length === 0) {
    // Kalau belum follow siapapun, tampilkan semua post
    let q = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc'),
      limit(pageSize)
    );
    if (lastDoc) q = query(q, startAfter(lastDoc));
    const snap = await getDocs(q);
    return {
      posts: snap.docs.map(d => ({ id: d.id, ...d.data() })),
      lastDoc: snap.docs[snap.docs.length - 1] || null,
    };
  }
  
  let q = query(
    collection(db, 'posts'),
    where('uid', 'in', feedUids),
    orderBy('createdAt', 'desc'),
    limit(pageSize)
  );
  if (lastDoc) q = query(q, startAfter(lastDoc));
  
  const snap = await getDocs(q);
  return {
    posts: snap.docs.map(d => ({ id: d.id, ...d.data() })),
    lastDoc: snap.docs[snap.docs.length - 1] || null,
  };
};

/**
 * Ambil posts milik satu user
 */
export const getUserPosts = async (uid) => {
  const q = query(
    collection(db, 'posts'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

/**
 * Like / Unlike post
 */
export const toggleLike = async (postId, uid) => {
  const postRef = doc(db, 'posts', postId);
  const postSnap = await getDoc(postRef);
  
  if (!postSnap.exists()) return;
  
  const likes = postSnap.data().likes || [];
  const isLiked = likes.includes(uid);
  
  await updateDoc(postRef, {
    likes: isLiked ? arrayRemove(uid) : arrayUnion(uid),
    likesCount: increment(isLiked ? -1 : 1),
  });
  
  return !isLiked;
};

/**
 * Tambah komentar
 */
export const addComment = async (postId, uid, username, text, userPhotoURL) => {
  const comment = {
    uid,
    username,
    userPhotoURL: userPhotoURL || '',
    text,
    createdAt: serverTimestamp(),
    likes: [],
  };
  
  await addDoc(collection(db, 'posts', postId, 'comments'), comment);
  await updateDoc(doc(db, 'posts', postId), {
    commentsCount: increment(1),
  });
  
  return comment;
};

/**
 * Ambil komentar sebuah post (real-time)
 */
export const subscribeToComments = (postId, callback) => {
  const q = query(
    collection(db, 'posts', postId, 'comments'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(q, (snap) => {
    const comments = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(comments);
  });
};

/**
 * Hapus post
 */
export const deletePost = async (postId, uid) => {
  await deleteDoc(doc(db, 'posts', postId));
  await updateDoc(doc(db, 'users', uid), {
    postsCount: increment(-1),
  });
};
