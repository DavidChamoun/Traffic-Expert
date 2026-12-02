// src/components/StateView.tsx
import React from 'react';
import { useIsDark } from '../context/PreferencesContext';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

interface StateViewProps {
  type: 'loading' | 'empty' | 'error';
  title?: string;
  message?: string;
  icon?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

const StateView: React.FC<StateViewProps> = ({
  type,
  title,
  message,
  icon,
  onRetry,
  retryLabel = 'Try Again',
}) => {
  const isDark = useIsDark();
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  if (type === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={isDark ? '#4C6EF5' : '#102C7E'} />
        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>
    );
  }

  const defaultIcon = type === 'error' ? 'cloud-off' : 'inbox';
  const defaultTitle =
    type === 'error' ? 'Unable to load data' : 'Nothing here yet';

  return (
    <View style={styles.center}>
      <View style={styles.iconWrap}>
        <MaterialIcons
          name={(icon || defaultIcon) as any}
          size={36}
          color={type === 'error' ? '#E53E3E' : isDark ? '#94A3B8' : '#718096'}
        />
      </View>
      <Text style={styles.title}>{title || defaultTitle}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {onRetry ? (
        <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.85}>
          <Text style={styles.retryText}>{retryLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export default StateView;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    iconWrap: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: isDark ? '#1A1A24' : '#F1F5F9',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    title: {
      fontSize: 17,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#2D3748',
      textAlign: 'center',
    },
    message: {
      fontSize: 13,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#718096',
      textAlign: 'center',
      marginTop: 6,
      lineHeight: 19,
    },
    retryBtn: {
      marginTop: 18,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: isDark ? '#2B6CB0' : '#102C7E',
    },
    retryText: {
      color: '#fff',
      fontSize: 14,
      fontFamily: 'Outfit-SemiBold',
    },
  });
