import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/common/Avatar';
import { COLORS, SIZES } from '../../constants/theme';
import { getUserProfile } from '../../utils/authService';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const NewChatScreen = () => {
  const router = useRouter();
  const { user, userProfile } = useAuthStore();
  const { isDarkMode } = useThemeStore();

  const [search, setSearch] = useState('');
  const [contacts, setContacts] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  const surface = isDarkMode ? COLORS.darkSurface : COLORS.surface;
  const borderColor = isDarkMode ? COLORS.darkBorder : COLORS.border;
  const inputBg = isDarkMode ? COLORS.darkInputBg : COLORS.inputBg;

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    const following = userProfile?.following || [];
    if (following.length === 0) { setLoading(false); return; }
    try {
      const profiles = await Promise.all(following.map(uid => getUserProfile(uid)));
      const valid = profiles.filter(Boolean);
      setContacts(valid);
      setFiltered(valid);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!search.trim()) { setFiltered(contacts); return; }
    const q = search.toLowerCase();
    setFiltered(contacts.filter(c =>
      c.username?.toLowerCase().includes(q) || c.fullName?.toLowerCase().includes(q)
    ));
  }, [search, contacts]);

  const handleSelect = (contact) => {
    router.replace({
      pathname: '/chat/[chatId]',
      params: {
        chatId: `${user.uid}_${contact.uid}`,
        partnerId: contact.uid,
        partnerName: contact.username,
        partnerPhoto: contact.photoURL || '',
      },
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <View style={[styles.header, { backgroundColor: surface, borderBottomColor: borderColor }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>Pesan Baru</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={[styles.searchWrap, { backgroundColor: inputBg }]}>
        <Ionicons name="search-outline" size={18} color={subTextColor} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari kontak..."
          placeholderTextColor={subTextColor}
          style={[styles.searchInput, { color: textColor }]}
        />
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.uid}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.item, { backgroundColor: surface, borderBottomColor: borderColor }]}
              onPress={() => handleSelect(item)}
              activeOpacity={0.7}
            >
              <Avatar uri={item.photoURL} username={item.username} size={SIZES.avatarLG} showOnline isOnline={item.isOnline} />
              <View style={styles.info}>
                <Text style={[styles.name, { color: textColor }]}>{item.fullName}</Text>
                <Text style={[styles.username, { color: subTextColor }]}>@{item.username}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={subTextColor} />
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={50} color={subTextColor} />
              <Text style={[styles.emptyText, { color: textColor }]}>
                {contacts.length === 0 ? 'Ikuti seseorang untuk memulai chat' : 'Kontak tidak ditemukan'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SIZES.padding, paddingTop: 50, paddingBottom: 12, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: SIZES.lg, fontWeight: '700' },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    margin: SIZES.padding, borderRadius: SIZES.radiusMD, paddingHorizontal: 14, paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: SIZES.base },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  item: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SIZES.padding, paddingVertical: 12, borderBottomWidth: 0.5,
  },
  info: { flex: 1, marginLeft: 12 },
  name: { fontWeight: '600', fontSize: SIZES.base },
  username: { fontSize: SIZES.sm, marginTop: 2 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: SIZES.base, marginTop: 16, textAlign: 'center', paddingHorizontal: 32 },
});

export default NewChatScreen;
