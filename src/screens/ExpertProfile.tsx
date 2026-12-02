// src/screens/ExpertProfile.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Switch,
  Alert,
  TouchableOpacity,
  SafeAreaView,
  ToastAndroid,
  Pressable,
  Modal,
  ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import firestore from '@react-native-firebase/firestore';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { getExpertSession, clearExpertSession } from '../session/session';
import { getCurrentLocation } from '../utils/location';
import { checkAndPrepareLocation, requestBatteryUnrestricted } from '../utils/permissions';
import { updateExpertLocation } from '../utils/firestoreService';
import { isTrackingActive, startTracking, stopTracking } from '../utils/backgroundLocationService';
import { makePhoneCall } from '../utils/phone';
import PreferencesSection from '../components/PreferencesSection';
import { useIsDark } from '../context/PreferencesContext';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ExpertProfileData {
  fullName: string;
  phoneNumber: string;
  licenseId: string;
  lastUpdated: string;
  authorizationStatus?: 'authorized' | 'suspended' | 'revoked';
  statusReason?: string;
}

const ExpertProfile: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [isAvailable, setIsAvailable] = useState<boolean>(false);
  const [expertInfo, setExpertInfo] = useState<ExpertProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [locationIsLoading, setLocationIsLoading] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [trackingEnabled, setTrackingEnabled] = useState(false);

  const isDark = useIsDark();

  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  const isRestricted = expertInfo?.authorizationStatus === 'suspended' || expertInfo?.authorizationStatus === 'revoked';
  const isRevoked = expertInfo?.authorizationStatus === 'revoked';

  // Automatically shut off availability and tracking when restricted
  useEffect(() => {
    if (isRestricted) {
      setIsAvailable(false);
      isTrackingActive().then((active) => {
        if (active) {
          stopTracking();
          setTrackingEnabled(false);
        }
      });
    }
  }, [isRestricted]);

  const updateLocation = async () => {
    if (isRestricted) return;

    setLocationIsLoading(true);

    const locationReady = await checkAndPrepareLocation();
    if (!locationReady) {
      console.error('Location permission is required.');
      setLocationIsLoading(false);
      return;
    }

    try {
      const location = await getCurrentLocation();
      const session = await getExpertSession();
      if (!session) return;

      await updateExpertLocation(
        session.expertId,
        location.latitude,
        location.longitude
      );
      ToastAndroid.show('Location updated', ToastAndroid.SHORT);
    } catch (error) {
      console.error('Failed to update location:', error);
      ToastAndroid.show('Failed to update location', ToastAndroid.SHORT);
    } finally {
      setLocationIsLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    let unsubscribeExpert: (() => void) | undefined;
    let unsubscribeVerified: (() => void) | undefined;

    const setupRealtimeListeners = async () => {
      try {
        setLoading(true);

        const session = await getExpertSession();
        if (!session || !isMounted) {
          setLoading(false);
          return;
        }

        // Real-time listener for expert account
        unsubscribeExpert = firestore()
          .collection('experts')
          .doc(session.expertId)
          .onSnapshot(
            async (expertSnap) => {
              if (!expertSnap || !expertSnap.exists || !isMounted) {
                setLoading(false);
                return;
              }

              const expertData = expertSnap.data() || {};
              setIsAvailable(Boolean(expertData.isAvailable));
              setTrackingEnabled(Boolean(expertData.isTrackingEnabled));

              const verifiedRef = expertData.verifiedRef;
              if (!verifiedRef) {
                setLoading(false);
                return;
              }

              // Cleanup previous verified listener if any
              if (unsubscribeVerified) {
                unsubscribeVerified();
              }

              // Real-time listener for syndicate verification record
              unsubscribeVerified = verifiedRef.onSnapshot(
                async (verifiedSnap: any) => {
                  if (!verifiedSnap || !verifiedSnap.exists || !isMounted) {
                    setLoading(false);
                    return;
                  }

                  const verifiedData = verifiedSnap.data() || {};
                  const status = verifiedData.authorizationStatus || expertData.authorizationStatus || 'authorized';
                  let reason = verifiedData.statusReason || expertData.statusReason || '';

                  // Fallback lookup from admin activity logs if reason was not saved directly
                  if ((status === 'suspended' || status === 'revoked') && !reason) {
                    try {
                      const logSnap = await firestore()
                        .collection('adminActivityLog')
                        .where('expertLicense', '==', verifiedSnap.id)
                        .get();

                      if (!logSnap.empty) {
                        const sortedLogs = logSnap.docs
                          .map((d: any) => d.data())
                          .sort((a: any, b: any) => {
                            const tA = a?.timestamp?.toMillis ? a.timestamp.toMillis() : 0;
                            const tB = b?.timestamp?.toMillis ? b.timestamp.toMillis() : 0;
                            return tB - tA;
                          });
                        const matchingLog = sortedLogs.find((l: any) => l?.reason?.trim());
                        reason = matchingLog?.reason?.trim() || '';
                      }
                    } catch (e) {
                      console.warn('Could not query adminActivityLog reason:', e);
                    }
                  }

                  if (isMounted) {
                    setExpertInfo({
                      fullName: verifiedData.fullName || 'Expert',
                      phoneNumber: verifiedData.phoneNumber || '',
                      licenseId: verifiedSnap.id,
                      lastUpdated: expertData.lastUpdated
                        ? expertData.lastUpdated.toDate().toDateString()
                        : '—',
                      authorizationStatus: status,
                      statusReason: reason,
                    });
                    setLoading(false);
                  }
                },
                (err: any) => {
                  console.error('Verified snapshot error:', err);
                  if (isMounted) setLoading(false);
                }
              );
            },
            (err: any) => {
              console.error('Expert snapshot error:', err);
              if (isMounted) setLoading(false);
            }
          );
      } catch (e) {
        console.error('Failed to setup expert profile listeners:', e);
        if (isMounted) setLoading(false);
      }
    };

    setupRealtimeListeners();

    return () => {
      isMounted = false;
      if (unsubscribeExpert) unsubscribeExpert();
      if (unsubscribeVerified) unsubscribeVerified();
    };
  }, []);

  const toggleAvailability = async (value: boolean) => {
    if (isRestricted) return;

    setIsAvailable(value);

    const session = await getExpertSession();
    if (!session) return;

    await firestore()
      .collection('experts')
      .doc(session.expertId)
      .update({
        isAvailable: value,
        lastUpdated: firestore.FieldValue.serverTimestamp(),
      });
    ToastAndroid.show('Status updated', ToastAndroid.SHORT);
  };

  const toggleTrackingLocation = async (value: boolean) => {
    if (isRestricted) return;

    if (value) {
      const locationReady = await checkAndPrepareLocation();
      if (!locationReady) {
        console.error('Location permission is required.');
        setLocationIsLoading(false);
        return;
      }
      await requestBatteryUnrestricted();
    }
    setTrackingEnabled(value);

    const session = await getExpertSession();
    if (!session) return;

    await firestore()
      .collection('experts')
      .doc(session.expertId)
      .update({
        isTrackingEnabled: value,
        lastUpdated: firestore.FieldValue.serverTimestamp(),
      });

    if (value) {
      await startTracking();
    } else {
      await stopTracking();
    }
  };

  const logout = async () => {
    setDialogVisible(false);
    await clearExpertSession();
    if (await isTrackingActive()) {
      await stopTracking();
    }

    ToastAndroid.show('Logged out successfully', ToastAndroid.LONG);

    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  const handleContactSupport = () => {
    Alert.alert(
      'Syndicate Support',
      `For inquiries regarding your account authorization status, please contact the Syndicate Administration.\n\nHotline: +961 76 132 529\nEmail: support@traffictroop.org`,
      [
        {
          text: 'Close',
          style: 'cancel',
        },
        {
          text: 'Call Hotline',
          onPress: () => makePhoneCall('+96176132529'),
        },
      ]
    );
  };

  const infoRows = React.useMemo(() => [
    { label: 'Full Name', value: expertInfo?.fullName, icon: 'person' },
    { label: 'Phone Number', value: expertInfo?.phoneNumber, icon: 'phone' },
    { label: 'Syndicate License Number', value: expertInfo?.licenseId, icon: 'badge' },
    { label: 'Last Updated', value: expertInfo?.lastUpdated, icon: 'calendar-today' },
  ], [expertInfo]);

  const adminReasonText = expertInfo?.statusReason?.trim() || '';

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, styles.loadingScreen]}>
        <ActivityIndicator size="large" color={isDark ? '#63B3ED' : '#102C7E'} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} scrollEnabled={!isRestricted}>
        {/* Profile Header */}
        <View style={styles.headerWrap}>
          <LinearGradient
            colors={['#102C7E', '#764BA2']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatar}
          >
            <MaterialIcons name="person" size={50} color="#fff" />
          </LinearGradient>

          <Text style={styles.name}>{expertInfo?.fullName}</Text>

          <View style={[styles.statusPill, { borderColor: isAvailable ? '#48BB78' : '#E53E3E' }]}>
            <View style={[styles.statusDot, { backgroundColor: isAvailable ? '#48BB78' : '#E53E3E' }]} />
            <Text style={[styles.statusText, { color: isAvailable ? '#48BB78' : '#E53E3E' }]}>
              {isAvailable ? 'Available for Calls' : 'Currently Busy'}
            </Text>
          </View>
        </View>

        {/* Availability Toggle */}
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.iconCircle}>
              <MaterialIcons name="phone" size={24} color={isDark ? '#63B3ED' : '#102C7E'} />
            </View>

            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={styles.cardTitle}>Availability Status</Text>
              <Text style={styles.cardSub}>Toggle your availability to receive calls</Text>
            </View>

            <Switch
              value={isAvailable}
              onValueChange={toggleAvailability}
              trackColor={{ true: '#48BB78', false: '#DDD' }}
              thumbColor="#fff"
              disabled={isRestricted}
            />
          </View>
        </View>

        {/* Expert Information */}
        <View style={styles.infoContainer}>
          <View style={styles.infoHeader}>
            <MaterialIcons name="info" size={20} color={isDark ? '#63B3ED' : '#102C7E'} />
            <Text style={styles.infoHeaderText}>  Expert Information</Text>
          </View>

          {infoRows.map((row, index) => (
            <View key={index} style={styles.infoItem}>
              <View style={styles.infoIconWrap}>
                <MaterialIcons name={row.icon} size={20} color={isDark ? '#63B3ED' : '#102C7E'} />
              </View>

              <View style={{ marginLeft: 16 }}>
                <Text style={styles.infoLabel}>{row.label}</Text>
                <Text style={styles.infoValue}>{row.value ?? '—'}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Tracking location */}
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.passwordIconCircle}>
              <MaterialCommunityIcons name="map-marker-check" size={20} color={isDark ? '#63B3ED' : '#102C7E'} />
            </View>

            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={styles.cardTitle}>Location Tracking</Text>
              <Text style={styles.cardSub}>
                Enable location tracking to keep your position updated in the background.
                Please make sure location services are turned on and allow unrestricted battery usage for reliable tracking.
              </Text>
            </View>

            <Switch
              value={trackingEnabled}
              onValueChange={toggleTrackingLocation}
              trackColor={{ true: '#48BB78', false: '#DDD' }}
              thumbColor="#fff"
              disabled={isRestricted}
            />
          </View>
        </View>

        {/* Update Expert Location */}
        <TouchableOpacity
          style={[
            styles.changePasswordCard,
            locationIsLoading && { opacity: 0.6 }
          ]}
          onPress={updateLocation}
          activeOpacity={0.8}
          disabled={locationIsLoading || isRestricted}
        >
          <View style={{ position: 'relative' }}>
            <View style={styles.row}>
              <View style={styles.passwordIconCircle}>
                <MaterialIcons name="location-pin" size={20} color={isDark ? '#63B3ED' : '#102C7E'} />
              </View>

              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={styles.cardTitle}>Update Location</Text>
                <Text style={styles.cardSub}>Update your current location</Text>
              </View>
            </View>

            {locationIsLoading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="small" color={isDark ? '#63B3ED' : '#102C7E'} />
              </View>
            )}
          </View>
        </TouchableOpacity>

        {/* Change Password Section */}
        <TouchableOpacity
          style={styles.changePasswordCard}
          onPress={() => navigation.navigate('ChangePassword')}
          activeOpacity={0.8}
          disabled={isRestricted}
        >
          <View style={styles.row}>
            <View style={styles.passwordIconCircle}>
              <MaterialIcons name="lock" size={20} color={isDark ? '#63B3ED' : '#102C7E'} />
            </View>

            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={styles.cardTitle}>Change Password</Text>
              <Text style={styles.cardSub}>Update your account password</Text>
            </View>

            <MaterialIcons name="chevron-right" size={24} color="#A0AEC0" />
          </View>
        </TouchableOpacity>

        {/* Expert Rules & Regulations Shortcut */}
        <TouchableOpacity
          style={styles.changePasswordCard}
          onPress={() => navigation.navigate('ExpertRules')}
          activeOpacity={0.8}
        >
          <View style={styles.row}>
            <View style={styles.passwordIconCircle}>
              <MaterialIcons name="gavel" size={20} color={isDark ? '#63B3ED' : '#102C7E'} />
            </View>

            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={styles.cardTitle}>Rules & Regulations</Text>
              <Text style={styles.cardSub}>View official syndicate guidelines & circulars</Text>
            </View>

            <MaterialIcons name="chevron-right" size={24} color="#A0AEC0" />
          </View>
        </TouchableOpacity>

        {/* Verification Badge */}
        <View style={[styles.verifWrap, {
          backgroundColor: isDark ? 'rgba(104,211,145,0.08)' : '#F0FFF4',
          borderColor: isDark ? 'rgba(104,211,145,0.3)' : '#48BB78'
        }]}>
          <View style={[styles.verifIconWrap, {
            backgroundColor: isDark ? 'rgba(104,211,145,0.15)' : 'rgba(72,187,120,0.1)'
          }]}>
            <MaterialIcons name="verified-user" size={24} color={isDark ? '#68D391' : '#48BB78'} />
          </View>
          <View style={{ marginLeft: 16, flex: 1 }}>
            <Text style={[styles.verifTitle, { color: isDark ? '#F7FAFC' : '#2D3748' }]}>
              Verified Expert
            </Text>
            <Text style={[styles.verifText, { color: isDark ? '#94A3B8' : '#718096' }]}>
              Your account is verified by Traffic Experts Syndicate. All information is certified and cannot be modified.
            </Text>
          </View>
        </View>

        {/* Preferences Section */}
        <PreferencesSection />

        {/* Normal Logout Button */}
        <TouchableOpacity
          style={[styles.logoutButton, {
            backgroundColor: isDark ? 'rgba(252,129,129,0.08)' : 'rgba(229,62,62,0.05)',
            borderColor: isDark ? 'rgba(252,129,129,0.3)' : '#FED7D7'
          }]}
          onPress={() => setDialogVisible(true)}
          activeOpacity={0.8}
        >
          <View style={styles.logoutButtonContent}>
            <MaterialIcons name="logout" size={24} color={isDark ? '#FC8181' : '#E53E3E'} />
            <Text style={[styles.logoutButtonText, { color: isDark ? '#FC8181' : '#E53E3E' }]}>
              Logout
            </Text>
          </View>
        </TouchableOpacity>

        <View style={{ height: 22 }} />
      </ScrollView>

      {/* Simple Overlay for Suspended / Revoked Expert Accounts */}
      {isRestricted && (
        <View style={styles.overlayContainer} pointerEvents="auto">
          <View style={styles.overlayCard}>
            <View style={[styles.statusBadge, isRevoked ? styles.statusBadgeRevoked : styles.statusBadgeSuspended]}>
              <MaterialIcons
                name={isRevoked ? 'block' : 'pause-circle-filled'}
                size={18}
                color={isRevoked ? '#EF4444' : '#F59E0B'}
              />
              <Text style={[styles.statusBadgeText, { color: isRevoked ? '#EF4444' : '#F59E0B' }]}>
                {isRevoked ? 'Account Revoked' : 'Account Suspended'}
              </Text>
            </View>

            <View style={styles.reasonBox}>
              <Text style={adminReasonText ? styles.reasonText : styles.reasonEmptyText}>
                { `"` + adminReasonText + `"` || 'No reason provided.'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.overlayLogoutButton}
              onPress={() => setDialogVisible(true)}
              activeOpacity={0.85}
            >
              <MaterialIcons name="logout" size={19} color="#FFFFFF" />
              <Text style={styles.overlayLogoutText}>Log Out</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.contactSupportWrapper}
              onPress={handleContactSupport}
              activeOpacity={0.7}
            >
              <MaterialIcons name="headset-mic" size={16} color={isDark ? '#93C5FD' : '#1D4ED8'} />
              <Text style={styles.contactSupportText}>Contact Support</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Logout Confirmation Dialog */}
      <Modal
        visible={dialogVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDialogVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Log Out</Text>
            <Text style={styles.dialogText}>
              Are you sure you want to log out of your expert account?
            </Text>

            <View style={styles.actions}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setDialogVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.confirmBtn} onPress={logout}>
                <MaterialIcons name="logout" size={18} color="#dd1919ff" />
                <Text style={styles.confirmBtnText}>Log Out</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default ExpertProfile;

const getStyles = (isDark: boolean) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: isDark ? '#0A0A0F' : '#fff',
  },
  container: {
    padding: 24,
    backgroundColor: isDark ? '#0A0A0F' : '#fff',
  },
  headerWrap: {
    alignItems: 'center',
    marginTop: 6,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 120,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: isDark ? '#8B5CF6' : '#102C7E',
    shadowOpacity: isDark ? 0.25 : 0.18,
    shadowRadius: 20,
    elevation: 8,
  },
  name: {
    fontSize: 26,
    color: isDark ? '#F7FAFC' : '#2D3748',
    marginTop: 18,
    fontFamily: 'Outfit-SemiBold',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 8,
  },
  statusText: {
    marginLeft: 8,
    fontWeight: '600',
    fontFamily: 'Outfit-Medium',
  },

  card: {
    marginTop: 32,
    padding: 20,
    borderRadius: 16,
    backgroundColor: isDark ? '#1A1A24' : '#fff',
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
    shadowColor: isDark ? '#8B5CF6' : '#000',
    shadowOpacity: isDark ? 0.1 : 0.05,
    shadowRadius: 10,
    elevation: isDark ? 0 : 3,
  },
  changePasswordCard: {
    marginTop: 16,
    padding: 20,
    borderRadius: 16,
    backgroundColor: isDark ? '#1A1A24' : '#fff',
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
    shadowColor: isDark ? '#8B5CF6' : '#000',
    shadowOpacity: isDark ? 0.1 : 0.05,
    shadowRadius: 10,
    elevation: isDark ? 0 : 3,
  },
  passwordIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: isDark ? 'rgba(10,10,15,0.5)' : 'rgba(255,255,255,0.1)',
    borderRadius: 16,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: isDark ? '#F7FAFC' : '#2D3748',
    fontFamily: 'Outfit-Medium',
  },
  cardSub: {
    marginTop: 4,
    color: isDark ? '#94A3B8' : '#718096',
    fontSize: 12,
    fontFamily: 'Outfit-Regular',
  },

  infoContainer: {
    marginTop: 24,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
    backgroundColor: isDark ? '#1A1A24' : '#fff',
    shadowColor: isDark ? '#8B5CF6' : '#000',
    shadowOpacity: isDark ? 0.1 : 0.05,
    shadowRadius: 10,
    elevation: isDark ? 0 : 2,
  },
  infoHeader: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoHeaderText: {
    fontSize: 18,
    fontWeight: '600',
    color: isDark ? '#F7FAFC' : '#2D3748',
    fontFamily: 'Outfit-Medium',
  },

  infoItem: {
    flexDirection: 'row',
    padding: 20,
    alignItems: 'flex-start',
  },
  infoIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    color: isDark ? '#94A3B8' : '#718096',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'Outfit-Medium',
  },
  infoValue: {
    marginTop: 4,
    color: isDark ? '#F7FAFC' : '#2D3748',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Outfit-Medium',
  },

  verifWrap: {
    marginTop: 24,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  verifIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifTitle: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Outfit-Medium',
  },
  verifText: {
    marginTop: 4,
    fontSize: 12,
    fontFamily: 'Outfit-Regular',
  },

  logoutButton: {
    marginTop: 32,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  logoutButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
    fontFamily: 'Outfit-Medium',
  },

  loadingScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: isDark ? '#0A0A0F' : '#fff',
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: isDark ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.3)',
  },
  dialog: {
    width: '85%',
    backgroundColor: isDark ? '#1A1A24' : '#fff',
    borderRadius: 16,
    padding: 24,
    elevation: 8,
    borderWidth: isDark ? 1 : 0,
    borderColor: isDark ? '#2D2D3A' : 'transparent',
  },
  dialogTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: isDark ? '#F7FAFC' : '#2D3748',
    fontFamily: 'Outfit-SemiBold',
    marginBottom: 8,
  },
  dialogText: {
    fontSize: 15,
    color: isDark ? '#94A3B8' : '#718096',
    lineHeight: 22,
    fontFamily: 'Outfit-Regular',
  },
  actions: {
    marginTop: 22,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
  },
  cancelBtnText: {
    color: isDark ? '#94A3B8' : '#718096',
    fontWeight: '600',
    fontFamily: 'Outfit-Medium',
  },
  confirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(221, 25, 25, 0.1)',
  },
  confirmBtnText: {
    color: '#dd1919ff',
    fontWeight: '600',
    fontFamily: 'Outfit-Medium',
  },

  /* ────────── Restricted Account Modern Overlay ────────── */
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: isDark ? 'rgba(10, 10, 16, 0.86)' : 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 99999,
    elevation: 25,
  },
  overlayCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: isDark ? '#1A1A24' : '#FFFFFF',
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: isDark ? 0.45 : 0.18,
    shadowRadius: 20,
    elevation: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    gap: 8,
    marginBottom: 18,
  },
  statusBadgeSuspended: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  statusBadgeRevoked: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  statusBadgeText: {
    fontSize: 14,
    fontFamily: 'Outfit-Bold',
  },
  reasonBox: {
    width: '100%',
    backgroundColor: isDark ? '#12121A' : '#F8FAFC',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
    marginBottom: 20,
  },
  reasonText: {
    fontSize: 14,
    color: isDark ? '#E2E8F0' : '#1E293B',
    fontFamily: 'Outfit-Regular',
    lineHeight: 21,
    textAlign: 'center',
  },
  reasonEmptyText: {
    fontSize: 13,
    color: isDark ? '#64748B' : '#94A3B8',
    fontFamily: 'Outfit-Regular',
    textAlign: 'center',
  },
  overlayLogoutButton: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  overlayLogoutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'Outfit-SemiBold',
  },
  contactSupportWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  contactSupportText: {
    fontSize: 14,
    color: isDark ? '#93C5FD' : '#1D4ED8',
    fontFamily: 'Outfit-Medium',
  },
});
