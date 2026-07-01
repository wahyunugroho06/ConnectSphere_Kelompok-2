import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, TextInput, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/common/Avatar';
import { COLORS, SIZES } from '../../constants/theme';
import { subscribeToChatList } from '../../utils/chatService';
import { formatChatTime } from '../../utils/helpers';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const ChatListScreen = () => {
  const router = useRouter();
  const { user } = useAuthStore();
  const { isDarkMode } = useThemeStore();

  const [chats, setChats] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const unsubRef = useRef(null);

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  const surface = isDarkMode ? COLORS.darkSurface : COLORS.surface;
  const borderColor = isDarkMode ? COLORS.darkBorder : COLORS.border;
  const inputBg = isDarkMode ? COLORS.darkInputBg : COLORS.inputBg;

  useEffect(() => {
    if (!user?.uid) return;
    unsubRef.current = subscribeToChatList(
      user.uid,
      (data) => {
        setChats(data);
        setFiltered(data);
        setLoading(false);
        setRefreshing(false);
      },
      (error) => {
        console.error('Gagal memuat chat list:', error);
        setLoading(false);
        setRefreshing(false);
      }
    );
    return () => unsubRef.current?.();
  }, [user?.uid]);

  useEffect(() => {
    if (!search.trim()) {
      setFiltered(chats);
    } else {
      const q = search.toLowerCase();
      setFiltered(
        chats.filter(c =>
          c.partnerProfile?.username?.toLowerCase().includes(q) ||
          c.partnerProfile?.fullName?.toLowerCase().includes(q)
        )
      );
    }
  }, [search, chats]);

  const onRefresh = () => {
    // Listener real-time, cukup kasih feedback visual sebentar
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  };

  const totalUnread = chats.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

  const renderItem = ({ item, index }) => {
    const partner = item.partnerProfile;
    const unread = item.unreadCount || 0;
    const isLast = index === filtered.length - 1;

    return (
      <TouchableOpacity
        style={[
          styles.chatCard,
          { backgroundColor: surface, borderColor: unread > 0 ? COLORS.primary + '30' : 'transparent' },
          !isLast && { marginBottom: 8 },
        ]}
        onPress={() =>
          router.push({
            pathname: '/chat/[chatId]',
            params: {
              chatId: item.id,
              partnerId: partner?.uid,
              partnerName: partner?.username || 'User',
              partnerPhoto: partner?.photoURL || '',
            },
          })
        }
        activeOpacity={0.6}
      >
        <View style={styles.avatarWrap}>
          <Avatar
            uri={partner?.photoURL}
            username={partner?.username}
            size={SIZES.avatarLG}
            showOnline
            isOnline={partner?.isOnline}
          />
        </View>

        <View style={styles.chatInfo}>
          <View style={styles.chatTop}>
            <Text
              style={[
                styles.chatName,
                { color: textColor },
                unread > 0 && styles.chatNameBold,
              ]}
              numberOfLines={1}
            >
              {partner?.fullName || partner?.username || 'User'}
            </Text>
            <Text style={[styles.chatTime, { color: unread > 0 ? COLORS.primary : subTextColor }]}>
              {formatChatTime(item.lastMessageTime)}
            </Text>
          </View>
          <View style={styles.chatBottom}>
            <Text
              style={[
                styles.lastMsg,
                { color: unread > 0 ? textColor : subTextColor },
                unread > 0 && styles.lastMsgBold,
              ]}
              numberOfLines={1}
            >
              {item.lastMessageFrom === user.uid ? 'Kamu: ' : ''}
              {item.lastMessage || 'Mulai percakapan 👋'}
            </Text>
            {unread > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unread > 99 ? '99+' : unread}</Text>
              </View>
            )}
          </View>
        </View>

        <Ionicons
          name="chevron-forward"
          size={16}
          color={borderColor}
          style={styles.chevron}
        />
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: bg }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={[styles.loaderText, { color: subTextColor }]}>Memuat percakapan...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: bg }]}>
        <View>
          <Text style={[styles.headerTitle, { color: textColor }]}>Pesan</Text>
          <Text style={[styles.headerSub, { color: subTextColor }]}>
            {totalUnread > 0
              ? `${totalUnread} pesan belum dibaca`
              : `${chats.length} percakapan`}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/chat/new')}
          style={[styles.newChatBtn, { backgroundColor: COLORS.primary }]}
          activeOpacity={0.8}
        >
          <Ionicons name="create-outline" size={20} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View
        style={[
          styles.searchBar,
          {
            backgroundColor: inputBg,
            borderColor: searchFocused ? COLORS.primary : 'transparent',
            borderWidth: 1.5,
          },
        ]}
      >
        <Ionicons name="search-outline" size={18} color={subTextColor} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          placeholder="Cari percakapan..."
          placeholderTextColor={subTextColor}
          style={[styles.searchInput, { color: textColor }]}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={subTextColor} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          search.length > 0 ? (
            <View style={styles.empty}>
              <View style={[styles.emptyIconWrap, { backgroundColor: inputBg }]}>
                <Ionicons name="search-outline" size={32} color={subTextColor} />
              </View>
              <Text style={[styles.emptyTitle, { color: textColor }]}>Tidak ditemukan</Text>
              <Text style={[styles.emptySub, { color: subTextColor }]}>
                Coba kata kunci lain
              </Text>
            </View>
          ) : (
            <View style={styles.empty}>
              <View style={[styles.emptyIconWrap, { backgroundColor: COLORS.primary + '15' }]}>
                <Ionicons name="chatbubbles-outline" size={32} color={COLORS.primary} />
              </View>
              <Text style={[styles.emptyTitle, { color: textColor }]}>Belum ada percakapan</Text>
              <Text style={[styles.emptySub, { color: subTextColor }]}>
                Mulai chat dengan mengikuti seseorang dan sapa mereka
              </Text>
              <TouchableOpacity
                style={[styles.emptyCta, { backgroundColor: COLORS.primary }]}
                onPress={() => router.push('/chat/new')}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={18} color={COLORS.white} />
                <Text style={styles.emptyCtaText}>Mulai Chat Baru</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loaderText: { fontSize: SIZES.sm },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SIZES.padding, paddingTop: 54, paddingBottom: 16,
  },
  headerTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  headerSub: { fontSize: SIZES.sm, marginTop: 2 },
  newChatBtn: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },

  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: SIZES.padding, marginBottom: 14,
    borderRadius: SIZES.radiusXL, paddingHorizontal: 14, paddingVertical: 10, gap: 8,
  },
  searchInput: { flex: 1, fontSize: SIZES.base, padding: 0 },

  listContent: { paddingHorizontal: SIZES.padding, paddingBottom: 24, flexGrow: 1 },

  chatCard: {
    flexDirection: 'row', alignItems: 'center',
    padding: 12, borderRadius: SIZES.radiusMD, borderWidth: 1.5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  avatarWrap: { marginRight: 12 },
  chatInfo: { flex: 1 },
  chatTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chatName: { fontSize: SIZES.base, fontWeight: '600', flex: 1, marginRight: 8 },
  chatNameBold: { fontWeight: '700' },
  chatTime: { fontSize: 11, fontWeight: '500' },
  chatBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 },
  lastMsg: { fontSize: SIZES.sm, flex: 1, marginRight: 8 },
  lastMsgBold: { fontWeight: '600' },
  badge: {
    backgroundColor: COLORS.primary, borderRadius: 10,
    minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6,
  },
  badgeText: { color: COLORS.white, fontSize: 11, fontWeight: '700' },
  chevron: { marginLeft: 4 },

  empty: { alignItems: 'center', marginTop: 70, padding: 24, flex: 1 },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: 36,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  emptyTitle: { fontSize: SIZES.lg, fontWeight: '700' },
  emptySub: { fontSize: SIZES.sm, textAlign: 'center', marginTop: 6, lineHeight: 20, maxWidth: 260 },
  emptyCta: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 20, paddingHorizontal: 18, paddingVertical: 11, borderRadius: SIZES.radiusXL,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25, shadowRadius: 6, elevation: 3,
  },
  emptyCtaText: { color: COLORS.white, fontWeight: '700', fontSize: SIZES.sm },
});

export default ChatListScreen;
