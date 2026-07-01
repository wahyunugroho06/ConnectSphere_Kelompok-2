import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, Alert, ActivityIndicator, Image, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import { createPost } from '../../utils/postService';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';
import Avatar from '../../components/common/Avatar';

const CreatePostScreen = () => {
  const router = useRouter();
  const { user, userProfile } = useAuthStore();
  const { isDarkMode } = useThemeStore();

  const [caption, setCaption] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  const surface = isDarkMode ? COLORS.darkSurface : COLORS.surface;
  const borderColor = isDarkMode ? COLORS.darkBorder : COLORS.border;

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Izin Diperlukan', 'Izinkan akses ke galeri foto untuk memilih gambar.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Izin Diperlukan', 'Izinkan akses ke kamera.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handlePost = async () => {
    if (!caption.trim() && !imageUri) {
      Alert.alert('Kosong', 'Tambahkan caption atau foto sebelum posting.');
      return;
    }
    setUploading(true);
    try {
      await createPost(
        user.uid,
        caption.trim(),
        imageUri,
        userProfile?.username || 'user',
        userProfile?.photoURL || '',
        (progress) => setUploadProgress(progress)
      );
      Alert.alert('Berhasil!', 'Postingan kamu telah dibagikan.', [
        { text: 'OK', onPress: () => router.replace('/(tabs)/feed') },
      ]);
    } catch (e) {
      Alert.alert('Gagal', 'Terjadi kesalahan saat memposting. Coba lagi.');
      console.error(e);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.container, { backgroundColor: bg }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: surface, borderBottomColor: borderColor }]}>
          <TouchableOpacity onPress={() => router.back()} disabled={uploading}>
            <Text style={[styles.cancelText, { color: uploading ? subTextColor : textColor }]}>Batal</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: textColor }]}>Buat Postingan</Text>
          <TouchableOpacity
            onPress={handlePost}
            disabled={uploading || (!caption.trim() && !imageUri)}
          >
            {uploading ? (
              <ActivityIndicator color={COLORS.primary} size="small" />
            ) : (
              <Text style={[
                styles.shareText,
                { color: (caption.trim() || imageUri) ? COLORS.primary : subTextColor }
              ]}>
                Bagikan
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* User info */}
          <View style={styles.userRow}>
            <Avatar uri={userProfile?.photoURL} username={userProfile?.username} size={44} />
            <View style={{ marginLeft: 10 }}>
              <Text style={[styles.username, { color: textColor }]}>{userProfile?.username}</Text>
              <Text style={[styles.publicLabel, { color: subTextColor }]}>Publik</Text>
            </View>
          </View>

          {/* Caption input */}
          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder="Apa yang ingin kamu bagikan?"
            placeholderTextColor={subTextColor}
            multiline
            maxLength={2200}
            style={[styles.captionInput, { color: textColor }]}
          />

          {/* Image preview */}
          {imageUri && (
            <View style={styles.imagePreview}>
              <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
              <TouchableOpacity style={styles.removeImageBtn} onPress={() => setImageUri(null)}>
                <Ionicons name="close-circle" size={28} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          )}

          {/* Upload progress */}
          {uploading && uploadProgress > 0 && (
            <View style={styles.progressContainer}>
              <View style={[styles.progressBar, { width: `${uploadProgress}%` }]} />
              <Text style={[styles.progressText, { color: subTextColor }]}>
                Mengunggah... {Math.round(uploadProgress)}%
              </Text>
            </View>
          )}

          {/* Media buttons */}
          <View style={[styles.mediaRow, { borderTopColor: borderColor }]}>
            <TouchableOpacity style={styles.mediaBtn} onPress={pickImage} disabled={uploading}>
              <Ionicons name="image-outline" size={28} color={COLORS.primary} />
              <Text style={[styles.mediaBtnText, { color: textColor }]}>Galeri</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mediaBtn} onPress={takePhoto} disabled={uploading}>
              <Ionicons name="camera-outline" size={28} color={COLORS.primary} />
              <Text style={[styles.mediaBtnText, { color: textColor }]}>Kamera</Text>
            </TouchableOpacity>
          </View>

          {/* Character count */}
          <Text style={[styles.charCount, { color: subTextColor }]}>
            {caption.length}/2200
          </Text>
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
  cancelText: { fontSize: SIZES.base },
  headerTitle: { fontSize: SIZES.lg, fontWeight: '700' },
  shareText: { fontSize: SIZES.base, fontWeight: '700' },
  userRow: { flexDirection: 'row', alignItems: 'center', padding: SIZES.padding },
  username: { fontWeight: '600', fontSize: SIZES.base },
  publicLabel: { fontSize: SIZES.sm },
  captionInput: {
    fontSize: SIZES.lg, paddingHorizontal: SIZES.padding,
    minHeight: 120, lineHeight: 26,
  },
  imagePreview: { margin: SIZES.padding, borderRadius: SIZES.radiusMD, overflow: 'hidden' },
  previewImage: { width: '100%', height: 300 },
  removeImageBtn: { position: 'absolute', top: 8, right: 8 },
  progressContainer: { marginHorizontal: SIZES.padding, marginTop: 8 },
  progressBar: { height: 4, backgroundColor: COLORS.primary, borderRadius: 2 },
  progressText: { fontSize: SIZES.sm, marginTop: 4 },
  mediaRow: {
    flexDirection: 'row', padding: SIZES.padding, borderTopWidth: 1, marginTop: 16,
  },
  mediaBtn: { flexDirection: 'row', alignItems: 'center', marginRight: 24 },
  mediaBtnText: { fontSize: SIZES.base, marginLeft: 6, fontWeight: '500' },
  charCount: { fontSize: SIZES.sm, textAlign: 'right', paddingRight: SIZES.padding, marginTop: 8 },
});

export default CreatePostScreen;
