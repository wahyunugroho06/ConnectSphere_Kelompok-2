import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '../src/constants/theme';
import useAuthStore from '../src/store/authStore';
import useThemeStore from '../src/store/themeStore';
import 'react-native-get-random-values';
import 'expo-router/entry';
export default function Index() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const { isDarkMode } = useThemeStore();

  useEffect(() => {
    if (!isLoading) {
      // Tunda navigasi ke microtask berikutnya supaya Root Layout
      // (Stack navigator) sudah selesai mounting terlebih dahulu.
      // Tanpa ini, expo-router melempar error:
      // "Attempted to navigate before mounting the Root Layout component"
      // terutama di production/dev-client build (race condition).
      const timeout = setTimeout(() => {
        if (isAuthenticated) {
          router.replace('/(tabs)/feed');
        } else {
          router.replace('/auth/login');
        }
      }, 0);
      return () => clearTimeout(timeout);
    }
  }, [isAuthenticated, isLoading]);

  return (
    <View style={{
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: isDarkMode ? COLORS.darkBackground : COLORS.background,
    }}>
      <ActivityIndicator size="large" color={COLORS.primary} />
    </View>
  );
}
