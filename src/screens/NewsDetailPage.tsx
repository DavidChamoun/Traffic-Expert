// src/screens/NewsDetailPage.tsx
import React, { useEffect, useState } from 'react';
import { useIsDark } from '../context/PreferencesContext';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { RouteProp, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import ScreenHeader from '../components/ScreenHeader';
import StateView from '../components/StateView';
import { formatNewsDate } from '../components/NewsCard';
import { fetchNewsArticleById, NewsArticle } from '../services/newsService';

type NewsDetailRoute = RouteProp<RootStackParamList, 'NewsDetail'>;

const NewsDetailPage: React.FC = () => {
  const route = useRoute<NewsDetailRoute>();
  const isDark = useIsDark();
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  const [article, setArticle] = useState<NewsArticle | null>(
    route.params?.article || null
  );
  const [loading, setLoading] = useState(!route.params?.article);
  const [error, setError] = useState<string | null>(null);

  const loadById = React.useCallback(async () => {
    if (!route.params?.articleId) return;
    try {
      setError(null);
      setLoading(true);
      const fetched = await fetchNewsArticleById(route.params.articleId);
      if (!fetched) {
        setError('This announcement is no longer available.');
      } else {
        setArticle(fetched);
      }
    } catch {
      setError('Could not load the announcement. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, [route.params?.articleId]);

  useEffect(() => {
    if (!article) {
      loadById();
    }
  }, [article, loadById]);

  const audienceLabel =
    article?.targetAudience === 'drivers'
      ? 'Drivers Only'
      : article?.targetAudience === 'experts'
      ? 'Experts Only'
      : 'Everyone';

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="Announcement" />

      {loading ? (
        <StateView type="loading" message="Loading article..." />
      ) : error || !article ? (
        <StateView
          type="error"
          title="Article Unavailable"
          message={error || 'Announcement not found.'}
          onRetry={loadById}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.metaRow}>
            {article.isPinned && (
              <View style={styles.pinBadge}>
                <MaterialIcons name="push-pin" size={13} color="#B7791F" />
                <Text style={styles.pinText}>Pinned</Text>
              </View>
            )}
            <View style={styles.audienceBadge}>
              <Text style={styles.audienceText}>{audienceLabel}</Text>
            </View>
            <Text style={styles.dateText}>
              {formatNewsDate(article.publishedAtMs)}
            </Text>
          </View>

          <Text style={styles.title}>{article.title}</Text>

          <Text style={styles.summaryText}>{article.description}</Text>

          <View style={styles.divider} />

          <Text style={styles.body}>{article.content}</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

export default NewsDetailPage;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: isDark ? '#0A0A0F' : '#fff',
    },
    container: {
      padding: 20,
      paddingBottom: 40,
    },
    metaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 8,
      marginBottom: 14,
    },
    pinBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(236,201,75,0.16)' : '#FEFCBF',
    },
    pinText: {
      fontSize: 12,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F6E05E' : '#B7791F',
    },
    audienceBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(99,179,237,0.14)' : '#EBF4FF',
    },
    audienceText: {
      fontSize: 12,
      fontFamily: 'Outfit-Medium',
      color: isDark ? '#63B3ED' : '#102C7E',
    },
    dateText: {
      fontSize: 12,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#718096',
    },
    title: {
      fontSize: 22,
      fontFamily: 'Outfit-Bold',
      color: isDark ? '#F7FAFC' : '#1A202C',
      lineHeight: 30,
    },
    summaryText: {
      marginTop: 10,
      fontSize: 15,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#64748B',
      lineHeight: 22,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: isDark ? '#2D2D3A' : '#E2E8F0',
      marginVertical: 18,
    },
    body: {
      fontSize: 15,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#E2E8F0' : '#2D3748',
      lineHeight: 24,
    },
  });
