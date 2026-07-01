import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, FlatList, StyleSheet, Text, RefreshControl,
  TouchableOpacity, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PostCard from '../../components/feed/PostCard';
import Avatar from '../../components/common/Avatar';
import { COLORS, SIZES } from '../../constants/theme';
import { getFeedPosts, addComment, subscribeToComments } from '../../utils/postService';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const FeedScreen = () => {
  const router = useRouter();
  const { user, userProfile } = useAuthStore();
  const { isDarkMode } = useThemeStore();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(false);

  // Comment modal
  const [commentModal, setCommentModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const unsubComments = useRef(null);

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  const surface = isDarkMode ? COLORS.darkSurface : COLORS.surface;
  const borderColor = isDarkMode ? COLORS.darkBorder : COLORS.border;

  const following = userProfile?.following || [];

  const loadPosts = useCallback(async (refresh = false) => {
    try {
      const { posts: newPosts, lastDoc: newLastDoc } = await getFeedPosts(
        [...following, user.uid],
        refresh ? null : lastDoc
      );
      if (refresh) {
        setPosts(newPosts);
      } else {
        setPosts(prev => [...prev, ...newPosts]);
      }
      setLastDoc(newLastDoc);
      setHasMore(newPosts.length === 10);
    } catch (e) {
      console.error(e);
    }
  }, [following, user?.uid, lastDoc]);

  useEffect(() => {
    loadPosts(true).finally(() => setLoading(false));
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    setLastDoc(null);
    await loadPosts(true);
    setRefreshing(false);
  };

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || posts.length === 0) return;
    setLoadingMore(true);
    try {
      await loadPosts(false);
    } finally {
      setLoadingMore(false);
    }
  };

  const openComments = (post) => {
    setSelectedPost(post);
    setCommentModal(true);
    // Subscribe real-time ke komentar
    unsubComments.current = subscribeToComments(post.id, setComments);
  };

  const closeComments = () => {
    setCommentModal(false);
    setSelectedPost(null);
    setComments([]);
    setCommentText('');
    if (unsubComments.current) {
      unsubComments.current();
      unsubComments.current = null;
    }
  };

  const handleSendComment = async () => {
    if (!commentText.trim() || !selectedPost) return;
    setSendingComment(true);
    try {
      await addComment(
        selectedPost.id,
        user.uid,
        userProfile?.username || 'user',
        commentText.trim(),
        userProfile?.photoURL || ''
      );
      setCommentText('');
      // Update local post count
      setPosts(prev =>
        prev.map(p =>
          p.id === selectedPost.id
            ? { ...p, commentsCount: (p.commentsCount || 0) + 1 }
            : p
        )
      );
    } catch (e) {
      console.error(e);
    } finally {
      setSendingComment(false);
    }
  };

  const renderPost = ({ item }) => (
    <PostCard
      post={item}
      onComment={openComments}
      onProfile={(uid) => router.push(`/profile/${uid}`)}
      isDark={isDarkMode}
    />
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="images-outline" size={60} color={subTextColor} />
      <Text style={[styles.emptyTitle, { color: textColor }]}>Belum ada postingan</Text>
      <Text style={[styles.emptySub, { color: subTextColor }]}>
        Follow teman-teman untuk melihat postingan mereka
      </Text>
      <TouchableOpacity
        style={styles.discoverBtn}
        onPress={() => router.push('/(tabs)/search')}
      >
        <Text style={styles.discoverBtnText}>Temukan Pengguna</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: bg }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: surface, borderBottomColor: borderColor }]}>
        <View style={styles.headerLeft}>
          <Ionicons name="planet" size={28} color={COLORS.primary} />
          <Text style={[styles.headerTitle, { color: textColor }]}>ConnectSphere</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/(tabs)/chat')}>
          <Ionicons name="paper-plane-outline" size={26} color={textColor} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
      />

      {/* Comment Modal */}
      <Modal visible={commentModal} animationType="slide" transparent onRequestClose={closeComments}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalDismiss} onPress={closeComments} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={[styles.modalSheet, { backgroundColor: surface }]}
          >
            {/* Modal header */}
            <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
              <View style={styles.modalHandle} />
              <Text style={[styles.modalTitle, { color: textColor }]}>Komentar</Text>
              <TouchableOpacity onPress={closeComments}>
                <Ionicons name="close" size={24} color={textColor} />
              </TouchableOpacity>
            </View>

            {/* Comments list */}
            <FlatList
              data={comments}
              keyExtractor={(item) => item.id}
              style={styles.commentList}
              ListEmptyComponent={
                <Text style={[styles.noComments, { color: subTextColor }]}>
                  Belum ada komentar. Jadilah yang pertama!
                </Text>
              }
              renderItem={({ item }) => (
                <View style={styles.commentItem}>
                  <Avatar uri={item.userPhotoURL} username={item.username} size={32} />
                  <View style={styles.commentBubble}>
                    <Text style={[styles.commentUsername, { color: textColor }]}>{item.username}</Text>
                    <Text style={[styles.commentText, { color: textColor }]}>{item.text}</Text>
                  </View>
                </View>
              )}
            />

            {/* Input komentar */}
            <View style={[styles.commentInputRow, { borderTopColor: borderColor }]}>
              <Avatar uri={userProfile?.photoURL} username={userProfile?.username} size={32} />
              <TextInput
                value={commentText}
                onChangeText={setCommentText}
                placeholder="Tulis komentar..."
                placeholderTextColor={subTextColor}
                style={[styles.commentInput, { color: textColor }]}
                multiline
                maxLength={500}
              />
              <TouchableOpacity onPress={handleSendComment} disabled={!commentText.trim() || sendingComment}>
                <Ionicons
                  name="send"
                  size={24}
                  color={commentText.trim() ? COLORS.primary : subTextColor}
                />
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SIZES.padding,
    paddingTop: 50,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: SIZES.xl, fontWeight: '800' },
  footerLoader: { paddingVertical: 16, alignItems: 'center' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, marginTop: 80 },
  emptyTitle: { fontSize: SIZES.xl, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  emptySub: { fontSize: SIZES.base, textAlign: 'center', lineHeight: 22 },
  discoverBtn: {
    marginTop: 20, backgroundColor: COLORS.primary,
    paddingHorizontal: 24, paddingVertical: 12, borderRadius: SIZES.radiusMD,
  },
  discoverBtnText: { color: COLORS.white, fontWeight: '600', fontSize: SIZES.base },
  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalDismiss: { flex: 1 },
  modalSheet: {
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    maxHeight: '80%', paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: SIZES.padding, borderBottomWidth: 1,
  },
  modalHandle: {
    position: 'absolute', top: -12, left: '50%',
    width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border,
  },
  modalTitle: { fontSize: SIZES.lg, fontWeight: '700' },
  commentList: { maxHeight: 300, paddingHorizontal: SIZES.padding },
  noComments: { textAlign: 'center', marginTop: 24, fontSize: SIZES.base },
  commentItem: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-start' },
  commentBubble: { flex: 1, marginLeft: 10 },
  commentUsername: { fontWeight: '600', fontSize: SIZES.sm },
  commentText: { fontSize: SIZES.base, marginTop: 2 },
  commentInputRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: SIZES.padding, paddingVertical: 10, borderTopWidth: 1,
  },
  commentInput: { flex: 1, fontSize: SIZES.base, maxHeight: 80 },
});

export default FeedScreen;
