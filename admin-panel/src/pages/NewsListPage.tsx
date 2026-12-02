import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  RefreshCw,
  Edit,
  Trash2,
  Pin,
  PinOff,
  Globe,
  FileText,
  Loader2,
  Newspaper,
  Users,
  Car,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  getAllNews,
  togglePublishNews,
  togglePinNews,
  deleteNews,
} from '../services/newsService';
import { NewsArticle, NewsAudience, NewsStatus } from '../types';

export const NewsListPage: React.FC = () => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<NewsStatus | 'all'>('all');
  const [audienceFilter, setAudienceFilter] = useState<NewsAudience | 'all'>('all');

  const [deleteTarget, setDeleteTarget] = useState<NewsArticle | null>(null);

  const loadNews = async () => {
    try {
      const data = await getAllNews();
      setArticles(data);
    } catch (err) {
      console.error('Error fetching news:', err);
      toast.error('Failed to load news articles.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadNews();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadNews();
  };

  const filteredArticles = useMemo(() => {
    const q = search.toLowerCase().trim();
    return articles.filter(item => {
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesAudience =
        audienceFilter === 'all' || item.targetAudience === audienceFilter;
      return matchesSearch && matchesStatus && matchesAudience;
    });
  }, [articles, search, statusFilter, audienceFilter]);

  const handleTogglePublish = async (article: NewsArticle) => {
    try {
      await togglePublishNews(article);
      toast.success(
        article.status === 'published'
          ? 'Article unpublished (moved to drafts).'
          : 'Article published successfully.'
      );
      await loadNews();
    } catch (err) {
      console.error('Publish toggle error:', err);
      toast.error('Failed to update publish status.');
    }
  };

  const handleTogglePin = async (article: NewsArticle) => {
    try {
      await togglePinNews(article);
      toast.success(article.isPinned ? 'Article unpinned.' : 'Article pinned to top.');
      await loadNews();
    } catch (err) {
      console.error('Pin toggle error:', err);
      toast.error('Failed to update pin status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteNews(deleteTarget);
    toast.success('Article deleted.');
    setDeleteTarget(null);
    await loadNews();
  };

  const renderAudienceBadge = (audience: NewsAudience) => {
    switch (audience) {
      case 'drivers':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200">
            <Car className="w-3 h-3" />
            Drivers Only
          </span>
        );
      case 'experts':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-violet-50 text-violet-700 border border-violet-200">
            <ShieldCheck className="w-3 h-3" />
            Experts Only
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            <Users className="w-3 h-3" />
            Everyone
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Newspaper className="w-6 h-6 text-primary-600" />
            News & Announcements
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Publish official syndicate announcements for drivers and traffic experts.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/news/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Article
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search title or summary..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as NewsStatus | 'all')}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft / Unpublished</option>
          </select>

          <select
            value={audienceFilter}
            onChange={e => setAudienceFilter(e.target.value as NewsAudience | 'all')}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="all">All Audiences</option>
            <option value="drivers">Drivers Only</option>
            <option value="experts">Experts Only</option>
          </select>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 flex items-center justify-center">
          <Loader2 className="w-6 h-6 text-primary-600 animate-spin" />
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Newspaper className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No announcements found</h3>
          <p className="text-sm text-slate-500 mt-1">
            Create your first announcement or adjust your filters.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-200">
          {filteredArticles.map(article => (
            <div
              key={article.id}
              className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {article.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      <Pin className="w-3 h-3" />
                      Pinned
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      article.status === 'published'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {article.status === 'published' ? (
                      <Globe className="w-3 h-3" />
                    ) : (
                      <FileText className="w-3 h-3" />
                    )}
                    {article.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                  {renderAudienceBadge(article.targetAudience)}
                </div>

                <h3 className="text-base font-semibold text-slate-900">{article.title}</h3>
                <p className="text-sm text-slate-600 line-clamp-2">{article.description}</p>
                <p className="text-xs text-slate-400">
                  {article.status === 'published' && article.publishedAt
                    ? `Published ${article.publishedAt.toLocaleString()}`
                    : article.updatedAt
                    ? `Updated ${article.updatedAt.toLocaleString()}`
                    : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => handleTogglePin(article)}
                  title={article.isPinned ? 'Unpin' : 'Pin to top'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    article.isPinned
                      ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {article.isPinned ? (
                    <>
                      <PinOff className="w-3.5 h-3.5" /> Unpin
                    </>
                  ) : (
                    <>
                      <Pin className="w-3.5 h-3.5" /> Pin
                    </>
                  )}
                </button>

                <button
                  onClick={() => handleTogglePublish(article)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    article.status === 'published'
                      ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                      : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {article.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>

                <Link
                  to={`/news/${article.id}/edit`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                >
                  <Edit className="w-3.5 h-3.5" />
                  Edit
                </Link>

                <button
                  onClick={() => setDeleteTarget(article)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Announcement"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Article"
        type="danger"
      />
    </div>
  );
};
