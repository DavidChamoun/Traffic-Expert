// src/screens/NewsListPage.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { useIsDark } from '../context/PreferencesContext';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import ScreenHeader from '../components/ScreenHeader';
import StateView from '../components/StateView';
import NewsCard from '../components/NewsCard';
import { fetchPublishedNews, NewsArticle } from '../services/newsService';
import { getExpertSession } from '../session/session';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const NewsListPage: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const isDark = useIsDark();
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNews = useCallback(async () => {
    try {
      setError(null);
      const session = await getExpertSession();
      const res = await fetchPublishedNews(Boolean(session?.expertId));
      setArticles(res.articles);
      setFromCache(res.fromCache);
    } catch (err) {
      console.warn('News fetch error:', err);
      setError('Unable to load syndicate announcements. Please check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadNews();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="News & Announcements" />

      {loading ? (
        <StateView type="loading" message="Loading announcements..." />
      ) : error && articles.length === 0 ? (
        <StateView
          type="error"
          title="Connection Error"
          message={error}
          onRetry={() => {
            setLoading(true);
            loadNews();
          }}
        />
      ) : articles.length === 0 ? (
        <StateView
          type="empty"
          icon="campaign"
          title="No Announcements Yet"
          message="Official news and syndicate circulars will appear here once published."
          onRetry={handleRefresh}
          retryLabel="Refresh"
        />
      ) : (
        <FlatList
          data={articles}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          ListHeaderComponent={
            fromCache ? (
              <View style={styles.offlineBanner}>
                <MaterialIcons name="cloud-off" size={16} color="#DD6B20" />
                <Text style={styles.offlineText}>
                  Offline mode: showing cached announcements.
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <NewsCard
              article={item}
              onPress={() =>
                navigation.navigate('NewsDetail', {
                  articleId: item.id,
                  article: item,
                })
              }
            />
          )}
        />
      )}
    </SafeAreaView>
  );
};

export default NewsListPage;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: isDark ? '#0A0A0F' : '#F8FAFC',
    },
    listContent: {
      padding: 16,
      paddingBottom: 32,
    },
    offlineBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 10,
      borderRadius: 10,
      marginBottom: 12,
      backgroundColor: isDark ? 'rgba(237,137,54,0.14)' : '#FFFAF0',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(237,137,54,0.35)' : '#FBD38D',
    },
    offlineText: {
      fontSize: 12,
      fontFamily: 'Outfit-Medium',
      color: '#DD6B20',
      flex: 1,
    },
  });
