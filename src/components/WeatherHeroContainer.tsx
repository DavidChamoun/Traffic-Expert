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
  isDay?: boolean;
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

function getGradientColors(kind: WeatherVisualKind, isDay: boolean): string[] {
  if (!isDay) {
    switch (kind) {
      case 'clear':
        return ['#090D24', '#141E46', '#1E3A6D'];
      case 'cloudy':
        return ['#0F172A', '#1E293B', '#334155'];
      case 'fog':
        return ['#1E293B', '#334155', '#475569'];
      case 'storm':
        return ['#090D16', '#17153B', '#2E236C'];
      case 'snow':
        return ['#0F172A', '#1E3A8A', '#2563EB'];
      default:
        return ['#07132A', '#0F274D', '#1B3B6F'];
    }
  }

  switch (kind) {
    case 'clear':
      return ['#0B3B75', '#1565C0', '#2998E4'];
    case 'cloudy':
      return ['#1E3A5F', '#335C81', '#4E7A9E'];
    case 'fog':
      return ['#334155', '#475569', '#64748B'];
    case 'storm':
      return ['#0F172A', '#1E1B4B', '#312E81'];
    case 'snow':
      return ['#1E3A8A', '#2563EB', '#60A5FA'];
    default:
      return ['#0B1F44', '#163A70', '#24528A'];
  }
}

const FOREGROUND_PARTICLES = [
  { left: '7%', delay: 0.0, size: 1.05 },
  { left: '19%', delay: 0.28, size: 0.9 },
  { left: '32%', delay: 0.54, size: 1.15 },
  { left: '46%', delay: 0.14, size: 0.95 },
  { left: '61%', delay: 0.68, size: 1.1 },
  { left: '75%', delay: 0.38, size: 0.95 },
  { left: '89%', delay: 0.82, size: 1.05 },
];

const BACKGROUND_PARTICLES = [
  { left: '13%', delay: 0.42, size: 0.7 },
  { left: '26%', delay: 0.12, size: 0.65 },
  { left: '40%', delay: 0.76, size: 0.75 },
  { left: '54%', delay: 0.32, size: 0.7 },
  { left: '68%', delay: 0.9, size: 0.65 },
  { left: '82%', delay: 0.58, size: 0.75 },
];

const NIGHT_STARS = [
  { top: 18, left: '14%', size: 3, phase: 0 },
  { top: 42, left: '28%', size: 2, phase: 1 },
  { top: 24, left: '46%', size: 3, phase: 0 },
  { top: 64, left: '62%', size: 2, phase: 1 },
  { top: 22, left: '76%', size: 2.5, phase: 0 },
  { top: 58, left: '84%', size: 3, phase: 1 },
];

const WeatherHeroContainer: React.FC<WeatherHeroContainerProps> = ({
  weatherCode = 0,
  isDay = true,
  style,
  children,
}) => {
  const kind = useMemo(() => getWeatherVisualKind(weatherCode), [weatherCode]);
  const colors = useMemo(() => getGradientColors(kind, isDay), [kind, isDay]);

  const fastLoop = useRef(new Animated.Value(0)).current;
  const slowLoop = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const flashAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fastLoop.setValue(0);
    slowLoop.setValue(0);
    pulseAnim.setValue(0);
    flashAnim.setValue(0);

    const fastDuration =
      kind === 'rain' || kind === 'storm' ? 1200 : kind === 'snow' ? 3200 : 6500;
    const slowDuration =
      kind === 'rain' || kind === 'storm' ? 1900 : kind === 'snow' ? 4800 : 10500;

    const fastAnim = Animated.loop(
      Animated.timing(fastLoop, {
        toValue: 1,
        duration: fastDuration,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const slowAnim = Animated.loop(
      Animated.timing(slowLoop, {
        toValue: 1,
        duration: slowDuration,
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
          Animated.delay(2500),
          Animated.timing(flashAnim, {
            toValue: 0.36,
            duration: 85,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnim, {
            toValue: 0,
            duration: 160,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnim, {
            toValue: 0.24,
            duration: 70,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ])
      );
      flashLoop.start();
    }

    fastAnim.start();
    slowAnim.start();
    pulse.start();

    return () => {
      fastAnim.stop();
      slowAnim.stop();
      pulse.stop();
      flashLoop?.stop();
    };
  }, [kind, fastLoop, slowLoop, pulseAnim, flashAnim]);

  const sunScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.2],
  });
  const sunOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.56],
  });
  const rayRotate = slowLoop.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const driftFast = fastLoop.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [-24, 24, -24],
  });
  const driftSlow = slowLoop.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [28, -28, 28],
  });

  const starOpacityA = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.25, 0.9],
  });
  const starOpacityB = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 0.25],
  });

  const renderPrecipitation = (
    seeds: typeof FOREGROUND_PARTICLES,
    driver: Animated.Value,
    isForeground: boolean
  ) =>
    seeds.map((p, idx) => {
      const shifted = Animated.modulo(Animated.add(driver, p.delay), 1);
      const translateY = shifted.interpolate({
        inputRange: [0, 1],
        outputRange: [-30, 220],
      });

      if (kind === 'snow') {
        const swayX = shifted.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [-7, 7, -7],
        });
        const size = (isForeground ? 8 : 5) * p.size;
        return (
          <Animated.View
            key={`${isForeground ? 'fg' : 'bg'}-${idx}`}
            style={[
              styles.snowFlake,
              {
                left: p.left as any,
                width: size,
                height: size,
                borderRadius: size / 2,
                opacity: isForeground ? 0.8 : 0.42,
                transform: [{ translateY }, { translateX: swayX }],
              },
            ]}
          />
        );
      }

      // Raindrops are tilted 14deg clockwise (/), so match horizontal travel to -deltaY * tan(14deg) (~ -62px).
      const rainTranslateX = shifted.interpolate({
        inputRange: [0, 1],
        outputRange: [31, -31],
      });

      return (
        <Animated.View
          key={`${isForeground ? 'fg' : 'bg'}-${idx}`}
          style={[
            styles.rainDrop,
            {
              left: p.left as any,
              height: (isForeground ? 24 : 16) * p.size,
              opacity: isForeground ? 0.62 : 0.3,
              transform: [
                { translateX: rainTranslateX },
                { translateY },
                { rotate: '14deg' },
              ],
            },
          ]}
        />
      );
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
        {/* Night stars for clear or cloudy nights */}
        {!isDay && (kind === 'clear' || kind === 'cloudy') && (
          <>
            {NIGHT_STARS.map((s, idx) => (
              <Animated.View
                key={idx}
                style={[
                  styles.star,
                  {
                    top: s.top,
                    left: s.left as any,
                    width: s.size,
                    height: s.size,
                    borderRadius: s.size / 2,
                    opacity: s.phase === 0 ? starOpacityA : starOpacityB,
                  },
                ]}
              />
            ))}
          </>
        )}

        {/* Clear Day: pulsing sun + rotating rays */}
        {kind === 'clear' && isDay && (
          <>
            <Animated.View
              style={[
                styles.sunRays,
                { transform: [{ rotate: rayRotate }] },
              ]}
            />
            <Animated.View
              style={[
                styles.sunGlowOuter,
                { opacity: sunOpacity, transform: [{ scale: sunScale }] },
              ]}
            />
            <Animated.View
              style={[
                styles.sunGlowInner,
                { transform: [{ scale: sunScale }] },
              ]}
            />
          </>
        )}

        {/* Clear Night: soft glowing moon */}
        {kind === 'clear' && !isDay && (
          <>
            <Animated.View
              style={[
                styles.moonHalo,
                { opacity: sunOpacity, transform: [{ scale: sunScale }] },
              ]}
            />
            <View style={styles.moonBody} />
          </>
        )}

        {/* Cloudy / Fog: multi-layer drifting bands */}
        {(kind === 'cloudy' || kind === 'fog') && (
          <>
            <Animated.View
              style={[
                kind === 'fog' ? styles.fogBandTop : styles.cloudBlobOne,
                { transform: [{ translateX: driftSlow }] },
              ]}
            />
            <Animated.View
              style={[
                kind === 'fog' ? styles.fogBandMid : styles.cloudBlobTwo,
                { transform: [{ translateX: driftFast }] },
              ]}
            />
            <Animated.View
              style={[
                kind === 'fog' ? styles.fogBandBottom : styles.cloudBlobThree,
                { transform: [{ translateX: driftSlow }] },
              ]}
            />
          </>
        )}

        {/* 2-layer Parallax Rain / Storm / Snow */}
        {(kind === 'rain' || kind === 'storm' || kind === 'snow') && (
          <>
            {renderPrecipitation(BACKGROUND_PARTICLES, slowLoop, false)}
            {renderPrecipitation(FOREGROUND_PARTICLES, fastLoop, true)}
          </>
        )}

        {kind === 'storm' && (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: '#FFFFFF', opacity: flashAnim },
            ]}
          />
        )}
      </View>

      {/* Glassmorphic Specular Frosted Overlay */}
      <LinearGradient
        colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.06)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.glassOverlay}
      >
        {children}
      </LinearGradient>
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
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 6,
  },
  glassOverlay: {
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    borderRadius: 18,
  },
  sunRays: {
    position: 'absolute',
    top: -60,
    right: -50,
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 18,
    borderStyle: 'dashed',
    borderColor: 'rgba(253, 224, 71, 0.16)',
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
  moonHalo: {
    position: 'absolute',
    top: -26,
    right: -18,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(147, 197, 253, 0.25)',
  },
  moonBody: {
    position: 'absolute',
    top: 8,
    right: 16,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(226, 232, 240, 0.85)',
  },
  star: {
    position: 'absolute',
    backgroundColor: '#F8FAFC',
  },
  cloudBlobOne: {
    position: 'absolute',
    top: -16,
    right: 8,
    width: 145,
    height: 66,
    borderRadius: 33,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  cloudBlobTwo: {
    position: 'absolute',
    top: 34,
    left: 24,
    width: 120,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
  },
  cloudBlobThree: {
    position: 'absolute',
    bottom: -16,
    right: 30,
    width: 165,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  fogBandTop: {
    position: 'absolute',
    top: 18,
    left: -24,
    right: -24,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  fogBandMid: {
    position: 'absolute',
    top: 66,
    left: -24,
    right: -24,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  fogBandBottom: {
    position: 'absolute',
    bottom: 20,
    left: -24,
    right: -24,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  rainDrop: {
    position: 'absolute',
    top: 0,
    width: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(186, 230, 253, 0.85)',
  },
  snowFlake: {
    position: 'absolute',
    top: 0,
    backgroundColor: '#FFFFFF',
  },
});
