// Polyfill crypto.getRandomValues() untuk React Native — wajib di-import
// PALING ATAS sebelum library apapun yang butuh crypto (mis. crypto-js),
// karena Hermes engine tidak punya Web Crypto API bawaan seperti browser.
// Tanpa ini, crypto-js melempar error:
// "Native crypto module could not be used to get secure random number"
import 'react-native-get-random-values';

import { useEffect, useCallback } from 'react';
import { Stack } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../src/constants/firebase';
import { getUserProfile } from '../src/utils/authService';
import useAuthStore from '../src/store/authStore';
import useThemeStore from '../src/store/themeStore';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { setUser, setUserProfile, setLoading, isLoading } = useAuthStore();
  const { isDarkMode, initTheme } = useThemeStore();

  // Muat font Ionicons secara eksplisit.
  // Tanpa ini, icon tampil sebagai kotak kosong (tofu) di production build,
  // meski terlihat normal di Expo Go karena Expo Go sudah punya font ini bawaan.
  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
  });

  useEffect(() => {
    // Init saved theme
    initTheme();

    // Listen to Firebase auth state
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          setUser(firebaseUser);
          const profile = await getUserProfile(firebaseUser.uid);
          setUserProfile(profile);
        } else {
          setUser(null);
          setUserProfile(null);
        }
      } catch (e) {
        console.warn('Auth state error:', e);
      } finally {
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  const appIsReady = !isLoading && (fontsLoaded || fontError);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
      await SplashScreen.hideAsync().catch(() => {});
    }
  }, [appIsReady]);

  useEffect(() => {
    onLayoutRootView();
  }, [onLayoutRootView]);

  if (!appIsReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/register" />
        <Stack.Screen name="auth/forgot-password" />
        <Stack.Screen name="chat/[chatId]" />
        <Stack.Screen name="chat/new" />
        <Stack.Screen name="profile/[uid]" />
        <Stack.Screen name="profile/edit" />
      </Stack>
    </GestureHandlerRootView>
  );
}
