// src/components/NewsCard.tsx
import React from 'react';
import { useIsDark } from '../context/PreferencesContext';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { NewsArticle } from '../services/newsService';

interface NewsCardProps {
  article: NewsArticle;
  onPress: () => void;
  compact?: boolean;
}

export function formatNewsDate(ms: number): string {
  if (!ms) return '';
  const d = new Date(ms);
  return d.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const NewsCard: React.FC<NewsCardProps> = ({ article, onPress, compact = false }) => {
  const isDark = useIsDark();
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  const audienceLabel =
    article.targetAudience === 'drivers'
      ? 'Drivers'
      : article.targetAudience === 'experts'
      ? 'Experts'
      : 'Everyone';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.82}>
      <View style={styles.metaRow}>
        <View style={styles.badges}>
          {article.isPinned && (
            <View style={styles.pinBadge}>
              <MaterialIcons name="push-pin" size={12} color="#B7791F" />
              <Text style={styles.pinText}>Pinned</Text>
            </View>
          )}
          <View style={styles.audienceBadge}>
            <Text style={styles.audienceText}>{audienceLabel}</Text>
          </View>
        </View>
        <Text style={styles.dateText}>{formatNewsDate(article.publishedAtMs)}</Text>
      </View>

      <Text style={styles.title} numberOfLines={compact ? 2 : 3}>
        {article.title}
      </Text>
      <Text style={styles.desc} numberOfLines={compact ? 2 : 3}>
        {article.description}
      </Text>

      <View style={styles.footer}>
        <Text style={styles.readMore}>Read announcement</Text>
        <MaterialIcons
          name="arrow-forward"
          size={15}
          color={isDark ? '#63B3ED' : '#102C7E'}
        />
      </View>
    </TouchableOpacity>
  );
};

export default NewsCard;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    card: {
      padding: 15,
      borderRadius: 14,
      backgroundColor: isDark ? '#14141F' : '#fff',
      borderWidth: 1,
      borderColor: isDark ? '#232333' : '#E2E8F0',
      marginBottom: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0 : 0.04,
      shadowRadius: 6,
      elevation: isDark ? 0 : 2,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    badges: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    pinBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(236,201,75,0.16)' : '#FEFCBF',
    },
    pinText: {
      fontSize: 11,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F6E05E' : '#B7791F',
    },
    audienceBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(99,179,237,0.14)' : '#EBF4FF',
    },
    audienceText: {
      fontSize: 11,
      fontFamily: 'Outfit-Medium',
      color: isDark ? '#63B3ED' : '#102C7E',
    },
    dateText: {
      fontSize: 11,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#94A3B8' : '#718096',
    },
    title: {
      fontSize: 16,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#F7FAFC' : '#1A202C',
      lineHeight: 22,
    },
    desc: {
      fontSize: 13,
      fontFamily: 'Outfit-Regular',
      color: isDark ? '#CBD5E1' : '#4A5568',
      marginTop: 5,
      lineHeight: 19,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: 10,
    },
    readMore: {
      fontSize: 12,
      fontFamily: 'Outfit-SemiBold',
      color: isDark ? '#63B3ED' : '#102C7E',
    },
  });
