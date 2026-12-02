// src/screens/RoadHubPage.tsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  useColorScheme,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { getExpertSession } from '../session/session';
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
} from '../utils/weatherSafety';
import { fetchPublishedNews, NewsArticle } from '../services/newsService';
import NewsCard from '../components/NewsCard';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const RoadHubPage: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const isDark = useColorScheme() === 'dark';
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState(false);

  const [news, setNews] = useState<NewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  const loadWeather = useCallback(async (force = false) => {
    try {
      setWeatherError(false);
      let coords = await getLastKnownCoords();
      if (!coords) {
        try {
          coords = await Promise.race([
            getCurrentLocation(),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Location timeout')), 6000)
            ),
          ]);
        } catch {
          coords = DEFAULT_WEATHER_COORDS;
        }
      }
      const data = await getWeatherForLocation(coords.latitude, coords.longitude, {
        forceRefresh: force,
      });
      setWeather(data);
    } catch (err) {
      console.warn('RoadHub weather error:', err);
      setWeatherError(true);
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const loadNews = useCallback(async () => {
    try {
      setNewsError(false);
      const session = await getExpertSession();
      const res = await fetchPublishedNews(Boolean(session?.expertId));
      setNews(res.articles.slice(0, 3));
    } catch (err) {
      console.warn('RoadHub news error:', err);
      setNewsError(true);
    } finally {
      setNewsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(false);
    loadNews();
  }, [loadWeather, loadNews]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadWeather(true), loadNews()]);
    setRefreshing(false);
  };

  const condition = weather
    ? getWeatherConditionInfo(weather.current.weatherCode)
    : null;
  const topRec = weather
    ? getDrivingRecommendations({
        weatherCode: weather.current.weatherCode,
        temperatureC: weather.current.temperatureC,
        windSpeedKmh: weather.current.windSpeedKmh,
        visibilityMeters: weather.current.visibilityMeters,
        precipitationMm: weather.current.precipitationMm,
        precipitationProbability: weather.hourly[0]?.precipitationProbability,
      })[0]
    : null;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* 1. Weather & Road Safety Card */}
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={() =>
          navigation.navigate('WeatherDetail', {
            latitude: weather?.latitude,
            longitude: weather?.longitude,
          })
        }
      >
        <LinearGradient
          colors={isDark ? ['#102C7E', '#2B1F52'] : ['#102C7E', '#3B5BDB']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.weatherCard}
        >
          <View style={styles.weatherHeader}>
            <Text style={styles.weatherEyebrow}>Weather & Road Safety</Text>
            <MaterialIcons name="chevron-right" size={20} color="#E2E8F0" />
          </View>

          {weatherLoading ? (
            <View style={styles.weatherLoading}>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={styles.weatherLoadingText}>
                Checking local weather...
              </Text>
            </View>
          ) : weatherError || !weather || !condition ? (
            <View style={styles.weatherErrorRow}>
              <MaterialIcons name="cloud-off" size={24} color="#E2E8F0" />
              <Text style={styles.weatherErrorText}>
                Tap to retry loading local weather & driving safety tips.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.weatherMainRow}>
                <View>
                  <Text style={styles.weatherTemp}>
                    {Math.round(weather.current.temperatureC)}°C
                  </Text>
                  <Text style={styles.weatherCond}>{condition.label}</Text>
                </View>
                <MaterialCommunityIcons
                  name={condition.icon as any}
                  size={48}
                  color="#fff"
                />
              </View>

              {topRec && (
                <View style={styles.recPill}>
                  <MaterialCommunityIcons
                    name={topRec.icon as any}
                    size={16}
                    color="#fff"
                  />
                  <Text style={styles.recText} numberOfLines={2}>
                    {topRec.title}: {topRec.advice}
                  </Text>
                </View>
              )}

              <Text style={styles.weatherDisclaimer}>
                Precautionary advice only • Tap for hourly & 7-day forecast
              </Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>

      {/* 2. Latest News & Announcements */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Latest Announcements</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('NewsList')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.viewAllText}>View All</Text>
        </TouchableOpacity>
      </View>

      {newsLoading ? (
        <View style={styles.newsPlaceholder}>
          <ActivityIndicator
            size="small"
            color={isDark ? '#63B3ED' : '#102C7E'}
          />
        </View>
      ) : newsError ? (
        <TouchableOpacity style={styles.newsPlaceholder} onPress={loadNews}>
          <Text style={styles.placeholderText}>
            Could not load announcements. Tap to retry.
          </Text>
        </TouchableOpacity>
      ) : news.length === 0 ? (
        <View style={styles.newsPlaceholder}>
          <MaterialIcons
            name="campaign"
            size={28}
            color={isDark ? '#64748B' : '#A0AEC0'}
          />
          <Text style={styles.placeholderText}>
            No syndicate announcements at the moment.
          </Text>
        </View>
      ) : (
        news.map(article => (
          <NewsCard
            key={article.id}
            article={article}
            compact
            onPress={() =>
              navigation.navigate('NewsDetail', {
                articleId: article.id,
                article,
              })
            }
          />
        ))
      )}

      {/* 3. Quick Access Cards: Safety Guide & Expert Rules */}
      <Text style={[styles.sectionTitle, { marginTop: 12 }]}>Essential Resources</Text>
      <View style={styles.quickGrid}>
        <TouchableOpacity
          style={styles.resourceCard}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('SafetyGuide')}
        >
          <View
            style={[
              styles.resourceIconWrap,
              { backgroundColor: isDark ? 'rgba(229,62,62,0.16)' : '#FFF5F5' },
            ]}
          >
            <MaterialIcons name="health-and-safety" size={24} color="#E53E3E" />
          </View>
          <Text style={styles.resourceTitle}>Safety Guide</Text>
          <Text style={styles.resourceSub}>
            Accident protocol & emergency numbers
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.resourceCard}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ExpertRules')}
        >
          <View
            style={[
              styles.resourceIconWrap,
              {
                backgroundColor: isDark
                  ? 'rgba(99,179,237,0.16)'
                  : 'rgba(16,44,126,0.08)',
              },
            ]}
          >
            <MaterialIcons
              name="gavel"
              size={24}
              color={isDark ? '#63B3ED' : '#102C7E'}
            />
          </View>
          <Text style={styles.resourceTitle}>Rules & Regulations</Text>
          <Text style={styles.resourceSub}>
            Official syndicate circulars & PDF
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default RoadHubPage;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    scroll: {
      flex: 1,
      backgroundColor: isDark ? '#0A0A0F' : '#F8FAFC',
    },
    container: {
      padding: 16,
      paddingBottom: 28,
    },
    weatherCard: {
      borderRadius: 18,
      padding: 18,
      marginBottom: 22,
      shadowColor: '#102C7E',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.2,
      shadowRadius: 10,
      elevation: 6,
    },
    weatherHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    weatherEyebrow: {
      fontSize: 12,
      fontFamily: 'Outfit-SemiBold',
      color: 'rgba(255,255,255,0.85)',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    weatherLoading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 14,
    },
    weatherLoadingText: {
      color: '#fff',
      fontFamily: 'Outfit-Regular',
      fontSize: 13,
    },
    weatherErrorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
    },
    weatherErrorText: {
      color: '#E2E8F0',
      fontFamily: 'Outfit-Regular',
      fontSize: 13,
      flex: 1,
    },
    weatherMainRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    weatherTemp: {
      fontSize: 36,
      fontFamily: 'Outfit-Bold',
      color: '#fff',
    },
    weatherCond: {
      fontSize: 15,
      fontFamily: 'Outfit-Medium',
      color: '#F7FAFC',
    },
    recPill: {
      marginTop: 12,
      padding: 10,
      borderRadius: 10,
      backgroundColor: 'rgba(255,255,255,0.16)',
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    recText: {
      flex: 1,
      fontSize: 12,
      fontFamily: 'Outfit-Regular',
      color: '#fff',
      lineHeight: 17,
    },
    weatherDisclaimer: {
      marginTop: 10,
      fontSize: 11,
      fontFamily: 'Outfit-Regular',
      color: 'rgba(255,255,255,0.75)',
    },
    sectionTitle: {
      fontSize: 17,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#1A202C',
      marginBottom: 12,
    },
    quickGrid: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 24,
    },
    resourceCard: {
      flex: 1,
      padding: 14,
      borderRadius: 14,
      backgroundColor: isDark ? '#14141F' : '#fff',
      borderWidth: 1,
      borderColor: isDark ? '#232333' : '#E2E8F0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0 : 0.04,
      shadowRadius: 6,
      elevation: isDark ? 0 : 2,
    },
    resourceIconWrap: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 10,
    },
    resourceTitle: {
      fontSize: 15,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#1A202C',
    },
    resourceSub: {
      fontSize: 12,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#718096',
      marginTop: 4,
      lineHeight: 17,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 2,
    },
    viewAllText: {
      fontSize: 13,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#63B3ED' : '#102C7E',
      marginBottom: 12,
    },
    newsPlaceholder: {
      padding: 22,
      borderRadius: 14,
      backgroundColor: isDark ? '#14141F' : '#fff',
      borderWidth: 1,
      borderColor: isDark ? '#232333' : '#E2E8F0',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    placeholderText: {
      fontSize: 13,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#718096',
      textAlign: 'center',
    },
  });
