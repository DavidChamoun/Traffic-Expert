// App.tsx
import React from 'react';
import { StatusBar } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator.tsx';
import { PreferencesProvider, useIsDark } from './src/context/PreferencesContext';

const AppContent = () => {
  const isDark = useIsDark();

  return (
    <>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={isDark ? '#0A0A0F' : '#fff'}
      />
      <AppNavigator />
    </>
  );
};

const App = () => {
  return (
    <PreferencesProvider>
      <AppContent />
    </PreferencesProvider>
  );
};

export default App;
