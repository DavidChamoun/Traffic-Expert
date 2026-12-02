// src/screens/DriverMain.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  BackHandler,
  Dimensions,
  Platform,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useIsDark } from '../context/PreferencesContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { getExpertSession } from '../session/session';
import MapPage from './MapPage.tsx';
import ExpertsList from './ExpertsList.tsx';
import RoadHubPage from './RoadHubPage.tsx';
import ExpertProfile from './ExpertProfile.tsx';
import SettingsPage from './SettingsPage.tsx';
import firestore from '@react-native-firebase/firestore';
import { requestBatteryUnrestricted } from '../utils/permissions.ts';
import { isTrackingActive, startTracking } from '../utils/backgroundLocationService.ts';
import useDoubleBackExit from '../utils/doubleBackService.ts';

const { width, height } = Dimensions.get('window');

// Responsive helper functions
const scale = (size: number) => (width / 375) * size;
const verticalScale = (size: number) => (height / 812) * size;
const moderateScale = (size: number, factor = 0.5) => size + (scale(size) - size) * factor;



const TABS = [
  { key: 'map', label: 'Map', icon: 'map' },
  { key: 'experts', label: 'Experts', icon: 'list-alt' },
  { key: 'roadHub', label: 'Road Hub', icon: 'dashboard' },
];

const DriverMain: React.FC<any> = ({ navigation }) => {
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [session, setSession] = useState<{ expertId: string } | null>(null);

  const isDark = useIsDark();
  const isFocused = useIsFocused();

  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  // Only prompt "Press again to exit" on the Map landing tab when DriverMain is focused
  useDoubleBackExit(isFocused && currentIndex === 0);

  // When on a non-Map tab inside DriverMain, hardware back returns to Map tab
  useEffect(() => {
    if (!isFocused || currentIndex === 0) {
      return;
    }

    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setCurrentIndex(0);
      return true;
    });

    return () => sub.remove();
  }, [isFocused, currentIndex]);

  useEffect(() => {
    let isMounted = true;

    const loadSession = async () => {
      const storedSession = await getExpertSession();
      if (isMounted) {
        setSession(storedSession);
      }
    };

    const checkAndRestartTracking = async () => {
      const stored = await getExpertSession();
      if (!stored?.expertId) return;

      if (await isTrackingActive()) {
        return;
      }

      try {
        const doc = await firestore()
          .collection('experts')
          .doc(stored.expertId)
          .get();

        const data = doc.data();
        const isTrackingEnabled = data?.isTrackingEnabled;

        if (isTrackingEnabled) {
          // Ask for battery unrestricted if needed
          await requestBatteryUnrestricted();

          // Start background tracking
          await startTracking();
        }
      } catch (error) {
        console.warn('Failed to check session or restart tracking:', error);
      }
    };

    checkAndRestartTracking();
    loadSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const tabs = React.useMemo(
    () =>
      session?.expertId
        ? [...TABS, { key: 'profile', label: 'Profile', icon: 'person-outline' }]
        : [...TABS, { key: 'settings', label: 'Settings', icon: 'settings' }],
    [session?.expertId]
  );

  const getTitle = () => {
    switch (currentIndex) {
      case 0:
        return 'Find Nearest Expert';
      case 1:
        return 'All Experts';
      case 2:
        return 'Road Hub';
      case 3:
        return session?.expertId ? 'Expert Profile' : 'Settings';
      default:
        return 'Traffic Expert';
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={isDark ? '#0A0A0F' : '#fff'}
      />
      <View style={styles.appBar}>
        {currentIndex !== 0 && (
          <TouchableOpacity onPress={() => setCurrentIndex(0)} style={styles.appBarIcon}>
            <MaterialIcons name="arrow-back" size={moderateScale(22)} color={isDark ? '#F7FAFC' : '#2D3748'} />
          </TouchableOpacity>
        )}

        {currentIndex === 0 && (
          <View style={styles.appBarIcon}>
            <MaterialIcons name="arrow-back" size={moderateScale(22)} color={isDark ? '#F7FAFC' : '#2D3748'} style={{ opacity: 0 }} />
          </View>
        )}

        <Text style={styles.title}>{getTitle()}</Text>

        <View style={styles.rightActions}>
          {/* Right actions placeholder */}
        </View>
      </View>

      <View style={styles.content}>
        <View style={[styles.pageContainer, currentIndex !== 0 && styles.hiddenPage]}>
          <MapPage />
        </View>
        <View style={[styles.pageContainer, currentIndex !== 1 && styles.hiddenPage]}>
          <ExpertsList />
        </View>
        <View style={[styles.pageContainer, currentIndex !== 2 && styles.hiddenPage]}>
          <RoadHubPage />
        </View>
        {session?.expertId ? (
          <View style={[styles.pageContainer, currentIndex !== 3 && styles.hiddenPage]}>
            <ExpertProfile />
          </View>
        ) : (
          <View style={[styles.pageContainer, currentIndex !== 3 && styles.hiddenPage]}>
            <SettingsPage />
          </View>
        )}
      </View>

      <View style={styles.bottomBar}>
        {tabs.map((t, idx) => {
          const active = idx === currentIndex;
          return (
            <TouchableOpacity
              key={t.key}
              style={styles.tabItem}
              activeOpacity={0.8}
              onPress={() => setCurrentIndex(idx)}
            >
              <View
                style={[
                  styles.iconWrap,
                  {
                    backgroundColor: active
                      ? isDark
                        ? 'rgba(99,179,237,0.14)'
                        : 'rgba(16,44,126,0.1)'
                      : 'rgba(0,0,0,0)',
                    borderRadius: active ? 8 : 0,
                  },
                ]}
              >
                <MaterialIcons name={t.icon as any} size={moderateScale(22)} color={active ? (isDark ? '#63B3ED' : '#102C7E') : '#A0AEC0'} />
              </View>
              <Text style={[styles.tabLabel, { color: active ? (isDark ? '#63B3ED' : '#102C7E') : '#A0AEC0', fontFamily: active ? 'Outfit-Medium' : 'Outfit-Light' }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
};

export default DriverMain;

const getStyles = (isDark: boolean) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: isDark ? '#0A0A0F' : '#fff',
  },
  appBar: {
    marginTop: Platform.OS === 'ios' ? verticalScale(10) : verticalScale(20),
    height: verticalScale(56),
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: isDark ? '#2D2D3A' : '#EEE',
    paddingHorizontal: scale(12),
    backgroundColor: isDark ? '#0A0A0F' : '#fff',
  },
  appBarIcon: {
    padding: moderateScale(6),
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: moderateScale(18),
    fontFamily: 'Outfit-SemiBold',
    color: isDark ? '#F7FAFC' : '#2D3748',
  },
  rightActions: {
    width: scale(40),
    alignItems: 'flex-end',
  },
  iconCircle: {
    padding: moderateScale(8),
    borderRadius: moderateScale(20),
    backgroundColor: isDark ? 'rgba(139,92,246,0.1)' : 'rgba(16,44,126,0.06)',
  },
  content: {
    flex: 1,
    backgroundColor: isDark ? '#0A0A0F' : '#FFFFFF',
  },
  pageContainer: {
    flex: 1,
  },
  hiddenPage: {
    display: 'none',
  },
  bottomBar: {
    height: verticalScale(80),
    borderTopWidth: 1,
    borderTopColor: isDark ? '#2D2D3A' : 'rgba(0,0,0,0)',
    backgroundColor: isDark ? '#0A0A0F' : '#fff',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: verticalScale(12),
    paddingBottom: Platform.OS === 'ios' ? verticalScale(15) : verticalScale(20),
    shadowColor: isDark ? '#8B5CF6' : '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: isDark ? 0.1 : 0.07,
    shadowRadius: moderateScale(8),
    elevation: isDark ? 0 : 8,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: scale(80),
    fontFamily: 'Outfit-Regular',
  },
  iconWrap: {
    padding: moderateScale(8),
    borderRadius: moderateScale(12),
  },
  tabLabel: {
    marginTop: verticalScale(4),
    fontSize: moderateScale(11),
  },
});