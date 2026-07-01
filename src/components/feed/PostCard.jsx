import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withSequence,
} from 'react-native-reanimated';
import Avatar from '../common/Avatar';
import { COLORS, SIZES } from '../../constants/theme';
import { toggleLike } from '../../utils/postService';
import { formatChatTime, formatCount } from '../../utils/helpers';
import useAuthStore from '../../store/authStore';

const { width } = Dimensions.get('window');

const PostCard = ({ post, onComment, onProfile, isDark }) => {
  const { user } = useAuthStore();
  const [isLiked, setIsLiked] = useState(post.likes?.includes(user?.uid));
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [showFullCaption, setShowFullCaption] = useState(false);
  
  // Animasi heart scale
  const heartScale = useSharedValue(1);
  const heartAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));
  
  const handleLike = async () => {
    // Animasi spring
    heartScale.value = withSequence(
      withSpring(1.3, { damping: 5 }),
      withSpring(1, { damping: 5 })
    );
    
    const newLiked = !isLiked;
    setIsLiked(newLiked);
    setLikesCount(prev => newLiked ? prev + 1 : prev - 1);
    
    try {
      await toggleLike(post.id, user.uid);
    } catch {
      // Rollback jika gagal
      setIsLiked(!newLiked);
      setLikesCount(prev => newLiked ? prev - 1 : prev + 1);
    }
  };
  
  const surface = isDark ? COLORS.darkSurface : COLORS.surface;
  const textColor = isDark ? COLORS.darkText : COLORS.text;
  const subTextColor = isDark ? COLORS.darkTextSecondary : COLORS.textSecondary;
  
  return (
    <View style={[styles.card, { backgroundColor: surface }]}>
      {/* Header */}
      <TouchableOpacity style={styles.header} onPress={() => onProfile?.(post.uid)}>
        <Avatar
          uri={post.userPhotoURL}
          username={post.username}
          size={SIZES.avatarMD}
        />
        <View style={styles.headerInfo}>
          <Text style={[styles.username, { color: textColor }]}>{post.username}</Text>
          <Text style={[styles.time, { color: subTextColor }]}>
            {formatChatTime(post.createdAt)}
          </Text>
        </View>
        <Ionicons name="ellipsis-horizontal" size={20} color={subTextColor} />
      </TouchableOpacity>
      
      {/* Image */}
      {post.imageURL ? (
        <Image
          source={{ uri: post.imageURL }}
          style={styles.image}
          contentFit="cover"
          transition={300}
        />
      ) : null}
      
      {/* Actions */}
      <View style={styles.actions}>
        <View style={styles.leftActions}>
          <Animated.View style={heartAnimStyle}>
            <TouchableOpacity onPress={handleLike} style={styles.actionBtn}>
              <Ionicons
                name={isLiked ? 'heart' : 'heart-outline'}
                size={26}
                color={isLiked ? COLORS.secondary : textColor}
              />
            </TouchableOpacity>
          </Animated.View>
          <TouchableOpacity onPress={() => onComment?.(post)} style={styles.actionBtn}>
            <Ionicons name="chatbubble-outline" size={24} color={textColor} />
          </TouchableOpacity>
        </View>
        <Ionicons name="bookmark-outline" size={24} color={textColor} />
      </View>
      
      {/* Likes count */}
      {likesCount > 0 && (
        <Text style={[styles.likesCount, { color: textColor }]}>
          {formatCount(likesCount)} suka
        </Text>
      )}
      
      {/* Caption */}
      {post.caption ? (
        <View style={styles.captionContainer}>
          <Text style={[styles.caption, { color: textColor }]} numberOfLines={showFullCaption ? undefined : 2}>
            <Text style={styles.captionUsername}>{post.username} </Text>
            {post.caption}
          </Text>
          {post.caption.length > 80 && !showFullCaption && (
            <TouchableOpacity onPress={() => setShowFullCaption(true)}>
              <Text style={[styles.moreText, { color: subTextColor }]}>selengkapnya</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}
      
      {/* Comments count */}
      {post.commentsCount > 0 && (
        <TouchableOpacity onPress={() => onComment?.(post)}>
          <Text style={[styles.commentsLink, { color: subTextColor }]}>
            Lihat {post.commentsCount} komentar
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { marginBottom: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.padding,
    paddingBottom: 12,
  },
  headerInfo: { flex: 1, marginLeft: 10 },
  username: { fontWeight: '600', fontSize: SIZES.base },
  time: { fontSize: SIZES.sm, marginTop: 1 },
  image: { width, height: width, backgroundColor: COLORS.border },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.padding,
    paddingVertical: 10,
  },
  leftActions: { flexDirection: 'row', alignItems: 'center' },
  actionBtn: { marginRight: 14 },
  likesCount: { fontWeight: '600', fontSize: SIZES.base, paddingHorizontal: SIZES.padding },
  captionContainer: { paddingHorizontal: SIZES.padding, paddingBottom: 4, marginTop: 4 },
  caption: { fontSize: SIZES.base, lineHeight: 20 },
  captionUsername: { fontWeight: '600' },
  moreText: { fontSize: SIZES.sm, marginTop: 2 },
  commentsLink: { fontSize: SIZES.sm, paddingHorizontal: SIZES.padding, paddingBottom: 12, marginTop: 4 },
});

export default PostCard;
