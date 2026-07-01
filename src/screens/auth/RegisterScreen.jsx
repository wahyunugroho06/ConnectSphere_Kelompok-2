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
import { registerUser } from '../../utils/authService';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const RegisterScreen = () => {
  const router = useRouter();
  const { setUser, setUserProfile } = useAuthStore();
  const { isDarkMode } = useThemeStore();
  
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  
  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  
  const validate = () => {
    const newErrors = {};
    if (!fullName.trim()) newErrors.fullName = 'Nama lengkap wajib diisi';
    if (!username.trim()) newErrors.username = 'Username wajib diisi';
    else if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      newErrors.username = 'Username 3-20 karakter, hanya huruf, angka, underscore';
    }
    if (!email.trim()) newErrors.email = 'Email wajib diisi';
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Format email tidak valid';
    if (!password) newErrors.password = 'Password wajib diisi';
    else if (password.length < 6) newErrors.password = 'Password minimal 6 karakter';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const { user, userProfile } = await registerUser(
        email.trim(),
        password,
        username.toLowerCase().trim(),
        fullName.trim()
      );
      setUser(user);
      setUserProfile(userProfile);
      router.replace('/(tabs)/feed');
    } catch (error) {
      let msg = 'Registrasi gagal. Coba lagi.';
      if (error.code === 'auth/email-already-in-use') msg = 'Email sudah digunakan akun lain';
      else if (error.code === 'auth/weak-password') msg = 'Password terlalu lemah';
      Alert.alert('Registrasi Gagal', msg);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={[styles.container, { backgroundColor: bg }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
          <View style={styles.logoCircle}>
            <Ionicons name="planet" size={32} color={COLORS.white} />
          </View>
        </View>
        
        <Text style={[styles.title, { color: textColor }]}>Buat Akun Baru</Text>
        <Text style={[styles.subtitle, { color: subTextColor }]}>
          Bergabunglah dengan ConnectSphere
        </Text>
        
        {/* Form */}
        <View style={styles.form}>
          <Input
            label="Nama Lengkap"
            value={fullName}
            onChangeText={(v) => { setFullName(v); setErrors(p => ({ ...p, fullName: '' })); }}
            placeholder="Muhammad Fikri"
            autoCapitalize="words"
            error={errors.fullName}
            isDark={isDarkMode}
            leftIcon={<Ionicons name="person-outline" size={20} color={subTextColor} />}
          />
          <Input
            label="Username"
            value={username}
            onChangeText={(v) => { setUsername(v.toLowerCase()); setErrors(p => ({ ...p, username: '' })); }}
            placeholder="fikri123"
            error={errors.username}
            isDark={isDarkMode}
            leftIcon={<Ionicons name="at-outline" size={20} color={subTextColor} />}
          />
          <Input
            label="Email"
            value={email}
            onChangeText={(v) => { setEmail(v); setErrors(p => ({ ...p, email: '' })); }}
            placeholder="nama@email.com"
            keyboardType="email-address"
            error={errors.email}
            isDark={isDarkMode}
            leftIcon={<Ionicons name="mail-outline" size={20} color={subTextColor} />}
          />
          <Input
            label="Password"
            value={password}
            onChangeText={(v) => { setPassword(v); setErrors(p => ({ ...p, password: '' })); }}
            placeholder="Minimal 6 karakter"
            secureTextEntry
            error={errors.password}
            isDark={isDarkMode}
            leftIcon={<Ionicons name="lock-closed-outline" size={20} color={subTextColor} />}
          />
          
          <Button
            title="Daftar Sekarang"
            onPress={handleRegister}
            loading={loading}
            style={{ marginTop: 8 }}
          />
        </View>
        
        {/* Login link */}
        <View style={styles.loginRow}>
          <Text style={[styles.loginText, { color: subTextColor }]}>Sudah punya akun? </Text>
          <TouchableOpacity onPress={() => router.replace('/auth/login')}>
            <Text style={[styles.loginLink, { color: COLORS.primary }]}>Masuk</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1, padding: SIZES.paddingXL },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 24, paddingTop: 8 },
  backBtn: { marginRight: 12 },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { fontSize: SIZES.xxl, fontWeight: '800', marginBottom: 6 },
  subtitle: { fontSize: SIZES.base, marginBottom: 28 },
  form: { marginBottom: 24 },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 8, paddingBottom: 24 },
  loginText: { fontSize: SIZES.base },
  loginLink: { fontSize: SIZES.base, fontWeight: '700' },
});

export default RegisterScreen;
