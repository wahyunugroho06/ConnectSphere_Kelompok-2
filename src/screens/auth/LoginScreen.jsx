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
import { loginUser } from '../../utils/authService';
import useAuthStore from '../../store/authStore';
import useThemeStore from '../../store/themeStore';

const LoginScreen = () => {
  const router = useRouter();
  const { setUser, setUserProfile } = useAuthStore();
  const { isDarkMode } = useThemeStore();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  
  const bg = isDarkMode ? COLORS.darkBackground : COLORS.background;
  const textColor = isDarkMode ? COLORS.darkText : COLORS.text;
  const subTextColor = isDarkMode ? COLORS.darkTextSecondary : COLORS.textSecondary;
  
  const validate = () => {
    const newErrors = {};
    if (!email.trim()) newErrors.email = 'Email wajib diisi';
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Format email tidak valid';
    if (!password) newErrors.password = 'Password wajib diisi';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const { user, userProfile } = await loginUser(email.trim(), password);
      setUser(user);
      setUserProfile(userProfile);
      router.replace('/(tabs)/feed');
    } catch (error) {
      let msg = 'Login gagal. Coba lagi.';
      if (error.code === 'auth/user-not-found') msg = 'Email tidak terdaftar';
      else if (error.code === 'auth/wrong-password') msg = 'Password salah';
      else if (error.code === 'auth/invalid-email') msg = 'Format email tidak valid';
      else if (error.code === 'auth/too-many-requests') msg = 'Terlalu banyak percobaan. Coba lagi nanti.';
      Alert.alert('Login Gagal', msg);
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
        {/* Logo */}
        <View style={styles.logoSection}>
          <View style={styles.logoCircle}>
            <Ionicons name="planet" size={48} color={COLORS.white} />
          </View>
          <Text style={[styles.appName, { color: textColor }]}>ConnectSphere</Text>
          <Text style={[styles.tagline, { color: subTextColor }]}>Terhubung dengan dunia</Text>
        </View>
        
        {/* Form */}
        <View style={styles.form}>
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
            placeholder="Masukkan password"
            secureTextEntry
            error={errors.password}
            isDark={isDarkMode}
            leftIcon={<Ionicons name="lock-closed-outline" size={20} color={subTextColor} />}
          />
          
          <TouchableOpacity
            onPress={() => router.push('/auth/forgot-password')}
            style={styles.forgotBtn}
          >
            <Text style={[styles.forgotText, { color: COLORS.primary }]}>Lupa password?</Text>
          </TouchableOpacity>
          
          <Button
            title="Masuk"
            onPress={handleLogin}
            loading={loading}
            style={{ marginTop: 8 }}
          />
        </View>
        
        {/* Register link */}
        <View style={styles.registerRow}>
          <Text style={[styles.registerText, { color: subTextColor }]}>Belum punya akun? </Text>
          <TouchableOpacity onPress={() => router.push('/auth/register')}>
            <Text style={[styles.registerLink, { color: COLORS.primary }]}>Daftar sekarang</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1, padding: SIZES.paddingXL, justifyContent: 'center' },
  logoSection: { alignItems: 'center', marginBottom: 40 },
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  appName: { fontSize: SIZES.xxxl, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { fontSize: SIZES.base, marginTop: 6 },
  form: { marginBottom: 24 },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 4, marginTop: -4 },
  forgotText: { fontSize: SIZES.sm, fontWeight: '500' },
  registerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 8 },
  registerText: { fontSize: SIZES.base },
  registerLink: { fontSize: SIZES.base, fontWeight: '700' },
});

export default LoginScreen;
