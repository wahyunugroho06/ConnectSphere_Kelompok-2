import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform, Switch, ActivityIndicator, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../../components/common/Avatar';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { COLORS, SIZES } from '../../constants/theme';
import { updateUserProfile } from '../../utils/authService';
import { uploadAvatar } from '../../utils/cloudinaryService';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const EditProfileScreen = () => {
  const router = useRouter();
  const { user, userProfile, updateProfile } = useAuthStore();
  const { isDarkMode } = useThemeStore();

  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [username, setUsername] = useState(userProfile?.username || '');
  const [bio, setBio] = useState(userProfile?.bio || '');
  const [isPrivate, setIsPrivate] = useState(userProfile?.isPrivate || false);
  const [loading, setLoading] = useState(false);
  const [photoUri, setPhotoUri] = useState(null);       // URI lokal foto baru (sebelum upload)
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  const surface = isDarkMode ? COLORS.darkSurface : COLORS.surface;
  const borderColor = isDarkMode ? COLORS.darkBorder : COLORS.border;

  // Pilih foto profil baru dari galeri
  const handlePickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Izin Diperlukan', 'Izinkan akses ke galeri foto untuk mengganti foto profil.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Error', 'Nama lengkap wajib diisi');
      return;
    }
    if (!username.trim() || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      Alert.alert('Error', 'Username hanya huruf, angka, underscore (3-20 karakter)');
      return;
    }

    setLoading(true);
    try {
      let photoURL = userProfile?.photoURL || '';

      // Upload foto profil baru ke Cloudinary kalau ada yang dipilih
      if (photoUri) {
        setUploadingPhoto(true);
        try {
          photoURL = await uploadAvatar(photoUri, user.uid);
        } catch (e) {
          Alert.alert('Gagal Upload Foto', 'Foto profil gagal diupload. Coba lagi.');
          console.error('Avatar upload error:', e);
          setLoading(false);
          setUploadingPhoto(false);
          return;
        }
        setUploadingPhoto(false);
      }

      const updates = {
        fullName: fullName.trim(),
        username: username.toLowerCase().trim(),
        bio: bio.trim(),
        isPrivate,
        photoURL,
      };

      await updateUserProfile(user.uid, updates);
      updateProfile(updates);

      Alert.alert('Berhasil', 'Profil berhasil diperbarui!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert('Gagal', 'Terjadi kesalahan. Coba lagi.');
      console.error('Update profile error:', e);
    } finally {
      setLoading(false);
      setUploadingPhoto(false);
    }
  };

  // Tampilkan preview foto: kalau sudah pilih foto baru pakai photoUri,
  // kalau belum pakai foto profil lama dari Cloudinary/URL apapun
  const currentPhotoUri = photoUri || userProfile?.photoURL || null;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.container, { backgroundColor: bg }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: surface, borderBottomColor: borderColor }]}>
          <TouchableOpacity onPress={() => router.back()} disabled={loading}>
            <Ionicons name="arrow-back" size={24} color={loading ? subTextColor : textColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: textColor }]}>Edit Profil</Text>
          <TouchableOpacity onPress={handleSave} disabled={loading}>
            <Text style={[styles.saveBtn, { color: loading ? subTextColor : COLORS.primary }]}>
              Simpan
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Avatar dengan tombol ganti foto */}
          <View style={styles.avatarSection}>
            <TouchableOpacity onPress={handlePickPhoto} disabled={loading} style={styles.avatarWrapper}>
              {currentPhotoUri ? (
                <Image
                  source={{ uri: currentPhotoUri }}
                  style={styles.avatarImage}
                />
              ) : (
                <Avatar uri={null} username={userProfile?.username} size={88} />
              )}
              {/* Overlay kamera */}
              {uploadingPhoto ? (
                <View style={styles.avatarOverlay}>
                  <ActivityIndicator color={COLORS.white} size="small" />
                </View>
              ) : (
                <View style={styles.avatarOverlay}>
                  <Ionicons name="camera" size={22} color={COLORS.white} />
                </View>
              )}
            </TouchableOpacity>
            <Text style={[styles.changePhotoText, { color: COLORS.primary }]}>
              {uploadingPhoto ? 'Mengupload foto...' : 'Tap untuk ganti foto profil'}
            </Text>
            {photoUri && !uploadingPhoto && (
              <Text style={[styles.photoSelectedText, { color: subTextColor }]}>
                ✓ Foto baru dipilih — akan disimpan saat kamu tekan Simpan
              </Text>
            )}
          </View>

          {/* Form */}
          <Input
            label="Nama Lengkap"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Nama lengkap kamu"
            autoCapitalize="words"
            isDark={isDarkMode}
          />
          <Input
            label="Username"
            value={username}
            onChangeText={(v) => setUsername(v.toLowerCase())}
            placeholder="username"
            isDark={isDarkMode}
            leftIcon={<Ionicons name="at-outline" size={20} color={subTextColor} />}
          />
          <Input
            label="Bio"
            value={bio}
            onChangeText={setBio}
            placeholder="Ceritakan tentang diri kamu..."
            multiline
            numberOfLines={3}
            maxLength={150}
            isDark={isDarkMode}
          />
          <Text style={[styles.charCount, { color: subTextColor }]}>{bio.length}/150</Text>

          {/* Private toggle */}
          <View style={[styles.privateRow, { borderColor }]}>
            <View>
              <Text style={[styles.privateLabel, { color: textColor }]}>Akun Privat</Text>
              <Text style={[styles.privateSub, { color: subTextColor }]}>
                Hanya follower yang disetujui yang bisa melihat postinganmu
              </Text>
            </View>
            <Switch
              value={isPrivate}
              onValueChange={setIsPrivate}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>

          <Button
            title={loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            onPress={handleSave}
            loading={loading}
            style={{ marginTop: 24 }}
          />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SIZES.padding, paddingTop: 50, paddingBottom: 12, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: SIZES.lg, fontWeight: '700' },
  saveBtn: { fontSize: SIZES.base, fontWeight: '700' },
  content: { padding: SIZES.padding },
  avatarSection: { alignItems: 'center', marginBottom: 28 },
  avatarWrapper: { position: 'relative', width: 88, height: 88, borderRadius: 44, overflow: 'hidden' },
  avatarImage: { width: 88, height: 88, borderRadius: 44 },
  avatarOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 32, backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center', alignItems: 'center',
  },
  changePhotoText: { marginTop: 10, fontSize: SIZES.sm, fontWeight: '500' },
  photoSelectedText: { marginTop: 4, fontSize: SIZES.xs || 11, textAlign: 'center' },
  charCount: { fontSize: SIZES.sm, textAlign: 'right', marginTop: -8, marginBottom: 12 },
  privateRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderWidth: 1, borderRadius: SIZES.radiusMD, padding: SIZES.padding, marginTop: 8,
  },
  privateLabel: { fontSize: SIZES.base, fontWeight: '600', marginBottom: 4 },
  privateSub: { fontSize: SIZES.sm, maxWidth: '80%' },
});

export default EditProfileScreen;
