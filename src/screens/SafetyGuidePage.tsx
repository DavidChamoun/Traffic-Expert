// src/screens/SafetyGuidePage.tsx
import React from 'react';
import { useIsDark } from '../context/PreferencesContext';
import { SafeAreaView, StyleSheet} from 'react-native';
import ScreenHeader from '../components/ScreenHeader';
import AdvicePage from './AdvicePage';

const SafetyGuidePage: React.FC = () => {
  const isDark = useIsDark();

  return (
    <SafeAreaView
      style={[
        styles.safe,
        { backgroundColor: isDark ? '#0A0A0F' : '#fff' },
      ]}
    >
      <ScreenHeader title="Safety Guide" />
      <AdvicePage />
    </SafeAreaView>
  );
};

export default SafetyGuidePage;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
});
