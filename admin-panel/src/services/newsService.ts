import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import { NewsArticle, NewsFormData } from '../types';
import { logAdminActivity } from './activityService';

const COLLECTION_NAME = 'news';

function toDate(value: unknown): Date | undefined {
  if (!value) return undefined;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return undefined;
}

function mapDocToArticle(id: string, data: Record<string, any>): NewsArticle {
  return {
    id,
    title: data.title || '',
    description: data.description || '',
    content: data.content || '',
    targetAudience: data.targetAudience || 'all',
    status: data.status || 'draft',
    isPinned: Boolean(data.isPinned),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    publishedAt: data.publishedAt ? toDate(data.publishedAt) || null : null,
    createdBy: data.createdBy,
    updatedBy: data.updatedBy,
    notificationSent: Boolean(data.notificationSent),
    notificationSentAt: data.notificationSentAt ? toDate(data.notificationSentAt) || null : null,
  };
}

/**
 * Retrieve all news articles for admin management (pinned first, then newest).
 */
export async function getAllNews(): Promise<NewsArticle[]> {
  const q = query(collection(db, COLLECTION_NAME), orderBy('updatedAt', 'desc'));
  const snapshot = await getDocs(q);
  const items = snapshot.docs.map(d => mapDocToArticle(d.id, d.data()));
  return items.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    const tA = a.updatedAt?.getTime() || 0;
    const tB = b.updatedAt?.getTime() || 0;
    return tB - tA;
  });
}

/**
 * Retrieve a single news article by ID.
 */
export async function getNewsById(id: string): Promise<NewsArticle | null> {
  const snap = await getDoc(doc(db, COLLECTION_NAME, id));
  if (!snap.exists()) return null;
  return mapDocToArticle(snap.id, snap.data());
}

/**
 * Create a new news article (draft or immediately published).
 */
export async function createNews(form: NewsFormData): Promise<string> {
  const uid = auth.currentUser?.uid || 'unknown';
  const isPublishing = form.status === 'published';

  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    title: form.title.trim(),
    description: form.description.trim(),
    content: form.content.trim(),
    targetAudience: form.targetAudience,
    status: form.status,
    isPinned: form.isPinned,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    publishedAt: isPublishing ? serverTimestamp() : null,
    createdBy: uid,
    updatedBy: uid,
    notificationSent: false,
    notificationSentAt: null,
  });

  await logAdminActivity(isPublishing ? 'news_published' : 'news_created', {
    metadata: {
      articleId: docRef.id,
      title: form.title.trim(),
      targetAudience: form.targetAudience,
    },
  });

  return docRef.id;
}

/**
 * Update an existing news article. Preserves original publishedAt if already published,
 * or sets publishedAt when transitioning to published.
 */
export async function updateNews(
  id: string,
  form: NewsFormData,
  previousStatus?: 'draft' | 'published'
): Promise<void> {
  const uid = auth.currentUser?.uid || 'unknown';
  const isPublishingNow = form.status === 'published' && previousStatus !== 'published';
  const isUnpublishingNow = form.status === 'draft' && previousStatus === 'published';

  const payload: Record<string, any> = {
    title: form.title.trim(),
    description: form.description.trim(),
    content: form.content.trim(),
    targetAudience: form.targetAudience,
    status: form.status,
    isPinned: form.isPinned,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  if (isPublishingNow) {
    payload.publishedAt = serverTimestamp();
  } else if (isUnpublishingNow) {
    payload.publishedAt = null;
  }

  await updateDoc(doc(db, COLLECTION_NAME, id), payload);

  const action = isPublishingNow
    ? 'news_published'
    : isUnpublishingNow
    ? 'news_unpublished'
    : 'news_updated';

  await logAdminActivity(action, {
    metadata: {
      articleId: id,
      title: form.title.trim(),
      targetAudience: form.targetAudience,
    },
  });
}

/**
 * Toggle publish / unpublish status on an article.
 */
export async function togglePublishNews(article: NewsArticle): Promise<void> {
  const uid = auth.currentUser?.uid || 'unknown';
  const nextStatus = article.status === 'published' ? 'draft' : 'published';

  await updateDoc(doc(db, COLLECTION_NAME, article.id), {
    status: nextStatus,
    publishedAt: nextStatus === 'published' ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  await logAdminActivity(
    nextStatus === 'published' ? 'news_published' : 'news_unpublished',
    {
      metadata: {
        articleId: article.id,
        title: article.title,
        targetAudience: article.targetAudience,
      },
    }
  );
}

/**
 * Toggle pinned state on an article.
 */
export async function togglePinNews(article: NewsArticle): Promise<void> {
  const uid = auth.currentUser?.uid || 'unknown';
  await updateDoc(doc(db, COLLECTION_NAME, article.id), {
    isPinned: !article.isPinned,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  await logAdminActivity('news_updated', {
    metadata: {
      articleId: article.id,
      title: article.title,
      isPinned: !article.isPinned,
    },
  });
}

/**
 * Permanently delete a news article.
 */
export async function deleteNews(article: NewsArticle): Promise<void> {
  await deleteDoc(doc(db, COLLECTION_NAME, article.id));
  await logAdminActivity('news_deleted', {
    metadata: {
      articleId: article.id,
      title: article.title,
    },
  });
}
