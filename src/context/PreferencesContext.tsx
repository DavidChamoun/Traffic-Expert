// src/context/PreferencesContext.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'system' | 'light' | 'dark';

const THEME_STORAGE_KEY = '@traffic_expert_theme_mode_v1';
const NOTIF_STORAGE_KEY = '@traffic_expert_notifications_enabled_v1';

interface PreferencesContextValue {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isDark: boolean;
  notificationsEnabled: boolean;
  setNotificationsEnabled: (enabled: boolean) => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  themeMode: 'system',
  setThemeMode: () => {},
  isDark: false,
  notificationsEnabled: true,
  setNotificationsEnabled: () => {},
});

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [notificationsEnabled, setNotificationsEnabledState] =
    useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [savedTheme, savedNotif] = await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(NOTIF_STORAGE_KEY),
        ]);
        if (!mounted) return;
        if (
          savedTheme === 'system' ||
          savedTheme === 'light' ||
          savedTheme === 'dark'
        ) {
          setThemeModeState(savedTheme);
        }
        if (savedNotif === 'true' || savedNotif === 'false') {
          setNotificationsEnabledState(savedNotif === 'true');
        }
      } catch {
        // Use defaults
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(() => {});
  }, []);

  const setNotificationsEnabled = useCallback((enabled: boolean) => {
    setNotificationsEnabledState(enabled);
    AsyncStorage.setItem(NOTIF_STORAGE_KEY, String(enabled)).catch(() => {});
  }, []);

  const isDark =
    themeMode === 'dark'
      ? true
      : themeMode === 'light'
      ? false
      : systemScheme === 'dark';

  const value = useMemo(
    () => ({
      themeMode,
      setThemeMode,
      isDark,
      notificationsEnabled,
      setNotificationsEnabled,
    }),
    [
      themeMode,
      setThemeMode,
      isDark,
      notificationsEnabled,
      setNotificationsEnabled,
    ]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
};

export function usePreferences(): PreferencesContextValue {
  return useContext(PreferencesContext);
}

export function useIsDark(): boolean {
  return useContext(PreferencesContext).isDark;
}
