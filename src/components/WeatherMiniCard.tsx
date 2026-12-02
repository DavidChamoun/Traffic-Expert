// src/components/WeatherMiniCard.tsx
import React, { useEffect, useState } from 'react';
import { useIsDark } from '../context/PreferencesContext';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getWeatherForLocation, WeatherData } from '../services/weatherService';
import {
  getDrivingRecommendations,
  getWeatherConditionInfo,
} from '../utils/weatherSafety';

interface WeatherMiniCardProps {
  latitude: number;
  longitude: number;
  onPress: () => void;
}

/**
 * Compact, unobtrusive temperature & conditions button positioned at top-left,
 * clear of the top-right My Location button and bottom-right Call button.
 * Never blocks the map or expert markers on loading or failure.
 */
const WeatherMiniCard: React.FC<WeatherMiniCardProps> = ({
  latitude,
  longitude,
  onPress,
}) => {
  const isDark = useIsDark();
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  const [weather, setWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getWeatherForLocation(latitude, longitude);
        if (mounted) setWeather(data);
      } catch {
        // Silently ignore: weather failure must never block the map or markers
      }
    })();
    return () => {
      mounted = false;
    };
  }, [latitude, longitude]);

  if (!weather) {
    return null;
  }

  const condition = getWeatherConditionInfo(weather.current.weatherCode);
  const topRec = getDrivingRecommendations({
    weatherCode: weather.current.weatherCode,
    temperatureC: weather.current.temperatureC,
    windSpeedKmh: weather.current.windSpeedKmh,
    visibilityMeters: weather.current.visibilityMeters,
    precipitationMm: weather.current.precipitationMm,
    precipitationProbability: weather.hourly[0]?.precipitationProbability,
  })[0];
  const hasAlert = topRec && topRec.severity !== 'low';

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <TouchableOpacity style={styles.pill} onPress={onPress} activeOpacity={0.85}>
        <MaterialCommunityIcons
          name={condition.icon as any}
          size={18}
          color={hasAlert ? '#DD6B20' : isDark ? '#63B3ED' : '#102C7E'}
        />
        <Text style={styles.temp}>{Math.round(weather.current.temperatureC)}°C</Text>
        <Text style={styles.dot}>•</Text>
        <Text style={styles.cond} numberOfLines={1}>
          {condition.label}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default WeatherMiniCard;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    wrapper: {
      position: 'absolute',
      top: 14,
      left: 14,
      right: 72, // Keep clear of top-right My Location button
      alignItems: 'flex-start',
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 38,
      paddingHorizontal: 12,
      borderRadius: 19,
      backgroundColor: isDark ? 'rgba(18,18,26,0.92)' : 'rgba(255,255,255,0.96)',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.14,
      shadowRadius: 5,
      elevation: 4,
      gap: 6,
      maxWidth: '100%',
    },
    temp: {
      fontSize: 13,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#1A202C',
    },
    dot: {
      fontSize: 12,
      color: isDark ? '#64748B' : '#A0AEC0',
    },
    cond: {
      fontSize: 12,
      fontFamily: 'Outfit-Medium',
      color: isDark ? '#CBD5E1' : '#4A5568',
      flexShrink: 1,
    },
  });
