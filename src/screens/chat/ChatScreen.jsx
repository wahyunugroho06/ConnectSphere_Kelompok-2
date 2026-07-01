import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, Alert,
  ActivityIndicator, Dimensions, Animated, Easing, Modal, Pressable,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Avatar from '../../components/common/Avatar';
import { COLORS, SIZES } from '../../constants/theme';
import {
  subscribeToMessages, sendMessage, markMessagesAsRead,
  setTypingStatus, subscribeToTyping, addReaction, uploadChatImage,
  ensureChatExists,
} from '../../utils/chatService';
import { formatMessageTime } from '../../utils/helpers';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const { width } = Dimensions.get('window');
const EMOJIS = ['❤️', '😂', '😮', '😢', '😠', '👍'];

/* ---------------------------------------------------------
   Small helper component: animated "typing..." dots
--------------------------------------------------------- */
const TypingDots = ({ color }) => {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const animations = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(dot, {
            toValue: 1,
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 350,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      )
    );
    animations.forEach((a) => a.start());
    return () => animations.forEach((a) => a.stop());
  }, []);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      {dots.map((dot, i) => (
        <Animated.View
          key={i}
          style={{
            width: 4,
            height: 4,
            borderRadius: 2,
            backgroundColor: color,
            opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
            transform: [
              {
                translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }),
              },
            ],
          }}
        />
      ))}
    </View>
  );
};

/* ---------------------------------------------------------
   Small helper component: animated message bubble wrapper
   Fades + slides + scales in when it mounts (new message)
--------------------------------------------------------- */
const AnimatedBubble = ({ children, isNew }) => {
  const anim = useRef(new Animated.Value(isNew ? 0 : 1)).current;

  useEffect(() => {
    if (isNew) {
      Animated.spring(anim, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }).start();
    }
  }, []);

  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [
          { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
          { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
};

const ChatScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { partnerId, partnerName, partnerPhoto } = params;

  const { user, userProfile } = useAuthStore();
  const { isDarkMode } = useThemeStore();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [reactionMsg, setReactionMsg] = useState(null); // message id for emoji picker
  const [uploadingImage, setUploadingImage] = useState(false);
  const [previewImage, setPreviewImage] = useState(null); // full-screen image preview
  const [seenMessageIds, setSeenMessageIds] = useState(new Set());

  const flatListRef = useRef(null);
  const typingTimer = useRef(null);
  const unsubMessages = useRef(null);
  const unsubTyping = useRef(null);
  const lastTapRef = useRef({});

  // Animation for the emoji picker popup
  const emojiScale = useRef(new Animated.Value(0)).current;
  // Animation for the send button "pop"
  const sendScale = useRef(new Animated.Value(1)).current;

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  const surface = isDarkMode ? COLORS.darkSurface : COLORS.surface;
  const borderColor = isDarkMode ? COLORS.darkBorder : COLORS.border;
  const inputBg = isDarkMode ? COLORS.darkInputBg : COLORS.inputBg;

  const gradientColors = isDarkMode
    ? [COLORS.darkSurface, COLORS.darkBackground]
    : [COLORS.primary + '15', surface];

  useEffect(() => {
    if (!user?.uid || !partnerId) return;

    let cancelled = false;

    const init = async () => {
      try {
        // WAJIB: pastikan dokumen chats/{chatId} sudah ada dulu,
        // supaya security rule messages (yang pakai get() ke parent)
        // tidak menolak read saat chat baru belum punya pesan sama sekali.
        await ensureChatExists(user.uid, partnerId);
      } catch (e) {
        console.error('ensureChatExists error:', e);
      }

      if (cancelled) return;

      // Subscribe real-time ke pesan
      unsubMessages.current = subscribeToMessages(user.uid, partnerId, (msgs) => {
        setMessages((prev) => {
          // tandai id lama supaya animasi "masuk" cuma jalan untuk pesan baru
          const prevIds = new Set(prev.map((m) => m.id));
          setSeenMessageIds(prevIds);
          return msgs;
        });
        setLoading(false);
        // Scroll ke bawah saat ada pesan baru
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      });

      // Subscribe ke typing indicator
      unsubTyping.current = subscribeToTyping(user.uid, partnerId, (typing) => {
        setIsPartnerTyping(typing);
      });

      // Mark as read
      markMessagesAsRead(user.uid, partnerId, user.uid).catch(() => {});
    };

    init();

    return () => {
      cancelled = true;
      unsubMessages.current?.();
      unsubTyping.current?.();
      // Set typing false saat keluar
      setTypingStatus(user.uid, partnerId, false).catch(() => {});
    };
  }, [user?.uid, partnerId]);

  // Handle typing indicator
  const handleTextChange = (value) => {
    setText(value);
    // Kirim typing status
    setTypingStatus(user.uid, partnerId, true).catch(() => {});
    // Clear timer sebelumnya
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      setTypingStatus(user.uid, partnerId, false).catch(() => {});
    }, 2000);
  };

  const popSendButton = () => {
    sendScale.setValue(0.8);
    Animated.spring(sendScale, {
      toValue: 1,
      friction: 4,
      tension: 100,
      useNativeDriver: true,
    }).start();
  };

  const handleSend = async () => {
    if (!text.trim() || sending) return;
    const msgText = text.trim();
    setText('');
    clearTimeout(typingTimer.current);
    setTypingStatus(user.uid, partnerId, false).catch(() => {});
    popSendButton();

    setSending(true);
    try {
      await sendMessage(user.uid, partnerId, msgText, 'text');
    } catch (e) {
      Alert.alert('Gagal', 'Pesan tidak terkirim. Coba lagi.');
      setText(msgText);
    } finally {
      setSending(false);
    }
  };

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled) {
      setUploadingImage(true);
      try {
        const url = await uploadChatImage(result.assets[0].uri, user.uid);
        await sendMessage(user.uid, partnerId, '[Gambar]', 'image', url);
      } catch (e) {
        Alert.alert('Gagal', 'Gagal mengirim gambar.');
      } finally {
        setUploadingImage(false);
      }
    }
  };

  const handleReaction = async (msgId, emoji) => {
    closeEmojiPicker();
    try {
      await addReaction(user.uid, partnerId, msgId, emoji);
    } catch (e) {}
  };

  const openEmojiPicker = (msgId) => {
    setReactionMsg(msgId);
    emojiScale.setValue(0);
    Animated.spring(emojiScale, {
      toValue: 1,
      friction: 6,
      tension: 80,
      useNativeDriver: true,
    }).start();
  };

  const closeEmojiPicker = () => {
    Animated.timing(emojiScale, {
      toValue: 0,
      duration: 120,
      useNativeDriver: true,
    }).start(() => setReactionMsg(null));
  };

  // Double-tap bubble => quick "❤️" reaction
  const handleBubbleTap = (msgId) => {
    const now = Date.now();
    const lastTap = lastTapRef.current[msgId] || 0;
    if (now - lastTap < 280) {
      handleReaction(msgId, '❤️');
      lastTapRef.current[msgId] = 0;
    } else {
      lastTapRef.current[msgId] = now;
    }
  };

  const renderMessage = useCallback(({ item, index }) => {
    const isMe = item.fromUid === user.uid;
    const isRead = item.readBy?.includes(partnerId);
    const showTime =
      index === messages.length - 1 ||
      messages[index + 1]?.fromUid !== item.fromUid;

    const reactions = item.reactions || {};
    const reactionList = Object.entries(reactions);
    const isNew = !seenMessageIds.has(item.id) && index === messages.length - 1;

    return (
      <AnimatedBubble isNew={isNew}>
        <View style={[styles.msgWrapper, isMe ? styles.msgWrapperRight : styles.msgWrapperLeft]}>
          {/* Avatar untuk partner */}
          {!isMe && (
            <Avatar uri={partnerPhoto} username={partnerName} size={28} style={styles.msgAvatar} />
          )}

          <View style={[styles.msgColumn, isMe && { alignItems: 'flex-end' }]}>
            {/* Bubble */}
            <TouchableOpacity
              onLongPress={() => openEmojiPicker(item.id)}
              onPress={() => {
                if (item.type === 'image' && item.mediaUrl) {
                  setPreviewImage(item.mediaUrl);
                } else {
                  handleBubbleTap(item.id);
                }
              }}
              activeOpacity={0.85}
              style={[
                styles.bubble,
                isMe
                  ? [styles.myBubble, { backgroundColor: COLORS.myBubble }]
                  : [
                      styles.otherBubble,
                      {
                        backgroundColor: isDarkMode
                          ? COLORS.otherBubbleDark
                          : COLORS.otherBubble,
                      },
                    ],
              ]}
            >
              {/* Image message */}
              {item.type === 'image' && item.mediaUrl ? (
                <Image
                  source={{ uri: item.mediaUrl }}
                  style={styles.msgImage}
                  contentFit="cover"
                  transition={200}
                />
              ) : (
                <Text
                  style={[
                    styles.msgText,
                    { color: isMe ? COLORS.myBubbleText : isDarkMode ? COLORS.otherBubbleTextDark : COLORS.otherBubbleText },
                  ]}
                >
                  {item.text}
                </Text>
              )}
            </TouchableOpacity>

            {/* Reactions */}
            {reactionList.length > 0 && (
              <View style={[styles.reactionsRow, { backgroundColor: surface, borderColor }]}>
                {reactionList.map(([uid, emoji]) => (
                  <Text key={uid} style={styles.reactionEmoji}>{emoji}</Text>
                ))}
              </View>
            )}

            {/* Time + read receipt */}
            {showTime && (
              <View style={[styles.metaRow, isMe && { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                <Text style={[styles.msgTime, { color: subTextColor }]}>
                  {formatMessageTime(item.createdAt)}
                </Text>
                {isMe && (
                  <Ionicons
                    name={isRead ? 'checkmark-done' : 'checkmark'}
                    size={14}
                    color={isRead ? COLORS.primary : subTextColor}
                  />
                )}
              </View>
            )}
          </View>
        </View>
      </AnimatedBubble>
    );
  }, [messages, user?.uid, partnerId, isDarkMode, seenMessageIds]);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <View style={[styles.container, { backgroundColor: bg }]}>
        {/* Header */}
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.header, { borderBottomColor: borderColor }]}
        >
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerUser}
            onPress={() => router.push(`/profile/${partnerId}`)}
            activeOpacity={0.7}
          >
            <Avatar uri={partnerPhoto} username={partnerName} size={38} showOnline />
            <View style={{ marginLeft: 10 }}>
              <Text style={[styles.headerName, { color: textColor }]}>{partnerName}</Text>
              {isPartnerTyping ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Text style={[styles.typingText, { color: COLORS.primary }]}>mengetik</Text>
                  <TypingDots color={COLORS.primary} />
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={styles.onlineDot} />
                  <Text style={[styles.onlineText, { color: subTextColor }]}>Online</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIconBtn}>
            <Ionicons name="information-circle-outline" size={26} color={textColor} />
          </TouchableOpacity>
        </LinearGradient>

        {/* Messages */}
        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator color={COLORS.primary} size="large" />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <View style={[styles.emptyIconWrap, { backgroundColor: COLORS.primary + '15' }]}>
                  <Ionicons name="chatbubble-ellipses-outline" size={40} color={COLORS.primary} />
                </View>
                <Text style={[styles.emptyChatTitle, { color: textColor }]}>Belum ada pesan</Text>
                <Text style={[styles.emptyChatText, { color: subTextColor }]}>
                  Mulai percakapan dengan {partnerName} sekarang 👋
                </Text>
              </View>
            }
          />
        )}

        {/* Emoji picker overlay */}
        {reactionMsg && (
          <TouchableOpacity
            style={styles.emojiOverlay}
            onPress={closeEmojiPicker}
            activeOpacity={1}
          >
            <Animated.View
              style={[
                styles.emojiPicker,
                {
                  backgroundColor: surface,
                  transform: [{ scale: emojiScale }],
                  opacity: emojiScale,
                },
              ]}
            >
              {EMOJIS.map((emoji) => (
                <EmojiButton
                  key={emoji}
                  emoji={emoji}
                  onPress={() => handleReaction(reactionMsg, emoji)}
                />
              ))}
            </Animated.View>
          </TouchableOpacity>
        )}

        {/* Full-screen image preview */}
        <Modal visible={!!previewImage} transparent animationType="fade">
          <Pressable style={styles.previewOverlay} onPress={() => setPreviewImage(null)}>
            <TouchableOpacity
              style={styles.previewCloseBtn}
              onPress={() => setPreviewImage(null)}
            >
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
            {previewImage && (
              <Image
                source={{ uri: previewImage }}
                style={styles.previewImage}
                contentFit="contain"
                transition={150}
              />
            )}
          </Pressable>
        </Modal>

        {/* Input area */}
        <View style={[styles.inputArea, { backgroundColor: surface, borderTopColor: borderColor }]}>
          <TouchableOpacity onPress={handlePickImage} disabled={uploadingImage} style={styles.attachBtn}>
            {uploadingImage ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <View style={[styles.attachIconWrap, { backgroundColor: COLORS.primary + '15' }]}>
                <Ionicons name="image-outline" size={20} color={COLORS.primary} />
              </View>
            )}
          </TouchableOpacity>
          <View style={[styles.inputWrap, { backgroundColor: inputBg }]}>
            <TextInput
              value={text}
              onChangeText={handleTextChange}
              placeholder="Tulis pesan..."
              placeholderTextColor={subTextColor}
              style={[styles.input, { color: textColor }]}
              multiline
              maxLength={1000}
            />
          </View>
          <Animated.View style={{ transform: [{ scale: sendScale }] }}>
            <TouchableOpacity
              onPress={handleSend}
              disabled={!text.trim() || sending}
              style={[styles.sendBtn, { backgroundColor: text.trim() ? COLORS.primary : inputBg }]}
              activeOpacity={0.8}
            >
              {sending ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <Ionicons
                  name="send"
                  size={18}
                  color={text.trim() ? COLORS.white : subTextColor}
                />
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

/* ---------------------------------------------------------
   Emoji button with its own little press-bounce animation
--------------------------------------------------------- */
const EmojiButton = ({ emoji, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, { toValue: 1.35, friction: 4, useNativeDriver: true }).start();
  };
  const onPressOut = () => {
    Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.emojiBtn}
      activeOpacity={0.7}
    >
      <Animated.Text style={[styles.emoji, { transform: [{ scale }] }]}>{emoji}</Animated.Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SIZES.padding, paddingTop: 50, paddingBottom: 14, borderBottomWidth: 1,
    gap: 8,
  },
  backBtn: { padding: 4 },
  headerUser: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  headerName: { fontSize: SIZES.base, fontWeight: '700' },
  typingText: { fontSize: SIZES.sm, fontStyle: 'italic' },
  onlineText: { fontSize: SIZES.sm },
  onlineDot: {
    width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#2ecc71',
  },
  headerIconBtn: { padding: 4 },
  messageList: { padding: SIZES.padding, paddingBottom: 8 },
  msgWrapper: { flexDirection: 'row', marginBottom: 4, alignItems: 'flex-end' },
  msgWrapperRight: { justifyContent: 'flex-end' },
  msgWrapperLeft: { justifyContent: 'flex-start' },
  msgAvatar: { marginRight: 6, marginBottom: 4 },
  msgColumn: { maxWidth: width * 0.72 },
  bubble: {
    borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 3, elevation: 1,
  },
  myBubble: { borderBottomRightRadius: 4 },
  otherBubble: { borderBottomLeftRadius: 4 },
  msgText: { fontSize: SIZES.base, lineHeight: 20 },
  msgImage: { width: 200, height: 200, borderRadius: 12 },
  metaRow: { flexDirection: 'row', marginBottom: 2 },
  msgTime: { fontSize: 10 },
  reactionsRow: {
    flexDirection: 'row', gap: 2, marginBottom: 4,
    borderRadius: 12, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  reactionEmoji: { fontSize: 14 },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyIconWrap: {
    width: 84, height: 84, borderRadius: 42,
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  emptyChatTitle: { fontSize: SIZES.base + 2, fontWeight: '700', marginBottom: 4 },
  emptyChatText: { fontSize: SIZES.base, textAlign: 'center', paddingHorizontal: 40 },
  // Emoji picker
  emojiOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  emojiPicker: {
    flexDirection: 'row', borderRadius: SIZES.radiusXL,
    padding: 12, gap: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 12, elevation: 8,
  },
  emojiBtn: { padding: 4 },
  emoji: { fontSize: 28 },
  // Image preview modal
  previewOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center', alignItems: 'center',
  },
  previewCloseBtn: {
    position: 'absolute', top: 50, right: 20, zIndex: 10,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  previewImage: { width: '100%', height: '80%' },
  // Input
  inputArea: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: SIZES.padding, paddingVertical: 10, borderTopWidth: 1, gap: 8,
  },
  attachBtn: { paddingBottom: 6 },
  attachIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  inputWrap: { flex: 1, borderRadius: SIZES.radiusXL, paddingHorizontal: 14, paddingVertical: 8 },
  input: { fontSize: SIZES.base, maxHeight: 100 },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 4, elevation: 3,
  },
});

export default ChatScreen;
