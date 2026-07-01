import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const useThemeStore = create((set, get) => ({
  isDarkMode: false,
  
  initTheme: async () => {
    try {
      const saved = await AsyncStorage.getItem('theme');
      if (saved !== null) {
        set({ isDarkMode: saved === 'dark' });
      }
    } catch (e) {}
  },
  
  toggleTheme: async () => {
    const newValue = !get().isDarkMode;
    set({ isDarkMode: newValue });
    try {
      await AsyncStorage.setItem('theme', newValue ? 'dark' : 'light');
    } catch (e) {}
  },
}));

export default useThemeStore;
