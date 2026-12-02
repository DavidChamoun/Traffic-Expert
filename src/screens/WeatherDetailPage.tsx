// src/screens/WeatherDetailPage.tsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Linking,
  RefreshControl,
  useColorScheme,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { RouteProp, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import ScreenHeader from '../components/ScreenHeader';
import StateView from '../components/StateView';
import {
  DEFAULT_WEATHER_COORDS,
  getLastKnownCoords,
  getWeatherForLocation,
  WeatherData,
} from '../services/weatherService';
import { getCurrentLocation } from '../utils/location';
import {
  getDrivingRecommendations,
  getWeatherConditionInfo,
  SafetySeverity,
} from '../utils/weatherSafety';

type WeatherRoute = RouteProp<RootStackParamList, 'WeatherDetail'>;

const WeatherDetailPage: React.FC = () => {
  const route = useRoute<WeatherRoute>();
  const isDark = useColorScheme() === 'dark';
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = useCallback(
    async (forceRefresh = false) => {
      try {
        setError(null);
        let lat = route.params?.latitude;
        let lon = route.params?.longitude;

        if (lat == null || lon == null) {
          const cachedCoords = await getLastKnownCoords();
          if (cachedCoords) {
            lat = cachedCoords.latitude;
            lon = cachedCoords.longitude;
          } else {
            try {
              const loc = await Promise.race([
                getCurrentLocation(),
                new Promise<never>((_, reject) =>
                  setTimeout(() => reject(new Error('Location timeout')), 6000)
                ),
              ]);
              lat = loc.latitude;
              lon = loc.longitude;
            } catch {
              lat = DEFAULT_WEATHER_COORDS.latitude;
              lon = DEFAULT_WEATHER_COORDS.longitude;
            }
          }
        }

        const data = await getWeatherForLocation(lat, lon, { forceRefresh });
        setWeather(data);
      } catch (err) {
        console.warn('Weather load failed:', err);
        setError('Could not retrieve weather data. Please check your connection and location.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [route.params?.latitude, route.params?.longitude]
  );

  useEffect(() => {
    loadWeather(false);
  }, [loadWeather]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadWeather(true);
  };

  const formatHour = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDay = (dateStr: string, index: number) => {
    if (index === 0) return 'Today';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const getSeverityColors = (severity: SafetySeverity) => {
    if (severity === 'high') {
      return {
        bg: isDark ? 'rgba(229,62,62,0.14)' : '#FFF5F5',
        border: isDark ? 'rgba(229,62,62,0.4)' : '#FEB2B2',
        accent: '#E53E3E',
      };
    }
    if (severity === 'moderate') {
      return {
        bg: isDark ? 'rgba(237,137,54,0.14)' : '#FFFAF0',
        border: isDark ? 'rgba(237,137,54,0.4)' : '#FBD38D',
        accent: '#DD6B20',
      };
    }
    return {
      bg: isDark ? 'rgba(72,187,120,0.12)' : '#F0FFF4',
      border: isDark ? 'rgba(72,187,120,0.35)' : '#9AE6B4',
      accent: '#38A169',
    };
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader
        title="Weather & Road Safety"
        rightElement={
          <TouchableOpacity
            onPress={handleRefresh}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialIcons
              name="refresh"
              size={22}
              color={isDark ? '#F7FAFC' : '#2D3748'}
            />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <StateView type="loading" message="Fetching local weather conditions..." />
      ) : error && !weather ? (
        <StateView
          type="error"
          title="Weather Unavailable"
          message={error}
          onRetry={() => {
            setLoading(true);
            loadWeather(true);
          }}
        />
      ) : weather ? (
        <ScrollView
          contentContainerStyle={styles.container}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {weather.isStale && (
            <View style={styles.offlineBanner}>
              <MaterialIcons name="cloud-off" size={16} color="#DD6B20" />
              <Text style={styles.offlineText}>
                Showing cached weather data (offline or connection issue).
              </Text>
            </View>
          )}

          {/* Current Weather Hero Card */}
          <LinearGradient
            colors={isDark ? ['#102C7E', '#3B2667'] : ['#102C7E', '#4C6EF5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroTop}>
              <View>
                <Text style={styles.heroTemp}>
                  {Math.round(weather.current.temperatureC)}°C
                </Text>
                <Text style={styles.heroCond}>
                  {getWeatherConditionInfo(weather.current.weatherCode).label}
                </Text>
                <Text style={styles.heroFeels}>
                  Feels like {Math.round(weather.current.apparentTemperatureC)}°C
                </Text>
              </View>
              <MaterialCommunityIcons
                name={getWeatherConditionInfo(weather.current.weatherCode).icon as any}
                size={64}
                color="#fff"
              />
            </View>

            <View style={styles.metricsRow}>
              <View style={styles.metricBox}>
                <MaterialCommunityIcons name="weather-windy" size={18} color="#E2E8F0" />
                <Text style={styles.metricValue}>
                  {Math.round(weather.current.windSpeedKmh)} km/h
                </Text>
                <Text style={styles.metricLabel}>Wind</Text>
              </View>

              <View style={styles.metricBox}>
                <MaterialIcons name="visibility" size={18} color="#E2E8F0" />
                <Text style={styles.metricValue}>
                  {(weather.current.visibilityMeters / 1000).toFixed(1)} km
                </Text>
                <Text style={styles.metricLabel}>Visibility</Text>
              </View>

              <View style={styles.metricBox}>
                <MaterialCommunityIcons name="water-percent" size={18} color="#E2E8F0" />
                <Text style={styles.metricValue}>
                  {weather.hourly[0]?.precipitationProbability ?? 0}%
                </Text>
                <Text style={styles.metricLabel}>Precip. Prob.</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Dynamic Driving Safety Recommendations */}
          <Text style={styles.sectionTitle}>Driving Safety Recommendations</Text>
          <Text style={styles.disclaimerText}>
            Precautionary advice based on current weather forecasts, not confirmed road conditions.
          </Text>

          {getDrivingRecommendations({
            weatherCode: weather.current.weatherCode,
            temperatureC: weather.current.temperatureC,
            windSpeedKmh: weather.current.windSpeedKmh,
            visibilityMeters: weather.current.visibilityMeters,
            precipitationMm: weather.current.precipitationMm,
            precipitationProbability: weather.hourly[0]?.precipitationProbability,
          }).map(rec => {
            const c = getSeverityColors(rec.severity);
            return (
              <View
                key={rec.id}
                style={[styles.recCard, { backgroundColor: c.bg, borderColor: c.border }]}
              >
                <MaterialCommunityIcons
                  name={rec.icon as any}
                  size={24}
                  color={c.accent}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.recTitle, { color: c.accent }]}>{rec.title}</Text>
                  <Text style={styles.recAdvice}>{rec.advice}</Text>
                </View>
              </View>
            );
          })}

          {/* Hourly Forecast */}
          <Text style={[styles.sectionTitle, { marginTop: 22 }]}>Hourly Forecast</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.hourlyScroll}
          >
            {weather.hourly.slice(0, 12).map(h => {
              const info = getWeatherConditionInfo(h.weatherCode);
              return (
                <View key={h.time} style={styles.hourlyCard}>
                  <Text style={styles.hourlyTime}>{formatHour(h.time)}</Text>
                  <MaterialCommunityIcons
                    name={info.icon as any}
                    size={24}
                    color={isDark ? '#63B3ED' : '#102C7E'}
                    style={{ marginVertical: 6 }}
                  />
                  <Text style={styles.hourlyTemp}>{Math.round(h.temperatureC)}°</Text>
                  <Text style={styles.hourlyPop}>{h.precipitationProbability}%</Text>
                </View>
              );
            })}
          </ScrollView>

          {/* Daily Forecast */}
          <Text style={[styles.sectionTitle, { marginTop: 22 }]}>7-Day Forecast</Text>
          <View style={styles.dailyCard}>
            {weather.daily.map((d, idx) => {
              const info = getWeatherConditionInfo(d.weatherCode);
              return (
                <View
                  key={d.date}
                  style={[
                    styles.dailyRow,
                    idx === weather.daily.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <Text style={styles.dailyDate}>{formatDay(d.date, idx)}</Text>
                  <View style={styles.dailyMid}>
                    <MaterialCommunityIcons
                      name={info.icon as any}
                      size={20}
                      color={isDark ? '#63B3ED' : '#102C7E'}
                    />
                    <Text style={styles.dailyPop}>{d.precipitationProbabilityMax}%</Text>
                  </View>
                  <Text style={styles.dailyTemp}>
                    {Math.round(d.tempMinC)}° / {Math.round(d.tempMaxC)}°
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Open-Meteo CC BY 4.0 Attribution */}
          <TouchableOpacity
            style={styles.attributionWrap}
            onPress={() => Linking.openURL('https://open-meteo.com/')}
          >
            <Text style={styles.attributionText}>
              Weather data by Open-Meteo.com (CC BY 4.0)
            </Text>
          </TouchableOpacity>
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
};

export default WeatherDetailPage;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: isDark ? '#0A0A0F' : '#F8FAFC',
    },
    container: {
      padding: 16,
      paddingBottom: 32,
    },
    offlineBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? 'rgba(237,137,54,0.14)' : '#FFFAF0',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(237,137,54,0.35)' : '#FBD38D',
      padding: 10,
      borderRadius: 10,
      marginBottom: 12,
      gap: 8,
    },
    offlineText: {
      fontSize: 12,
      fontFamily: 'Outfit-Medium',
      color: '#DD6B20',
      flex: 1,
    },
    heroCard: {
      borderRadius: 18,
      padding: 20,
      marginBottom: 20,
      shadowColor: '#102C7E',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.2,
      shadowRadius: 10,
      elevation: 6,
    },
    heroTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    heroTemp: {
      fontSize: 44,
      fontFamily: 'Outfit-Bold',
      color: '#fff',
    },
    heroCond: {
      fontSize: 18,
      fontFamily: 'Outfit-SemiBold',
      color: '#F7FAFC',
    },
    heroFeels: {
      fontSize: 13,
      fontFamily: 'Outfit-Regular',
      color: 'rgba(255,255,255,0.8)',
      marginTop: 2,
    },
    metricsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 18,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: 'rgba(255,255,255,0.18)',
    },
    metricBox: {
      alignItems: 'center',
      flex: 1,
    },
    metricValue: {
      fontSize: 14,
      fontFamily: 'Outfit-SemiBold',
      color: '#fff',
      marginTop: 4,
    },
    metricLabel: {
      fontSize: 11,
      fontFamily: 'Outfit-Regular',
      color: 'rgba(255,255,255,0.75)',
    },
    sectionTitle: {
      fontSize: 17,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#1A202C',
    },
    disclaimerText: {
      fontSize: 12,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#718096',
      marginTop: 3,
      marginBottom: 10,
    },
    recCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      padding: 14,
      borderRadius: 14,
      borderWidth: 1,
      marginBottom: 10,
    },
    recTitle: {
      fontSize: 15,
      fontFamily: 'Outfit-SemiBold',
    },
    recAdvice: {
      fontSize: 13,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#E2E8F0' : '#2D3748',
      marginTop: 3,
      lineHeight: 19,
    },
    hourlyScroll: {
      marginTop: 10,
    },
    hourlyCard: {
      width: 74,
      paddingVertical: 12,
      paddingHorizontal: 8,
      marginRight: 10,
      borderRadius: 14,
      backgroundColor: isDark ? '#14141F' : '#fff',
      borderWidth: 1,
      borderColor: isDark ? '#232333' : '#E2E8F0',
      alignItems: 'center',
    },
    hourlyTime: {
      fontSize: 11,
      fontFamily: 'Outfit-Medium',
      color: isDark ? '#94A3B8' : '#718096',
    },
    hourlyTemp: {
      fontSize: 15,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#1A202C',
    },
    hourlyPop: {
      fontSize: 11,
      fontFamily: 'Outfit-Regular',
      color: '#3182CE',
      marginTop: 2,
    },
    dailyCard: {
      marginTop: 10,
      borderRadius: 14,
      backgroundColor: isDark ? '#14141F' : '#fff',
      borderWidth: 1,
      borderColor: isDark ? '#232333' : '#E2E8F0',
      paddingHorizontal: 14,
    },
    dailyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 13,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: isDark ? '#232333' : '#EDF2F7',
    },
    dailyDate: {
      flex: 1.2,
      fontSize: 14,
      fontFamily: 'Outfit-Medium',
      color: isDark ? '#F7FAFC' : '#2D3748',
    },
    dailyMid: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    dailyPop: {
      fontSize: 12,
      fontFamily: 'Outfit-Regular',
      color: '#3182CE',
    },
    dailyTemp: {
      flex: 1,
      textAlign: 'right',
      fontSize: 14,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#1A202C',
    },
    attributionWrap: {
      marginTop: 20,
      alignItems: 'center',
      paddingVertical: 8,
    },
    attributionText: {
      fontSize: 12,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#718096',
      textDecorationLine: 'underline',
    },
  });
