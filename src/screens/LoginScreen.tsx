// src/screens/LoginScreen.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  Pressable,
  Linking,
  Dimensions,
  useColorScheme,
  Platform,
  Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import GradientButton from '../components/GradientButtons';
import { makePhoneCall } from '../utils/phone';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Fontisto from 'react-native-vector-icons/Fontisto';
import { getExpertSession } from '../session/session';
import firestore from '@react-native-firebase/firestore';
import { requestBatteryUnrestricted } from '../utils/permissions';
import { isTrackingActive, startTracking } from '../utils/backgroundLocationService';
import useDoubleBackExit from '../utils/doubleBackService';


const { width, height } = Dimensions.get('window');

const scale = (size: number) => (width / 375) * size;
const verticalScale = (size: number) => (height / 812) * size;
const moderateScale = (size: number, factor = 0.5) => size + (scale(size) - size) * factor;

const responsiveSize = (size: number) => {
  const scale = width / 375;
  return Math.round(size * scale);
};

const responsiveVertical = (size: number) => {
  const scale = height / 812;
  return Math.round(size * scale);
};

const LoginScreen: React.FC = ({ navigation }: any) => {
  const [modalVisible, setModalVisible] = useState(false);

  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const styles = React.useMemo(() => getStyles(isDark), [isDark]);


  useEffect(() => {
    const checkAndRestartTracking = async () => {
      const session = await getExpertSession();
      if (!session?.expertId) {
        return;
      }

    

      try {
        const doc = await firestore()
          .collection('experts')
          .doc(session.expertId)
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
  }, []);




  const openExpertLogin = () => {
    setModalVisible(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Image
            source={require('../assets/Images/traffic_expert.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>TrafficExpert</Text>
          <Text style={styles.subtitle}>Lebanon</Text>
        </View>

        <View style={styles.spacingRegular} />

        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeTitle}>Welcome</Text>
          <Text style={styles.welcomeSub}>Choose your role to continue</Text>
        </View>

        <View style={styles.spacingRegular} />

        <View style={styles.actions}>
          <GradientButton
            text="I Need Help - Driver Access"
            onPress={() => navigation.navigate('DriverMain')}
            icon="map"
          />

          <View style={styles.spacingSmall} />

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={openExpertLogin}
            activeOpacity={0.8}
          >
            <MaterialIcons
              name="engineering"
              size={moderateScale(20)}
              color={isDark ? '#E2E8F0' : '#102C7E'}
              style={{ marginRight: 8 }}
            />
            <Text style={styles.secondaryBtnText}>Expert Login</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.spacingMedium} />

        <View style={styles.dividerRow}>
          <View style={styles.line} />
          <Text style={styles.orText}>or</Text>
          <View style={styles.line} />
        </View>

        <View style={styles.spacingMedium} />

        <View style={styles.emergencyBox}>
          <Text style={styles.emergencyTitle}>Emergency Access</Text>
          <View style={styles.spacingSmall} />
          <View style={styles.emergencyRow}>
            {[
              { label: 'Police', number: '112', icon: 'local-police', design: 'MaterialIcons' },
              { label: 'Civil Defense', number: '125', icon: 'fire-extinguisher', design: 'MaterialIcons' },
              { label: 'Red Cross', number: '140', icon: 'first-aid-alt', design: 'Fontisto' },
            ].map(item => (
              <View key={item.number} style={styles.emItem}>
                <Pressable
                  style={styles.emCircle}
                  onPress={() => makePhoneCall(item.number)}
                >

                  {item.design === 'MaterialIcons' ? (
                    <MaterialIcons name={item.icon} style={styles.emIcon} />
                  ) : (
                    <Fontisto name={item.icon} style={styles.emIcon} />
                  )}

                </Pressable>

                <View style={styles.spacingTiny} />
                <Text style={styles.emLabel}>{item.label}</Text>
                <Text style={styles.emNumber}>{item.number}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Expert modal */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setModalVisible(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setModalVisible(false)}
          >
            <Pressable
              style={styles.modalContent}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.handle} />

              <View style={styles.modalHeader}>
                {/* <MaterialIcons name="verified-user" size={moderateScale(32)} color="#102C7E" /> */}
                <Text style={styles.modalTitle}>Expert Verification</Text>
                <Text style={styles.modalSubtitle}>Choose your verification method</Text>
              </View>

              <View style={styles.spacingRegular} />

              <TouchableOpacity
                style={styles.optionCard}
                onPress={() => {
                  setModalVisible(false);
                  navigation.navigate('ExpertLogin');
                }}
                activeOpacity={0.7}
              >
                <View style={styles.optionIconWrap}>
                  <MaterialIcons name="login" size={moderateScale(24)} color={isDark ? '#002fbdff' : '#102C7E'} />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionTitle}>Existing Expert</Text>
                  <Text style={styles.optionDesc}>Login to your account</Text>
                </View>
                <MaterialIcons name="chevron-right" size={moderateScale(24)} color="#CBD5E0" />
              </TouchableOpacity>

              <View style={styles.spacingSmall} />

              <TouchableOpacity
                style={styles.optionCard}
                onPress={() => {
                  setModalVisible(false);
                  navigation.navigate('ExpertRegister');
                }}
                activeOpacity={0.7}
              >
                <View style={styles.optionIconWrap}>
                  <MaterialIcons name="person-add" size={moderateScale(24)} color={isDark ? '#002fbdff' : '#102C7E'} />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionTitle}>New Expert</Text>
                  <Text style={styles.optionDesc}>Register and verify membership</Text>
                </View>
                <MaterialIcons name="chevron-right" size={moderateScale(24)} color="#CBD5E0" />
              </TouchableOpacity>

              <View style={styles.spacingRegular} />

              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.cancelButton}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
};

export default LoginScreen;



const getStyles = (isDark: boolean) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: isDark ? '#0A0A0F' : '#fff'
  },
  container: {
    padding: responsiveSize(24),
    minHeight: height * 0.9,
    backgroundColor: isDark ? '#0A0A0F' : '#fff',
  },
  header: {
    alignItems: 'center',
    marginTop: responsiveVertical(12),
  },
  logo: {
    width: responsiveSize(68),
    height: responsiveSize(68),
    marginBottom: responsiveVertical(8),
  },
  title: {
    fontSize: responsiveSize(32),
    color: isDark ? '#F7FAFC' : '#2D3748',
    textAlign: 'center',
    fontFamily: 'Outfit-SemiBold',
  },
  subtitle: {
    fontSize: responsiveSize(16),
    color: isDark ? '#94A3B8' : '#718096',
    marginTop: responsiveVertical(8),
    fontFamily: 'Outfit-Medium',
    textAlign: 'center',
  },

  welcomeSection: {
    alignItems: 'center'
  },
  welcomeTitle: {
    fontSize: responsiveSize(28),
    color: isDark ? '#F7FAFC' : '#2D3748',
    fontFamily: 'Outfit-SemiBold',
    textAlign: 'center',
  },
  welcomeSub: {
    fontSize: responsiveSize(16),
    color: isDark ? '#94A3B8' : '#718096',
    marginTop: responsiveVertical(8),
    textAlign: 'center',
    fontFamily: 'Outfit-Regular',
  },

  // Spacing utilities
  spacingTiny: {
    height: responsiveVertical(8)
  },
  spacingSmall: {
    height: responsiveVertical(16)
  },
  spacingRegular: {
    height: responsiveVertical(24)
  },
  spacingMedium: {
    height: responsiveVertical(40)
  },
  spacingLarge: {
    height: responsiveVertical(60)
  },
  spacingXLarge: {
    height: responsiveVertical(80)
  },

  actions: {
    marginTop: 0,
    width: '100%',
  },

  secondaryBtn: {
    width: '100%',
    height: responsiveVertical(54),
    borderRadius: responsiveSize(16),
    backgroundColor: isDark ? '#1A1A24' : '#F8FAFC',
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#CBD5E1',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: responsiveSize(16),
    fontFamily: 'Outfit-Medium',
    fontWeight: '600',
    color: isDark ? '#E2E8F0' : '#102C7E',
    textAlign: 'center',
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: isDark ? '#2D2D3A' : '#E2E8F0'
  },
  orText: {
    marginHorizontal: responsiveSize(16),
    color: isDark ? '#94A3B8' : '#718096',
    fontFamily: 'Outfit-Regular',
    fontSize: responsiveSize(14),
  },

  emergencyBox: {
    padding: responsiveSize(16),
    borderRadius: responsiveSize(12),
    backgroundColor: isDark ? 'rgba(229,62,62,0.08)' : '#FFF5F5',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(229,62,62,0.3)' : '#ffa4a4ff',
    width: '100%',
  },
  emergencyTitle: {
    color: isDark ? '#FC8181' : '#718096',
    fontWeight: '500',
    fontSize: responsiveSize(14),
    fontFamily: 'Outfit-Medium',
    textAlign: 'center',
  },
  emergencyRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
  },
  emItem: {
    alignItems: 'center',
    marginVertical: responsiveVertical(4),
    minWidth: responsiveSize(80),
  },
  emCircle: {
    width: responsiveSize(50),
    height: responsiveSize(50),
    borderRadius: responsiveSize(25),
    backgroundColor: isDark ? '#1A1A24' : '#fff',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(229,62,62,0.4)' : '#ffa4a4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emIcon: {
    fontSize: responsiveSize(20),
    color: isDark ? '#FC8181' : '#E53E3E',
  },
  emLabel: {
    color: isDark ? '#A0AEC0' : '#4A5568',
    fontSize: responsiveSize(10),
    marginTop: responsiveVertical(8),
    fontWeight: '500',
    textAlign: 'center',
    fontFamily: 'Outfit-Regular',
  },
  emNumber: {
    color: isDark ? '#FC8181' : '#E53E3E',
    fontWeight: '800',
    fontSize: responsiveSize(12),
    textAlign: 'center',
    fontFamily: 'Outfit-Medium',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.7)' : 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: isDark ? '#1A1A24' : '#F7FAFC',
    borderTopLeftRadius: moderateScale(24),
    borderTopRightRadius: moderateScale(24),
    padding: scale(24),
    paddingBottom: Platform.OS === 'ios' ? verticalScale(40) : verticalScale(24),
  },
  handle: {
    width: scale(40),
    height: verticalScale(4),
    backgroundColor: isDark ? '#4A5568' : '#CBD5E0',
    borderRadius: moderateScale(2),
    alignSelf: 'center',
    marginBottom: verticalScale(20),
  },
  modalHeader: {
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: moderateScale(22),
    color: isDark ? '#F7FAFC' : '#2D3748',
    marginTop: verticalScale(12),
    letterSpacing: -0.3,
    fontFamily: 'Outfit-SemiBold',
  },
  modalSubtitle: {
    fontSize: moderateScale(14),
    color: isDark ? '#94A3B8' : '#718096',
    marginTop: verticalScale(6),
    letterSpacing: 0.2,
    fontFamily: 'Outfit-Regular',
  },
  optionCard: {
    backgroundColor: isDark ? '#0A0A0F' : '#FFFFFF',
    borderRadius: moderateScale(16),
    padding: scale(16),
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: isDark ? '#8B5CF6' : '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: isDark ? 0.1 : 0.04,
    shadowRadius: moderateScale(4),
    elevation: isDark ? 0 : 2,
  },
  optionIconWrap: {
    width: moderateScale(48),
    height: moderateScale(48),
    borderRadius: moderateScale(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionContent: {
    flex: 1,
    marginLeft: scale(12),
  },
  optionTitle: {
    fontSize: moderateScale(16),
    fontWeight: '600',
    color: isDark ? '#F7FAFC' : '#2D3748',
    letterSpacing: 0.2,
    fontFamily: 'Outfit-SemiBold',
  },
  optionDesc: {
    fontSize: moderateScale(12),
    color: isDark ? '#94A3B8' : '#718096',
    marginTop: verticalScale(2),
    letterSpacing: 0.2,
    fontFamily: 'Outfit-Light',
  },
  cancelButton: {
    padding: scale(16),
    alignItems: 'center',
  },
  cancelText: {
    color: isDark ? '#94A3B8' : '#718096',
    fontSize: moderateScale(15),
    fontWeight: '600',
    letterSpacing: 0.3,
    fontFamily: 'Outfit-SemiBold',
  },
});
