import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TextInput, FlatList,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/common/Avatar';
import Button from '../../components/common/Button';
import { COLORS, SIZES } from '../../constants/theme';
import { searchUsers } from '../../utils/socialService';
import { followUser, unfollowUser } from '../../utils/socialService';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const SearchScreen = () => {
  const router = useRouter();
  const { user, userProfile, updateProfile } = useAuthStore();
  const { isDarkMode } = useThemeStore();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [followLoading, setFollowLoading] = useState({});

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  const surface = isDarkMode ? COLORS.darkSurface : COLORS.surface;
  const borderColor = isDarkMode ? COLORS.darkBorder : COLORS.border;
  const inputBg = isDarkMode ? COLORS.darkInputBg : COLORS.inputBg;

  const handleSearch = useCallback(async (q) => {
    if (!q.trim() || q.trim().length < 2) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const data = await searchUsers(q.trim());
      setResults(data.filter(u => u.uid !== user.uid));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  const handleQueryChange = (v) => {
    setQuery(v);
    if (v.length >= 2) {
      handleSearch(v);
    } else {
      setResults([]);
      setSearched(false);
    }
  };

  const isFollowing = (uid) => userProfile?.following?.includes(uid);

  const handleFollow = async (targetUid) => {
    setFollowLoading(prev => ({ ...prev, [targetUid]: true }));
    try {
      if (isFollowing(targetUid)) {
        await unfollowUser(user.uid, targetUid);
        updateProfile({
          following: (userProfile?.following || []).filter(id => id !== targetUid),
          followingCount: Math.max(0, (userProfile?.followingCount || 1) - 1),
        });
      } else {
        await followUser(user.uid, targetUid);
        updateProfile({
          following: [...(userProfile?.following || []), targetUid],
          followingCount: (userProfile?.followingCount || 0) + 1,
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFollowLoading(prev => ({ ...prev, [targetUid]: false }));
    }
  };

  const renderUser = ({ item }) => {
    const following = isFollowing(item.uid);
    return (
      <TouchableOpacity
        style={[styles.userItem, { backgroundColor: surface, borderBottomColor: borderColor }]}
        onPress={() => router.push(`/profile/${item.uid}`)}
        activeOpacity={0.7}
      >
        <Avatar uri={item.photoURL} username={item.username} size={SIZES.avatarLG} />
        <View style={styles.userInfo}>
          <Text style={[styles.username, { color: textColor }]}>{item.username}</Text>
          <Text style={[styles.fullName, { color: subTextColor }]}>{item.fullName}</Text>
          <Text style={[styles.followers, { color: subTextColor }]}>
            {item.followersCount || 0} followers
          </Text>
        </View>
        {item.uid !== user.uid && (
          <Button
            title={following ? 'Mengikuti' : 'Ikuti'}
            onPress={() => handleFollow(item.uid)}
            variant={following ? 'outline' : 'primary'}
            size="sm"
            fullWidth={false}
            loading={followLoading[item.uid]}
          />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: surface, borderBottomColor: borderColor }]}>
        <Text style={[styles.headerTitle, { color: textColor }]}>Temukan</Text>
      </View>

      {/* Search Input */}
      <View style={[styles.searchWrap, { backgroundColor: inputBg }]}>
        <Ionicons name="search-outline" size={20} color={subTextColor} />
        <TextInput
          value={query}
          onChangeText={handleQueryChange}
          placeholder="Cari username atau nama..."
          placeholderTextColor={subTextColor}
          style={[styles.searchInput, { color: textColor }]}
          autoCapitalize="none"
          returnKeyType="search"
          onSubmitEditing={() => handleSearch(query)}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => { setQuery(''); setResults([]); setSearched(false); }}>
            <Ionicons name="close-circle" size={18} color={subTextColor} />
          </TouchableOpacity>
        )}
      </View>

      {/* Results */}
      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.uid}
          renderItem={renderUser}
          ListEmptyComponent={
            searched ? (
              <View style={styles.empty}>
                <Ionicons name="person-outline" size={50} color={subTextColor} />
                <Text style={[styles.emptyText, { color: textColor }]}>
                  Tidak ditemukan
                </Text>
                <Text style={[styles.emptySub, { color: subTextColor }]}>
                  Coba username atau nama yang berbeda
                </Text>
              </View>
            ) : (
              <View style={styles.empty}>
                <Ionicons name="people-outline" size={50} color={subTextColor} />
                <Text style={[styles.emptyText, { color: textColor }]}>
                  Cari pengguna ConnectSphere
                </Text>
                <Text style={[styles.emptySub, { color: subTextColor }]}>
                  Ketik minimal 2 karakter untuk mencari
                </Text>
              </View>
            )
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: SIZES.padding, paddingTop: 50, paddingBottom: 12, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: SIZES.xl, fontWeight: '800' },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    margin: SIZES.padding, borderRadius: SIZES.radiusMD, paddingHorizontal: 14, paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: SIZES.base },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  userItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SIZES.padding, paddingVertical: 12, borderBottomWidth: 0.5,
  },
  userInfo: { flex: 1, marginLeft: 12 },
  username: { fontWeight: '700', fontSize: SIZES.base },
  fullName: { fontSize: SIZES.sm, marginTop: 2 },
  followers: { fontSize: SIZES.sm, marginTop: 2 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: SIZES.lg, fontWeight: '600', marginTop: 16 },
  emptySub: { fontSize: SIZES.base, marginTop: 6, textAlign: 'center', paddingHorizontal: 32 },
});

export default SearchScreen;
