import { BackHandler, ToastAndroid } from 'react-native';
import { useEffect, useRef } from 'react';
import { useIsFocused } from '@react-navigation/native';

const useDoubleBackExit = (enabled: boolean = true) => {
  const backPressCount = useRef(0);
  const isFocused = useIsFocused();

  useEffect(() => {
    if (!enabled || !isFocused) {
      backPressCount.current = 0;
      return;
    }

    const onBackPress = () => {
      if (backPressCount.current === 0) {
        backPressCount.current += 1;

        ToastAndroid.show('Press again to exit', ToastAndroid.SHORT);

        setTimeout(() => {
          backPressCount.current = 0;
        }, 2000); // reset after 2 seconds

        return true; // block default behavior
      }

      BackHandler.exitApp();
      return true;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );

    return () => subscription.remove();
  }, [enabled, isFocused]);
};

export default useDoubleBackExit;
