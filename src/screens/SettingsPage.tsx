// src/screens/SettingsPage.tsx
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import PreferencesSection from '../components/PreferencesSection';
import { useIsDark } from '../context/PreferencesContext';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const SettingsPage: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const isDark = useIsDark();
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  const handleReturnToLogin = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
    >
      <PreferencesSection />

      {/* <View style={styles.aboutCard}>
        <View style={styles.aboutIcon}>
          <MaterialIcons
            name="info-outline"
            size={20}
            color={isDark ? '#63B3ED' : '#102C7E'}
          />
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={styles.aboutTitle}>TrafficExpert Lebanon</Text>
          <Text style={styles.aboutSub}>
            Official Syndicate Driver & Traffic Expert Companion
          </Text>
        </View>
      </View> */}

      <TouchableOpacity
        style={styles.loginBtn}
        onPress={handleReturnToLogin}
        activeOpacity={0.85}
      >
        <MaterialIcons
          name="login"
          size={20}
          color={isDark ? '#63B3ED' : '#102C7E'}
        />
        <Text style={styles.loginBtnText}>Return to Login Page</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

export default SettingsPage;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    scroll: {
      flex: 1,
      backgroundColor: isDark ? '#0A0A0F' : '#F8FAFC',
    },
    container: {
      padding: 16,
      paddingBottom: 32,
    },
    aboutCard: {
      marginTop: 8,
      padding: 16,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? '#14141F' : '#fff',
      borderWidth: 1,
      borderColor: isDark ? '#232333' : '#E2E8F0',
    },
    aboutIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: isDark
        ? 'rgba(99,179,237,0.14)'
        : 'rgba(16,44,126,0.08)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    aboutTitle: {
      fontSize: 15,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#2D3748',
    },
    aboutSub: {
      fontSize: 12,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#718096',
      marginTop: 2,
    },
    loginBtn: {
      marginTop: 16,
      paddingVertical: 15,
      borderRadius: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: isDark ? 'rgba(99,179,237,0.12)' : 'rgba(16,44,126,0.06)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(99,179,237,0.3)' : '#CBD5E1',
    },
    loginBtnText: {
      fontSize: 15,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#63B3ED' : '#102C7E',
    },
  });
