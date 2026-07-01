import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { COLORS, SIZES } from '../../constants/theme';
import { resetPassword } from '../../utils/authService';
import useThemeStore from '../../store/themeStore';

const ForgotPasswordScreen = () => {
  const router = useRouter();
  const { isDarkMode } = useThemeStore();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;

  const handleReset = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Masukkan email kamu');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (e) {
      Alert.alert('Gagal', 'Email tidak ditemukan atau terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={[styles.container, { backgroundColor: bg }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={textColor} />
        </TouchableOpacity>

        <View style={styles.iconWrap}>
          <Ionicons name="key-outline" size={48} color={COLORS.primary} />
        </View>

        <Text style={[styles.title, { color: textColor }]}>Lupa Password?</Text>
        <Text style={[styles.subtitle, { color: subTextColor }]}>
          Masukkan email kamu dan kami akan kirimkan link untuk reset password.
        </Text>

        {sent ? (
          <View style={styles.sentBox}>
            <Ionicons name="checkmark-circle" size={40} color={COLORS.success} />
            <Text style={[styles.sentText, { color: textColor }]}>Email terkirim!</Text>
            <Text style={[styles.sentSub, { color: subTextColor }]}>
              Cek inbox atau folder spam kamu.
            </Text>
            <Button title="Kembali ke Login" onPress={() => router.replace('/auth/login')} style={{ marginTop: 20 }} />
          </View>
        ) : (
          <>
            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="nama@email.com"
              keyboardType="email-address"
              isDark={isDarkMode}
              leftIcon={<Ionicons name="mail-outline" size={20} color={subTextColor} />}
            />
            <Button title="Kirim Link Reset" onPress={handleReset} loading={loading} style={{ marginTop: 8 }} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1, padding: SIZES.paddingXL, paddingTop: 60 },
  backBtn: { marginBottom: 32 },
  iconWrap: { alignItems: 'center', marginBottom: 24 },
  title: { fontSize: SIZES.xxl, fontWeight: '800', marginBottom: 10 },
  subtitle: { fontSize: SIZES.base, lineHeight: 22, marginBottom: 28 },
  sentBox: { alignItems: 'center', marginTop: 20 },
  sentText: { fontSize: SIZES.xl, fontWeight: '700', marginTop: 12 },
  sentSub: { fontSize: SIZES.base, marginTop: 6, textAlign: 'center' },
});

export default ForgotPasswordScreen;
