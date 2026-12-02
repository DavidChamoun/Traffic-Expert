// src/components/ScreenHeader.tsx
import React from 'react';
import { useIsDark } from '../context/PreferencesContext';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Dimensions,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');
const scale = (size: number) => (width / 375) * size;
const verticalScale = (size: number) => (height / 812) * size;
const moderateScale = (size: number, factor = 0.5) =>
  size + (scale(size) - size) * factor;

interface ScreenHeaderProps {
  title: string;
  rightElement?: React.ReactNode;
  onBackPress?: () => void;
}

const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  rightElement,
  onBackPress,
}) => {
  const navigation = useNavigation();
  const isDark = useIsDark();
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  return (
    <View style={styles.appBar}>
      <TouchableOpacity
        onPress={onBackPress || (() => navigation.goBack())}
        style={styles.appBarIcon}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <MaterialIcons
          name="arrow-back"
          size={moderateScale(22)}
          color={isDark ? '#F7FAFC' : '#2D3748'}
        />
      </TouchableOpacity>

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <View style={styles.rightActions}>{rightElement}</View>
    </View>
  );
};

export default ScreenHeader;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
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
  });
