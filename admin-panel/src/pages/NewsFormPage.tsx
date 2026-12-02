import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Send, Loader2, Pin } from 'lucide-react';
import toast from 'react-hot-toast';
import { createNews, getNewsById, updateNews } from '../services/newsService';
import { NewsAudience, NewsFormData, NewsStatus } from '../types';

export const NewsFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [previousStatus, setPreviousStatus] = useState<NewsStatus>('draft');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [targetAudience, setTargetAudience] = useState<NewsAudience>('all');
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    (async () => {
      try {
        const article = await getNewsById(id);
        if (!mounted) return;
        if (!article) {
          toast.error('Article not found.');
          navigate('/news');
          return;
        }
        setTitle(article.title);
        setDescription(article.description);
        setContent(article.content);
        setTargetAudience(article.targetAudience);
        setIsPinned(article.isPinned);
        setPreviousStatus(article.status);
      } catch (err) {
        console.error('Failed to load article:', err);
        toast.error('Failed to load article.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, navigate]);

  const handleSubmit = async (status: NewsStatus) => {
    if (!title.trim() || !description.trim() || !content.trim()) {
      toast.error('Please fill in title, summary description, and full content.');
      return;
    }

    const formData: NewsFormData = {
      title,
      description,
      content,
      targetAudience,
      status,
      isPinned,
    };

    setSubmitting(true);
    try {
      if (isEditMode && id) {
        await updateNews(id, formData, previousStatus);
        toast.success(
          status === 'published'
            ? 'Article updated and published.'
            : 'Article saved as draft.'
        );
      } else {
        await createNews(formData);
        toast.success(
          status === 'published'
            ? 'Article published successfully.'
            : 'Draft saved successfully.'
        );
      }
      navigate('/news');
    } catch (err) {
      console.error('Failed to save article:', err);
      toast.error('Failed to save article.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-primary-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/news"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to News & Announcements
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            {isEditMode ? 'Edit Announcement' : 'Create Announcement'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Text-based official announcement for the TrafficExpert mobile app.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g., Updated Winter Road Safety Circular"
            maxLength={140}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Short Description / Summary <span className="text-red-500">*</span>
          </label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={2}
            maxLength={300}
            placeholder="Brief overview shown in Road Hub and the news feed..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Full Article Content <span className="text-red-500">*</span>
          </label>
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            rows={10}
            placeholder="Write the complete official announcement text..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Target Audience
            </label>
            <select
              value={targetAudience}
              onChange={e => setTargetAudience(e.target.value as NewsAudience)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">Everyone (Drivers & Experts)</option>
              <option value="drivers">Drivers Only</option>
              <option value="experts">Experts Only</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2.5 px-4 py-2.5 w-full rounded-lg border border-slate-300 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={e => setIsPinned(e.target.checked)}
                className="w-4 h-4 text-primary-600 rounded border-slate-300 focus:ring-primary-500"
              />
              <Pin className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-medium text-slate-700">
                Pin important announcement
              </span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit('draft')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            Save as Draft
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit('published')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-50 shadow-sm"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Publish Article
          </button>
        </div>
      </div>
    </div>
  );
};
