// src/components/WeatherHeroContainer.tsx
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

type WeatherVisualKind =
  | 'clear'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'storm'
  | 'snow';

interface WeatherHeroContainerProps {
  weatherCode?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

function getWeatherVisualKind(code: number): WeatherVisualKind {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2 || code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 95 && code <= 99) return 'storm';
  if ([56, 57, 66, 67, 71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  return 'rain';
}

const GRADIENTS: Record<WeatherVisualKind, string[]> = {
  clear: ['#0B3B75', '#1565C0', '#2998E4'],
  cloudy: ['#1E3A5F', '#335C81', '#4E7A9E'],
  fog: ['#334155', '#475569', '#64748B'],
  rain: ['#0B1F44', '#163A70', '#24528A'],
  storm: ['#0F172A', '#1E1B4B', '#312E81'],
  snow: ['#1E3A8A', '#2563EB', '#60A5FA'],
};

const PARTICLE_SEEDS = [
  { left: '8%', delay: 0, size: 1 },
  { left: '20%', delay: 0.25, size: 0.85 },
  { left: '34%', delay: 0.5, size: 1.1 },
  { left: '48%', delay: 0.15, size: 0.9 },
  { left: '62%', delay: 0.65, size: 1.05 },
  { left: '76%', delay: 0.35, size: 0.9 },
  { left: '88%', delay: 0.8, size: 1 },
];

const WeatherHeroContainer: React.FC<WeatherHeroContainerProps> = ({
  weatherCode = 0,
  style,
  children,
}) => {
  const kind = useMemo(() => getWeatherVisualKind(weatherCode), [weatherCode]);
  const colors = GRADIENTS[kind];

  const loopAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const flashAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loopAnim.setValue(0);
    pulseAnim.setValue(0);
    flashAnim.setValue(0);

    const loop = Animated.loop(
      Animated.timing(loopAnim, {
        toValue: 1,
        duration: kind === 'rain' || kind === 'storm' ? 1400 : kind === 'snow' ? 3600 : 7000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    let flashLoop: Animated.CompositeAnimation | null = null;
    if (kind === 'storm') {
      flashLoop = Animated.loop(
        Animated.sequence([
          Animated.delay(2600),
          Animated.timing(flashAnim, {
            toValue: 0.35,
            duration: 90,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnim, {
            toValue: 0,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnim, {
            toValue: 0.22,
            duration: 70,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnim, {
            toValue: 0,
            duration: 320,
            useNativeDriver: true,
          }),
        ])
      );
      flashLoop.start();
    }

    loop.start();
    pulse.start();

    return () => {
      loop.stop();
      pulse.stop();
      flashLoop?.stop();
    };
  }, [kind, loopAnim, pulseAnim, flashAnim]);

  const sunScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.18],
  });
  const sunOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.32, 0.58],
  });

  const driftX = loopAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-30, 30],
  });

  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.outer, style]}
    >
      {/* Animated Weather Background Layer */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {kind === 'clear' && (
          <>
            <Animated.View
              style={[
                styles.sunGlowOuter,
                {
                  opacity: sunOpacity,
                  transform: [{ scale: sunScale }],
                },
              ]}
            />
            <Animated.View
              style={[
                styles.sunGlowInner,
                {
                  transform: [{ scale: sunScale }],
                },
              ]}
            />
          </>
        )}

        {(kind === 'cloudy' || kind === 'fog') && (
          <>
            <Animated.View
              style={[
                kind === 'fog' ? styles.fogBandTop : styles.cloudBlobOne,
                { transform: [{ translateX: driftX }] },
              ]}
            />
            <Animated.View
              style={[
                kind === 'fog' ? styles.fogBandBottom : styles.cloudBlobTwo,
                {
                  transform: [
                    {
                      translateX: Animated.multiply(driftX, -1),
                    },
                  ],
                },
              ]}
            />
          </>
        )}

        {(kind === 'rain' || kind === 'storm') &&
          PARTICLE_SEEDS.map((p, idx) => {
            const shifted = Animated.modulo(
              Animated.add(loopAnim, p.delay),
              1
            );
            const translateY = shifted.interpolate({
              inputRange: [0, 1],
              outputRange: [-30, 210],
            });
            return (
              <Animated.View
                key={idx}
                style={[
                  styles.rainDrop,
                  {
                    left: p.left as any,
                    height: 22 * p.size,
                    transform: [{ translateY }, { rotate: '14deg' }],
                  },
                ]}
              />
            );
          })}

        {kind === 'snow' &&
          PARTICLE_SEEDS.map((p, idx) => {
            const shifted = Animated.modulo(
              Animated.add(loopAnim, p.delay),
              1
            );
            const translateY = shifted.interpolate({
              inputRange: [0, 1],
              outputRange: [-20, 210],
            });
            const swayX = shifted.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [-6, 8, -6],
            });
            return (
              <Animated.View
                key={idx}
                style={[
                  styles.snowFlake,
                  {
                    left: p.left as any,
                    width: 8 * p.size,
                    height: 8 * p.size,
                    borderRadius: 4 * p.size,
                    transform: [{ translateY }, { translateX: swayX }],
                  },
                ]}
              />
            );
          })}

        {kind === 'storm' && (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: '#FFFFFF', opacity: flashAnim },
            ]}
          />
        )}
      </View>

      {/* Glassmorphic Frosted Overlay */}
      <View style={styles.glassOverlay}>{children}</View>
    </LinearGradient>
  );
};

export default WeatherHeroContainer;

const styles = StyleSheet.create({
  outer: {
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
  },
  glassOverlay: {
    padding: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderRadius: 18,
  },
  sunGlowOuter: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(253, 224, 71, 0.35)',
  },
  sunGlowInner: {
    position: 'absolute',
    top: -12,
    right: -4,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(254, 240, 138, 0.35)',
  },
  cloudBlobOne: {
    position: 'absolute',
    top: -18,
    right: 12,
    width: 140,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  cloudBlobTwo: {
    position: 'absolute',
    bottom: -16,
    left: 20,
    width: 160,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  fogBandTop: {
    position: 'absolute',
    top: 22,
    left: -20,
    right: -20,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  fogBandBottom: {
    position: 'absolute',
    bottom: 24,
    left: -20,
    right: -20,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
  },
  rainDrop: {
    position: 'absolute',
    top: 0,
    width: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(186, 230, 253, 0.55)',
  },
  snowFlake: {
    position: 'absolute',
    top: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
});
