// src/services/newsService.ts
import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type NewsAudience = 'all' | 'drivers' | 'experts';

export interface NewsArticle {
  id: string;
  title: string;
  description: string;
  content: string;
  targetAudience: NewsAudience;
  status: 'draft' | 'published';
  isPinned: boolean;
  publishedAtMs: number;
}

const NEWS_CACHE_KEY = '@traffic_expert_news_cache_v1';

function toMillis(ts: any): number {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return 0;
}

function mapDoc(doc: FirebaseFirestoreTypes.DocumentSnapshot): NewsArticle {
  const data = doc.data() || {};
  return {
    id: doc.id,
    title: data.title || '',
    description: data.description || '',
    content: data.content || '',
    targetAudience: (data.targetAudience as NewsAudience) || 'all',
    status: data.status || 'published',
    isPinned: Boolean(data.isPinned),
    publishedAtMs: toMillis(data.publishedAt) || toMillis(data.updatedAt),
  };
}

export function filterByAudience(
  articles: NewsArticle[],
  isExpert: boolean
): NewsArticle[] {
  const allowed: NewsAudience[] = isExpert ? ['all', 'experts'] : ['all', 'drivers'];
  return articles.filter(a => allowed.includes(a.targetAudience));
}

/**
 * Fetch published news from Firestore (ordered pinned first, then newest).
 * Caches locally in AsyncStorage for offline fallback.
 */
export async function fetchPublishedNews(isExpert: boolean): Promise<{
  articles: NewsArticle[];
  fromCache: boolean;
}> {
  try {
    const snap = await firestore()
      .collection('news')
      .where('status', '==', 'published')
      .get();

    const allPublished = snap.docs.map(mapDoc).sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return b.publishedAtMs - a.publishedAtMs;
    });
    await AsyncStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(allPublished)).catch(
      () => {}
    );

    return {
      articles: filterByAudience(allPublished, isExpert),
      fromCache: false,
    };
  } catch (err) {
    // Offline or index fallback
    const cachedRaw = await AsyncStorage.getItem(NEWS_CACHE_KEY).catch(() => null);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as NewsArticle[];
      return {
        articles: filterByAudience(parsed, isExpert),
        fromCache: true,
      };
    }
    throw err;
  }
}

/**
 * Fetch a single published article by ID (supports future FCM notification deep-links).
 */
export async function fetchNewsArticleById(
  articleId: string
): Promise<NewsArticle | null> {
  const doc = await firestore().collection('news').doc(articleId).get();
  if (!doc.exists) return null;
  const article = mapDoc(doc);
  if (article.status !== 'published') return null;
  return article;
}
