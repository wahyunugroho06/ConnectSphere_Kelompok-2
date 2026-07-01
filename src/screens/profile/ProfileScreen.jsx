import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Alert, ScrollView, Dimensions, Switch,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/common/Avatar';
import Button from '../../components/common/Button';
import { COLORS, SIZES } from '../../constants/theme';
import { getUserProfile, updateUserProfile, logoutUser } from '../../utils/authService';
import { getUserPosts, uploadImage } from '../../utils/postService';
import { followUser, unfollowUser, blockUser, toggleCloseFriend } from '../../utils/socialService';
import { formatCount } from '../../utils/helpers';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const { width } = Dimensions.get('window');
const IMG_SIZE = width / 3;

const ProfileScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user, userProfile, setUser, setUserProfile, updateProfile, logout } = useAuthStore();
  const { isDarkMode, toggleTheme } = useThemeStore();

  // Jika ada uid di params, tampilkan profil orang lain
  const targetUid = params?.uid || user?.uid;
  const isOwnProfile = targetUid === user?.uid;

  const [profile, setProfile] = useState(isOwnProfile ? userProfile : null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [activeTab, setActiveTab] = useState('posts'); // posts | tagged

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  const surface = isDarkMode ? COLORS.darkSurface : COLORS.surface;
  const borderColor = isDarkMode ? COLORS.darkBorder : COLORS.border;

  useEffect(() => {
    loadProfile();
  }, [targetUid]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const [profileData, postsData] = await Promise.all([
        isOwnProfile ? Promise.resolve(userProfile) : getUserProfile(targetUid),
        getUserPosts(targetUid),
      ]);
      setProfile(profileData);
      setPosts(postsData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const isFollowing = userProfile?.following?.includes(targetUid);
  const isBlocked = userProfile?.blocked?.includes(targetUid);
  const isCloseFriend = userProfile?.closeFriends?.includes(targetUid);

  const handleFollow = async () => {
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await unfollowUser(user.uid, targetUid);
        updateProfile({
          following: (userProfile?.following || []).filter(id => id !== targetUid),
          followingCount: Math.max(0, (userProfile?.followingCount || 1) - 1),
        });
        setProfile(prev => ({ ...prev, followersCount: Math.max(0, (prev?.followersCount || 1) - 1) }));
      } else {
        const result = await followUser(user.uid, targetUid);
        if (result === 'following') {
          updateProfile({
            following: [...(userProfile?.following || []), targetUid],
            followingCount: (userProfile?.followingCount || 0) + 1,
          });
          setProfile(prev => ({ ...prev, followersCount: (prev?.followersCount || 0) + 1 }));
        }
      }
    } catch (e) {
      Alert.alert('Gagal', 'Terjadi kesalahan. Coba lagi.');
    } finally {
      setFollowLoading(false);
    }
  };

  const handleBlock = async () => {
    Alert.alert(
      isBlocked ? 'Buka Blokir' : 'Blokir Pengguna',
      isBlocked ? `Buka blokir ${profile?.username}?` : `Blokir ${profile?.username}? Mereka tidak bisa melihat profilmu.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: isBlocked ? 'Buka Blokir' : 'Blokir',
          style: 'destructive',
          onPress: async () => {
            await blockUser(user.uid, targetUid);
            updateProfile({ blocked: isBlocked
              ? (userProfile?.blocked || []).filter(id => id !== targetUid)
              : [...(userProfile?.blocked || []), targetUid]
            });
          },
        },
      ]
    );
  };

  const handleCloseFriend = async () => {
    const result = await toggleCloseFriend(user.uid, targetUid);
    updateProfile({
      closeFriends: result
        ? [...(userProfile?.closeFriends || []), targetUid]
        : (userProfile?.closeFriends || []).filter(id => id !== targetUid),
    });
  };

  const handleChangePhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setUploadingPhoto(true);
      try {
        const url = await uploadImage(result.assets[0].uri, `avatars/${user.uid}.jpg`);
        await updateUserProfile(user.uid, { photoURL: url });
        updateProfile({ photoURL: url });
        setProfile(prev => ({ ...prev, photoURL: url }));
      } catch (e) {
        Alert.alert('Gagal', 'Gagal mengubah foto profil.');
      } finally {
        setUploadingPhoto(false);
      }
    }
  };

  const handleLogout = () => {
    Alert.alert('Keluar', 'Yakin ingin keluar?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar', style: 'destructive', onPress: async () => {
          await logoutUser(user.uid);
          logout();
          router.replace('/auth/login');
        },
      },
    ]);
  };

  const renderPost = ({ item }) => (
    <TouchableOpacity style={styles.postThumb} onPress={() => {}}>
      {item.imageURL ? (
        <Image source={{ uri: item.imageURL }} style={styles.postThumbImg} contentFit="cover" />
      ) : (
        <View style={[styles.postThumbPlaceholder, { backgroundColor: isDarkMode ? COLORS.darkBorder : COLORS.border }]}>
          <Ionicons name="document-text-outline" size={24} color={subTextColor} />
        </View>
      )}
    </TouchableOpacity>
  );

  const ListHeader = () => (
    <View>
      {/* Header bar */}
      <View style={[styles.header, { backgroundColor: surface, borderBottomColor: borderColor }]}>
        {!isOwnProfile && (
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
        )}
        <Text style={[styles.headerUsername, { color: textColor }]}>
          {profile?.username || 'Profil'}
        </Text>
        {isOwnProfile && (
          <TouchableOpacity onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color={textColor} />
          </TouchableOpacity>
        )}
        {!isOwnProfile && (
          <TouchableOpacity onPress={handleBlock}>
            <Ionicons name="ellipsis-horizontal" size={24} color={textColor} />
          </TouchableOpacity>
        )}
      </View>

      {/* Profile info */}
      <View style={[styles.profileSection, { backgroundColor: surface }]}>
        {/* Avatar */}
        <View style={styles.avatarRow}>
          <TouchableOpacity onPress={isOwnProfile ? handleChangePhoto : undefined} disabled={uploadingPhoto}>
            {uploadingPhoto ? (
              <View style={styles.avatarLoading}>
                <ActivityIndicator color={COLORS.primary} />
              </View>
            ) : (
              <Avatar
                uri={profile?.photoURL}
                username={profile?.username}
                size={SIZES.avatarXL}
              />
            )}
            {isOwnProfile && (
              <View style={styles.editPhotoBadge}>
                <Ionicons name="camera" size={14} color={COLORS.white} />
              </View>
            )}
          </TouchableOpacity>

          {/* Stats */}
          <View style={styles.statsRow}>
            {[
              { label: 'Postingan', value: profile?.postsCount || 0 },
              { label: 'Followers', value: profile?.followersCount || 0 },
              { label: 'Mengikuti', value: profile?.followingCount || 0 },
            ].map((stat) => (
              <View key={stat.label} style={styles.statItem}>
                <Text style={[styles.statValue, { color: textColor }]}>{formatCount(stat.value)}</Text>
                <Text style={[styles.statLabel, { color: subTextColor }]}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Bio */}
        <View style={styles.bioSection}>
          <Text style={[styles.fullName, { color: textColor }]}>{profile?.fullName}</Text>
          {profile?.bio ? (
            <Text style={[styles.bio, { color: textColor }]}>{profile.bio}</Text>
          ) : null}
        </View>

        {/* Action buttons */}
        <View style={styles.actionRow}>
          {isOwnProfile ? (
            <>
              <Button
                title="Edit Profil"
                onPress={() => router.push('/profile/edit')}
                variant="outline"
                size="sm"
                fullWidth={false}
                style={{ flex: 1, marginRight: 8 }}
              />
              <Button
                title={isDarkMode ? '☀️ Terang' : '🌙 Gelap'}
                onPress={toggleTheme}
                variant="outline"
                size="sm"
                fullWidth={false}
                style={{ flex: 1 }}
              />
            </>
          ) : (
            <>
              <Button
                title={isFollowing ? 'Mengikuti' : 'Ikuti'}
                onPress={handleFollow}
                variant={isFollowing ? 'outline' : 'primary'}
                size="sm"
                fullWidth={false}
                loading={followLoading}
                style={{ flex: 1, marginRight: 8 }}
              />
              {isFollowing && (
                <Button
                  title="Pesan"
                  onPress={() => router.push({
                    pathname: '/chat/[chatId]',
                    params: {
                      chatId: `${user.uid}_${targetUid}`,
                      partnerId: targetUid,
                      partnerName: profile?.username,
                      partnerPhoto: profile?.photoURL || '',
                    },
                  })}
                  variant="outline"
                  size="sm"
                  fullWidth={false}
                  style={{ flex: 1, marginRight: 8 }}
                />
              )}
              {isFollowing && (
                <TouchableOpacity
                  onPress={handleCloseFriend}
                  style={[styles.starBtn, { borderColor: isCloseFriend ? COLORS.warning : borderColor }]}
                >
                  <Ionicons
                    name={isCloseFriend ? 'star' : 'star-outline'}
                    size={20}
                    color={isCloseFriend ? COLORS.warning : subTextColor}
                  />
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>

      {/* Tabs */}
      <View style={[styles.tabs, { borderBottomColor: borderColor }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'posts' && { borderBottomColor: textColor, borderBottomWidth: 2 }]}
          onPress={() => setActiveTab('posts')}
        >
          <Ionicons name="grid-outline" size={22} color={activeTab === 'posts' ? textColor : subTextColor} />
        </TouchableOpacity>
      </View>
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
    <FlatList
      style={{ backgroundColor: bg }}
      data={posts}
      keyExtractor={(item) => item.id}
      renderItem={renderPost}
      numColumns={3}
      ListHeaderComponent={ListHeader}
      ListEmptyComponent={
        <View style={styles.emptyPosts}>
          <Ionicons name="camera-outline" size={50} color={subTextColor} />
          <Text style={[styles.emptyText, { color: textColor }]}>Belum ada postingan</Text>
        </View>
      }
    />
  );
};

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SIZES.padding, paddingTop: 50, paddingBottom: 12, borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerUsername: { fontSize: SIZES.lg, fontWeight: '800' },
  profileSection: { padding: SIZES.padding, paddingTop: 20 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  avatarLoading: {
    width: SIZES.avatarXL, height: SIZES.avatarXL, borderRadius: SIZES.avatarXL / 2,
    justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.border,
  },
  editPhotoBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: 'white',
  },
  statsRow: { flex: 1, flexDirection: 'row', justifyContent: 'space-around', marginLeft: 16 },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: SIZES.xl, fontWeight: '800' },
  statLabel: { fontSize: SIZES.sm, marginTop: 2 },
  bioSection: { marginBottom: 16 },
  fullName: { fontWeight: '700', fontSize: SIZES.base },
  bio: { fontSize: SIZES.base, marginTop: 4, lineHeight: 20 },
  actionRow: { flexDirection: 'row', alignItems: 'center' },
  starBtn: {
    width: 36, height: 36, borderRadius: SIZES.radiusSM,
    borderWidth: 1.5, justifyContent: 'center', alignItems: 'center',
  },
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  postThumb: { width: IMG_SIZE, height: IMG_SIZE, padding: 1 },
  postThumbImg: { width: '100%', height: '100%' },
  postThumbPlaceholder: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  emptyPosts: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: SIZES.lg, fontWeight: '600', marginTop: 12 },
});

export default ProfileScreen;
