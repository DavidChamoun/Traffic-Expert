// src/components/GradientButtons.tsx
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useIsDark } from '../context/PreferencesContext';

type Props = {
  text: string;
  onPress: () => void;
  style?: ViewStyle;
  icon?: string;
};

const GradientButton: React.FC<Props> = ({ text, onPress, style, icon }) => {
  const isDark = useIsDark();

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={style}>
      <LinearGradient
        colors={isDark ? ['#2B6CB0', '#3B82F6'] : ['#102C7E', '#3B5BDB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.row}>
          {icon ? <MaterialIcons name={icon} style={styles.icon} /> : null}
          <Text style={styles.text}>{text}</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
};

export default GradientButton;

const styles = StyleSheet.create({
  gradient: {
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
    fontFamily: 'Outfit-SemiBold',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 10,
    fontSize: 20,
    color: '#fff',
  },
});
