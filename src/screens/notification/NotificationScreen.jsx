import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/common/Avatar';
import { COLORS, SIZES } from '../../constants/theme';
import { subscribeToNotifications, markNotificationRead } from '../../utils/socialService';
import { getUserProfile } from '../../utils/authService';
import { formatChatTime } from '../../utils/helpers';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const NotificationScreen = () => {
  const router = useRouter();
  const { user } = useAuthStore();
  const { isDarkMode } = useThemeStore();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState({});
  const unsubRef = useRef(null);

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  const surface = isDarkMode ? COLORS.darkSurface : COLORS.surface;
  const borderColor = isDarkMode ? COLORS.darkBorder : COLORS.border;

  useEffect(() => {
    if (!user?.uid) return;
    unsubRef.current = subscribeToNotifications(
      user.uid,
      async (notifs) => {
        setNotifications(notifs);
        setLoading(false);

        // Fetch profiles for senders we haven't loaded yet
        const uids = [...new Set(notifs.map(n => n.fromUid))];
        const missing = uids.filter(uid => !profiles[uid]);
        if (missing.length > 0) {
          const fetched = await Promise.all(missing.map(uid => getUserProfile(uid)));
          const map = {};
          fetched.forEach(p => { if (p) map[p.uid] = p; });
          setProfiles(prev => ({ ...prev, ...map }));
        }
      },
      (error) => {
        console.error('Gagal memuat notifikasi:', error);
        setLoading(false);
      }
    );
    return () => unsubRef.current?.();
  }, [user?.uid]);

  const handleTap = async (notif) => {
    // Mark as read
    if (!notif.read) {
      await markNotificationRead(notif.id).catch(() => {});
    }
    // Navigate
    switch (notif.type) {
      case 'new_follower':
        router.push(`/profile/${notif.fromUid}`);
        break;
      case 'like':
      case 'comment':
        router.push(`/(tabs)/feed`);
        break;
      default:
        break;
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'like': return { name: 'heart', color: COLORS.secondary };
      case 'comment': return { name: 'chatbubble', color: COLORS.primary };
      case 'new_follower': return { name: 'person-add', color: COLORS.accent };
      default: return { name: 'notifications', color: COLORS.primary };
    }
  };

  const getMessage = (notif) => {
    const name = profiles[notif.fromUid]?.username || 'Seseorang';
    switch (notif.type) {
      case 'like': return `${name} menyukai postingan kamu`;
      case 'comment': return `${name} mengomentari postingan kamu`;
      case 'new_follower': return `${name} mulai mengikuti kamu`;
      default: return 'Ada notifikasi baru untuk kamu';
    }
  };

  const renderItem = ({ item }) => {
    const icon = getIcon(item.type);
    const profile = profiles[item.fromUid];

    return (
      <TouchableOpacity
        style={[
          styles.notifItem,
          { backgroundColor: item.read ? surface : isDarkMode ? '#1e1e35' : '#F0EEFF', borderBottomColor: borderColor },
        ]}
        onPress={() => handleTap(item)}
        activeOpacity={0.7}
      >
        <View style={styles.avatarWrap}>
          <Avatar uri={profile?.photoURL} username={profile?.username} size={46} />
          <View style={[styles.iconBadge, { backgroundColor: icon.color }]}>
            <Ionicons name={icon.name} size={12} color={COLORS.white} />
          </View>
        </View>
        <View style={styles.notifContent}>
          <Text style={[styles.notifText, { color: textColor }]}>{getMessage(item)}</Text>
          <Text style={[styles.notifTime, { color: subTextColor }]}>
            {formatChatTime(item.createdAt)}
          </Text>
        </View>
        {!item.read && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: bg }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <View style={[styles.header, { backgroundColor: surface, borderBottomColor: borderColor }]}>
        <Text style={[styles.headerTitle, { color: textColor }]}>Notifikasi</Text>
      </View>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="notifications-off-outline" size={60} color={subTextColor} />
            <Text style={[styles.emptyTitle, { color: textColor }]}>Belum ada notifikasi</Text>
            <Text style={[styles.emptySub, { color: subTextColor }]}>
              Notifikasi akan muncul di sini
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    paddingHorizontal: SIZES.padding, paddingTop: 50, paddingBottom: 12, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: SIZES.xl, fontWeight: '800' },
  notifItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SIZES.padding, paddingVertical: 14, borderBottomWidth: 0.5,
  },
  avatarWrap: { position: 'relative' },
  iconBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 20, height: 20, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: 'white',
  },
  notifContent: { flex: 1, marginLeft: 12 },
  notifText: { fontSize: SIZES.base, lineHeight: 20 },
  notifTime: { fontSize: SIZES.sm, marginTop: 4 },
  unreadDot: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: COLORS.primary, marginLeft: 8,
  },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: SIZES.xl, fontWeight: '700', marginTop: 16 },
  emptySub: { fontSize: SIZES.base, marginTop: 6, textAlign: 'center' },
});

export default NotificationScreen;
