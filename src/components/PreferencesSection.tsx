// src/components/PreferencesSection.tsx
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Switch,
  StyleSheet,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { ThemeMode, usePreferences } from '../context/PreferencesContext';

const THEME_OPTIONS: { key: ThemeMode; label: string; icon: string }[] = [
  { key: 'system', label: 'System', icon: 'brightness-auto' },
  { key: 'light', label: 'Light', icon: 'light-mode' },
  { key: 'dark', label: 'Dark', icon: 'dark-mode' },
];

const PreferencesSection: React.FC = () => {
  const {
    themeMode,
    setThemeMode,
    isDark,
    notificationsEnabled,
    setNotificationsEnabled,
  } = usePreferences();

  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Preferences</Text>

      {/* Theme Selector */}
      <View style={styles.card}>
        <View style={styles.rowHeader}>
          <View style={styles.iconCircle}>
            <MaterialIcons
              name="palette"
              size={20}
              color={isDark ? '#63B3ED' : '#102C7E'}
            />
          </View>
          <View style={styles.textCol}>
            <Text style={styles.cardTitle}>Appearance</Text>
            <Text style={styles.cardSub}>
              Choose Light, Dark, or follow your device system theme
            </Text>
          </View>
        </View>

        <View style={styles.segmentedRow}>
          {THEME_OPTIONS.map(opt => {
            const active = themeMode === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                onPress={() => setThemeMode(opt.key)}
                activeOpacity={0.8}
              >
                <MaterialIcons
                  name={opt.icon as any}
                  size={16}
                  color={
                    active
                      ? '#fff'
                      : isDark
                      ? '#94A3B8'
                      : '#4A5568'
                  }
                />
                <Text
                  style={[
                    styles.segmentLabel,
                    active && styles.segmentLabelActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Announcement Notifications */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.iconCircle}>
            <MaterialIcons
              name={notificationsEnabled ? 'notifications-active' : 'notifications-off'}
              size={20}
              color={isDark ? '#63B3ED' : '#102C7E'}
            />
          </View>
          <View style={styles.textCol}>
            <Text style={styles.cardTitle}>Announcement Notifications</Text>
            <Text style={styles.cardSub}>
              Receive alerts when new syndicate news and announcements are published
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{
              true: isDark ? '#3B82F6' : '#102C7E',
              false: isDark ? '#2D2D3A' : '#CBD5E1',
            }}
            thumbColor="#fff"
          />
        </View>
      </View>
    </View>
  );
};

export default PreferencesSection;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    section: {
      marginTop: 4,
    },
    sectionTitle: {
      fontSize: 16,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#1A202C',
      marginBottom: 10,
    },
    card: {
      padding: 16,
      borderRadius: 16,
      backgroundColor: isDark ? '#14141F' : '#fff',
      borderWidth: 1,
      borderColor: isDark ? '#232333' : '#E2E8F0',
      marginBottom: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0 : 0.04,
      shadowRadius: 6,
      elevation: isDark ? 0 : 2,
    },
    rowHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 14,
    },
    rowBetween: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    iconCircle: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: isDark
        ? 'rgba(99,179,237,0.14)'
        : 'rgba(16,44,126,0.08)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    textCol: {
      flex: 1,
      marginHorizontal: 14,
    },
    cardTitle: {
      fontSize: 15,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#2D3748',
    },
    cardSub: {
      fontSize: 12,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#718096',
      marginTop: 2,
      lineHeight: 17,
    },
    segmentedRow: {
      flexDirection: 'row',
      backgroundColor: isDark ? '#0A0A0F' : '#F1F5F9',
      borderRadius: 12,
      padding: 4,
      gap: 6,
    },
    segmentBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 9,
      borderRadius: 9,
      gap: 6,
    },
    segmentBtnActive: {
      backgroundColor: isDark ? '#2B6CB0' : '#102C7E',
    },
    segmentLabel: {
      fontSize: 13,
      fontFamily: 'Outfit-Medium',
      color: isDark ? '#94A3B8' : '#4A5568',
    },
    segmentLabelActive: {
      color: '#fff',
      fontFamily: 'Outfit-SemiBold',
    },
  });
