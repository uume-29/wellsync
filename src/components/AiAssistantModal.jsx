import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Sparkles,
  Send,
  BookOpen,
  ShieldCheck,
  AlertCircle,
  Database,
  RefreshCw,
  ExternalLink,
  LogIn,
} from 'lucide-react';
import { api } from '../services/api';

const isSafeUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (e) {
    return false;
  }
};

export default function AiAssistantModal({ isOpen, onClose }) {
  const [query, setQuery] = useState(
    'How can I include more protein in a vegetarian diet?'
  );
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;

    setLoading(true);
    setResponse(null);
    setErrorMessage(null);
    setNeedsAuth(false);

    try {
      const res = await api.ragAssistant.query(query.trim());
      setResponse(res);
    } catch (err) {
      console.error('[AI Assistant Modal Error]:', err);
      if (err?.response?.status === 401) {
        setNeedsAuth(true);
        setErrorMessage(
          'Please sign in or create an account to ask questions.'
        );
      } else {
        setErrorMessage(
          err?.response?.data?.message ||
            'Unable to search our health sources right now. Please try again shortly.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-gray-100 relative max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 text-gray-400 hover:text-gray-700 p-2 rounded-full hover:bg-gray-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-[#1E293B] text-[#D9A441] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-[#1E293B]">
              Ask the AI Assistant
            </h3>
            <p className="text-xs text-[#64748B]">
              Answers checked with trusted health and nutrition sources
            </p>
          </div>
        </div>

        {/* Query Input */}
        <form onSubmit={handleSubmit} className="mb-6">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask a nutrition or wellness question..."
              disabled={loading}
              className="w-full pl-4 pr-12 py-3 rounded-xl border border-gray-300 focus:border-[#6B8E7B] focus:ring-2 focus:ring-[#6B8E7B]/20 outline-none text-xs sm:text-sm"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              aria-label="Submit question"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-[#6B8E7B] text-white flex items-center justify-center hover:bg-[#567564] cursor-pointer disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </form>

        {/* Loading State */}
        {loading && (
          <div className="p-8 text-center bg-[#F8FAF7] rounded-2xl border border-gray-200/80">
            <RefreshCw className="w-6 h-6 text-[#6B8E7B] animate-spin mx-auto mb-2" />
            <p className="text-xs font-bold text-[#1E293B]">
              Searching verified sources and preparing your answer...
            </p>
          </div>
        )}

        {/* Error / Auth Notice */}
        {errorMessage && !loading && (
          <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            {needsAuth && (
              <div className="flex gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1E293B] text-white text-xs font-bold rounded-xl hover:bg-[#334155] transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#6B8E7B] text-white text-xs font-bold rounded-xl hover:bg-[#567564] transition-colors"
                >
                  <span>Create Free Account</span>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Grounded Response Display */}
        {response && !loading && (
          <div className="bg-[#1E293B] text-white rounded-2xl p-5 space-y-4 animate-in slide-in-from-bottom-2">
            <div className="flex items-center justify-between pb-3 border-b border-slate-700 text-xs">
              <span className="flex items-center gap-1.5 text-[#D9A441] font-semibold">
                <Database className="w-3.5 h-3.5" /> Verified Sources
              </span>
              {response.grounded ? (
                <span className="flex items-center gap-1 text-emerald-400 font-bold text-[10px]">
                  <ShieldCheck className="w-3.5 h-3.5" /> Checked with Sources
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-400 font-bold text-[10px]">
                  <AlertCircle className="w-3.5 h-3.5" /> Not Enough Source Details
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line font-normal">
              {response.answer}
            </p>

            {/* Citations List */}
            {Array.isArray(response.citations) && response.citations.length > 0 && (
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Where this information comes from:
                </span>
                <div className="space-y-1.5">
                  {response.citations.map((cite, i) => {
                    const hasSafeUrl = isSafeUrl(cite.sourceUrl);
                    const title = cite.sourceTitle || cite.title || 'Health Reference';

                    return (
                      <div
                        key={i}
                        className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700/60 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-200 text-xs">
                            {title}
                          </span>
                          {cite.score && (
                            <span className="text-[9px] font-mono text-[#6B8E7B] bg-slate-900 px-1.5 py-0.5 rounded">
                              {Math.round(cite.score * 100)}% Match
                            </span>
                          )}
                        </div>

                        {cite.excerpt && (
                          <p className="text-[10px] text-slate-400 italic line-clamp-2">
                            "{cite.excerpt}"
                          </p>
                        )}

                        {hasSafeUrl && (
                          <a
                            href={cite.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] text-[#6B8E7B] hover:text-[#8ba797] hover:underline font-semibold"
                          >
                            <span>Read Source</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
