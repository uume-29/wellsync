import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Send,
  RefreshCw,
  ArrowLeft,
  ExternalLink,
  Trash2,
  Bot,
  ShieldCheck,
  AlertCircle,
  BookOpen,
  History,
  Plus,
  Search,
  Edit3,
  Check,
  X,
  ChevronRight,
  MoreVertical,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

// Four curated evidence-based starter questions
const SUGGESTED_PROMPTS = [
  'How can I include more protein in a vegetarian diet?',
  'How can I plan balanced meals?',
  'How can I reduce food waste?',
  'What are some affordable healthy meals?',
];

/**
 * Validates external URLs to ensure only safe HTTP/HTTPS links are clickable
 */
const isSafeUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (e) {
    return false;
  }
};

/**
 * Formats relative timestamp for conversation cards
 */
const formatConvDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  } else {
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
};

export default function AiAssistantView() {
  const { user } = useAuth();
  const displayName = user?.name ? user.name.trim() : '';

  // Chat dialogue stream state (starts empty on fresh chat sessions)
  const [messages, setMessages] = useState([]);
  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState(null);

  // Chat History & Persistence State
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [activeConversationTitle, setActiveConversationTitle] = useState('New Conversation');
  const [isHistoryOpen, setIsHistoryOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);

  // Contextual Three-dot Menu State
  const [openMenuId, setOpenMenuId] = useState(null);

  // Inline Title Renaming State
  const [editingTitleId, setEditingTitleId] = useState(null);
  const [editTitleInput, setEditTitleInput] = useState('');

  // Confirmation Modals
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showClearAllModal, setShowClearAllModal] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const editInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Close three-dot dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('[data-menu-container]')) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch user conversations list on mount
  const loadConversations = async (silent = false) => {
    if (!silent) setLoadingHistory(true);
    try {
      const res = await api.ragAssistant.listConversations();
      if (res?.success && Array.isArray(res.conversations)) {
        setConversations(res.conversations);
      }
    } catch (err) {
      console.error('[AI Assistant] Failed to load conversation history:', err);
    } finally {
      if (!silent) setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  // Focus rename input when editing starts
  useEffect(() => {
    if (editingTitleId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingTitleId]);

  // Switch to an existing conversation
  const handleSelectConversation = async (convId) => {
    if (convId === activeConversationId || loadingConversation) return;
    setLoadingConversation(true);
    setErrorBanner(null);
    setOpenMenuId(null);

    try {
      const res = await api.ragAssistant.getConversation(convId);
      if (res?.success && res.conversation) {
        setActiveConversationId(res.conversation._id);
        setActiveConversationTitle(res.conversation.title || 'Untitled Conversation');

        const mappedMessages = (res.conversation.messages || []).map((m) => ({
          id: m.messageId || `msg-${Math.random().toString(36).slice(2, 7)}`,
          sender: m.sender,
          text: m.text,
          grounded: Boolean(m.grounded),
          citations: Array.isArray(m.citations) ? m.citations : [],
          retrieval: m.retrieval || null,
          modelUsed: m.modelUsed || null,
          time: m.timestamp
            ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Earlier',
        }));

        setMessages(mappedMessages);
      }
    } catch (err) {
      console.error('[AI Assistant] Failed to load conversation:', err);
      setErrorBanner('Failed to retrieve the conversation. It may have been deleted.');
    } finally {
      setLoadingConversation(false);
      // On mobile screens, collapse the drawer after selection
      if (window.innerWidth < 1024) {
        setIsHistoryOpen(false);
      }
    }
  };

  // Start a fresh new chat session with introductory welcome screen
  const handleNewChat = () => {
    setActiveConversationId(null);
    setActiveConversationTitle('New Conversation');
    setMessages([]);
    setErrorBanner(null);
    setOpenMenuId(null);
    setEditingTitleId(null);
    setTimeout(() => textareaRef.current?.focus(), 100);
    if (window.innerWidth < 1024) {
      setIsHistoryOpen(false);
    }
  };

  // Send a message (for both new sessions and active conversations)
  const handleSendMessage = async (customQuery = null) => {
    const query = typeof customQuery === 'string' ? customQuery : inputQuery;
    if (!query || !query.trim() || loading) return;

    const trimmedQuery = query.trim();
    setErrorBanner(null);

    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmedQuery,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Extract recent prior dialogue for fallback if conversationId is not yet registered
    const conversationHistory = messages
      .filter((m) => !m.isError && m.text)
      .slice(-6)
      .map((m) => ({
        sender: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text.slice(0, 1000),
      }));

    setMessages((prev) => [...prev, userMessage]);
    setInputQuery('');
    setLoading(true);

    try {
      const response = await api.ragAssistant.query(trimmedQuery, {
        conversationId: activeConversationId || undefined,
        conversationHistory,
      });

      const isGrounded = Boolean(response?.grounded);
      const returnedCitations = Array.isArray(response?.citations) ? response.citations : [];
      const answerText = response?.answer || 'No answer could be generated at this time.';

      const assistantMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: answerText,
        grounded: isGrounded,
        citations: returnedCitations,
        retrieval: response?.retrieval || null,
        modelUsed: response?.modelUsed || null,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // If backend created/returned conversation details, update state and refresh history list
      if (response?.conversationId) {
        if (!activeConversationId) {
          setActiveConversationId(response.conversationId);
        }
        if (response.conversationTitle) {
          setActiveConversationTitle(response.conversationTitle);
        }
        loadConversations(true);
      }
    } catch (err) {
      console.error('[AI Assistant Error]:', err);

      let errorNotice = 'Unable to connect to the WellSync knowledge base. Please try again shortly.';
      if (err?.response?.status === 401) {
        errorNotice = 'Your session has expired. Please sign in again to use the AI Assistant.';
      } else if (err?.response?.data?.message) {
        errorNotice = err.response.data.message;
      }

      setErrorBanner(errorNotice);

      const errorMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: errorNotice,
        grounded: false,
        isError: true,
        citations: [],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Start inline renaming
  const handleStartRename = (conv, e) => {
    if (e) e.stopPropagation();
    setOpenMenuId(null);
    setEditingTitleId(conv._id);
    setEditTitleInput(conv.title || '');
  };

  // Save renamed conversation title
  const handleSaveRename = async (convId, e) => {
    if (e) e.stopPropagation();
    if (!editTitleInput || !editTitleInput.trim()) {
      setEditingTitleId(null);
      return;
    }
    const cleanTitle = editTitleInput.trim();
    try {
      const res = await api.ragAssistant.renameConversation(convId, cleanTitle);
      if (res?.success) {
        setConversations((prev) =>
          prev.map((c) => (c._id === convId ? { ...c, title: cleanTitle } : c))
        );
        if (activeConversationId === convId) {
          setActiveConversationTitle(cleanTitle);
        }
      }
    } catch (err) {
      console.error('[AI Assistant] Failed to rename conversation:', err);
      setErrorBanner('Failed to update conversation title.');
    } finally {
      setEditingTitleId(null);
    }
  };

  // Confirm delete of single conversation
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget._id;

    try {
      await api.ragAssistant.deleteConversation(targetId);
      setConversations((prev) => prev.filter((c) => c._id !== targetId));

      if (activeConversationId === targetId) {
        handleNewChat();
      }
    } catch (err) {
      console.error('[AI Assistant] Failed to delete conversation:', err);
      setErrorBanner('Failed to delete conversation.');
    } finally {
      setDeleteTarget(null);
    }
  };

  // Confirm clearing all conversations
  const handleConfirmClearAll = async () => {
    try {
      await api.ragAssistant.clearAllConversations();
      setConversations([]);
      handleNewChat();
    } catch (err) {
      console.error('[AI Assistant] Failed to clear conversation history:', err);
      setErrorBanner('Failed to clear conversation history.');
    } finally {
      setShowClearAllModal(false);
    }
  };

  // Real-time search filter
  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const titleMatch = (c.title || '').toLowerCase().includes(q);
    const msgMatch = (c.lastMessagePreview || '').toLowerCase().includes(q);
    return titleMatch || msgMatch;
  });

  return (
    <div className="space-y-6 animate-fade-slide-up pb-12">
      {/* Top Breadcrumb */}
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#1E293B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B8E7B]/50 rounded-lg px-1.5 py-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard Home</span>
        </Link>
      </div>

      {/* Global Error Banner (if any) */}
      {errorBanner && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center gap-3 text-xs text-amber-800 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="flex-1 font-medium">{errorBanner}</span>
          <button
            onClick={() => setErrorBanner(null)}
            className="text-amber-600 hover:text-amber-900 font-bold ml-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ============================================================ */}
      {/* MAIN ASSISTANT CARD CONTAINER                                */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-2xs overflow-hidden flex flex-col h-[720px] relative">
        {/* ========================================================== */}
        {/* 1. COMPACT ELEGANT TOP HEADER                              */}
        {/* ========================================================== */}
        <div className="p-3.5 sm:p-4 px-4 sm:px-6 border-b border-gray-100 flex items-center justify-between bg-white z-10 shrink-0">
          {/* Left: Assistant branding and connection status */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EBF1ED] text-[#6B8E7B] flex items-center justify-center shrink-0 shadow-2xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-[#1E293B] tracking-tight leading-none">
                  WellSync Assistant
                </h1>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[11px] text-emerald-700 font-medium leading-none">
                  Checked Against Reliable Sources
                </span>
              </div>
            </div>
          </div>

          {/* Right: History Toggle & Clean New Chat Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsHistoryOpen((prev) => !prev)}
              aria-label={isHistoryOpen ? 'Hide conversation history' : 'Open conversation history'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                isHistoryOpen
                  ? 'bg-[#EBF1ED] border-[#6B8E7B]/40 text-[#6B8E7B]'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
              title={isHistoryOpen ? 'Hide Chat History' : 'Show Chat History'}
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isHistoryOpen ? 'Hide History' : 'Chat History'}
              </span>
              {conversations.length > 0 && (
                <span className="text-[10px] bg-[#6B8E7B] text-white px-1.5 py-0.2 rounded-full font-bold">
                  {conversations.length}
                </span>
              )}
            </button>

            <button
              onClick={handleNewChat}
              aria-label="Start a new conversation"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
              title="Start a new chat"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>
          </div>
        </div>

        {/* ========================================================== */}
        {/* 2. MAIN BODY (SIDEBAR + CONVERSATION AREA)                 */}
        {/* ========================================================== */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* ======================================================== */}
          {/* 2A. CHAT HISTORY SIDEBAR                                 */}
          {/* ======================================================== */}
          {/* Mobile Backdrop Overlay */}
          {isHistoryOpen && (
            <div
              className="lg:hidden fixed inset-0 z-20 bg-black/30 backdrop-blur-xs"
              onClick={() => setIsHistoryOpen(false)}
            />
          )}

          <div
            className={`${
              isHistoryOpen ? 'translate-x-0' : '-translate-x-full lg:hidden'
            } fixed lg:static inset-y-0 left-0 z-30 lg:z-auto w-72 sm:w-80 shrink-0 border-r border-gray-200/80 bg-[#F8FAF7] flex flex-col h-full transition-transform duration-200 ease-in-out overflow-hidden shadow-lg lg:shadow-none`}
          >
            {/* Sidebar Header */}
            <div className="p-3.5 px-4 border-b border-gray-200/70 flex items-center justify-between bg-white/70">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#6B8E7B]" />
                <span className="text-xs font-bold text-[#1E293B]">Chat History</span>
                <span className="text-[10px] bg-[#EBF1ED] text-[#6B8E7B] font-bold px-1.5 py-0.5 rounded-full">
                  {conversations.length}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handleNewChat}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6B8E7B] hover:text-[#567564] bg-[#EBF1ED] hover:bg-[#dbe7df] px-2 py-1 rounded-lg transition-colors cursor-pointer"
                  title="New Chat"
                >
                  <Plus className="w-3 h-3" />
                  <span>New</span>
                </button>
                <button
                  onClick={() => setIsHistoryOpen(false)}
                  className="lg:hidden p-1 text-gray-400 hover:text-gray-700 rounded-lg"
                  aria-label="Close sidebar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Clean Search Input */}
            <div className="p-3 border-b border-gray-200/70 bg-white/40">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search conversations..."
                  aria-label="Search saved conversations"
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#6B8E7B] focus:border-[#6B8E7B] placeholder-gray-400 transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Conversation List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {loadingHistory ? (
                <div className="flex flex-col items-center justify-center p-8 text-gray-400 text-xs gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#6B8E7B]" />
                  <span>Loading history...</span>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#64748B]">
                  {searchQuery ? (
                    <p>No conversations found matching "{searchQuery}".</p>
                  ) : (
                    <div className="space-y-1.5 py-4">
                      <MessageSquare className="w-6 h-6 text-gray-300 mx-auto" />
                      <p className="font-semibold text-gray-600">No saved chats yet</p>
                      <p className="text-[11px] text-gray-400">
                        Start a conversation and it will appear here automatically.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isActive = conv._id === activeConversationId;
                  const isEditing = editingTitleId === conv._id;

                  return (
                    <div
                      key={conv._id}
                      onClick={() => !isEditing && handleSelectConversation(conv._id)}
                      className={`group relative flex items-start justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-all border text-left ${
                        isActive
                          ? 'bg-[#EBF1ED]/80 border-[#6B8E7B]/40 text-[#1E293B] shadow-2xs'
                          : 'bg-white hover:bg-gray-50/80 border-gray-200/60 hover:border-gray-300/80 text-gray-700'
                      }`}
                    >
                      <div className="flex-1 min-w-0 pr-1">
                        {isEditing ? (
                          <div
                            className="flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              ref={editInputRef}
                              type="text"
                              value={editTitleInput}
                              onChange={(e) => setEditTitleInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveRename(conv._id, e);
                                if (e.key === 'Escape') setEditingTitleId(null);
                              }}
                              className="w-full text-xs font-medium px-2 py-1 bg-white border border-[#6B8E7B] rounded-lg focus:outline-none"
                              maxLength={100}
                            />
                            <button
                              onClick={(e) => handleSaveRename(conv._id, e)}
                              className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                              title="Save title"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingTitleId(null);
                              }}
                              className="p-1 text-gray-400 hover:bg-gray-100 rounded cursor-pointer"
                              title="Cancel rename"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between">
                              <span
                                className={`text-xs font-semibold truncate block ${
                                  isActive ? 'text-[#1E293B]' : 'text-gray-800'
                                }`}
                              >
                                {conv.title || 'Untitled Conversation'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-gray-400">
                              <span>{formatConvDate(conv.updatedAt)}</span>
                              {conv.lastMessagePreview && (
                                <>
                                  <span>•</span>
                                  <span className="truncate max-w-[130px] text-gray-500">
                                    {conv.lastMessagePreview}
                                  </span>
                                </>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Three-Dot Menu for Rename & Delete */}
                      {!isEditing && (
                        <div className="relative shrink-0" data-menu-container>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(openMenuId === conv._id ? null : conv._id);
                            }}
                            className={`p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer ${
                              openMenuId === conv._id
                                ? 'text-gray-700 bg-gray-100 opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            }`}
                            title="Conversation options"
                            aria-label="Conversation options"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>

                          {openMenuId === conv._id && (
                            <div
                              className="absolute right-0 top-6 z-30 w-28 bg-white border border-gray-200 rounded-xl shadow-lg py-1 animate-in fade-in zoom-in-95 text-xs"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={(e) => {
                                  setOpenMenuId(null);
                                  handleStartRename(conv, e);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-gray-700 hover:bg-gray-50 hover:text-[#6B8E7B] text-left transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Rename</span>
                              </button>
                              <button
                                onClick={(e) => {
                                  setOpenMenuId(null);
                                  setDeleteTarget(conv);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-rose-600 hover:bg-rose-50 text-left transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Sidebar Footer with Restrained Clear All */}
            {conversations.length > 0 && (
              <div className="p-3 border-t border-gray-200/70 bg-white/60">
                <button
                  onClick={() => setShowClearAllModal(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-gray-500 hover:text-rose-600 hover:bg-rose-50/70 py-1.5 rounded-lg font-medium transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All History</span>
                </button>
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* 2B. MAIN CHAT & CONVERSATION AREA                        */}
          {/* ======================================================== */}
          <div className="flex-1 flex flex-col h-full overflow-hidden bg-white">
            {/* Active Conversation Sub-bar (when in a saved dialogue) */}
            {activeConversationId && (
              <div className="px-4 py-2 border-b border-gray-100 bg-[#F8FAF7]/50 flex items-center justify-between text-xs text-gray-600">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-gray-800 truncate">
                    {activeConversationTitle}
                  </span>
                  <span className="text-[11px] text-gray-400 shrink-0">
                    ({messages.length} messages)
                  </span>
                </div>
                <button
                  onClick={handleNewChat}
                  className="text-[11px] text-[#6B8E7B] hover:underline font-semibold shrink-0 cursor-pointer"
                >
                  Start New
                </button>
              </div>
            )}

            {/* Dialogue Viewport */}
            <div
              role="log"
              aria-live="polite"
              className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4"
            >
              {loadingConversation ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-[#6B8E7B]" />
                  <span className="text-xs font-medium">Loading dialogue...</span>
                </div>
              ) : messages.length === 0 ? (
                /* ================================================== */
                /* 4. MINIMAL NEW CHAT WELCOME SCREEN                 */
                /* ================================================== */
                <div className="flex-1 flex flex-col items-center justify-center py-10 px-4 text-center max-w-lg mx-auto space-y-6 animate-fade-slide-up">
                  {/* Gentle Icon */}
                  <div className="w-12 h-12 rounded-2xl bg-[#EBF1ED] text-[#6B8E7B] flex items-center justify-center shadow-2xs">
                    <Sparkles className="w-6 h-6" />
                  </div>

                  {/* Greeting Typography */}
                  <div className="space-y-2">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#1E293B] tracking-tight">
                      {displayName ? `Hi, ${displayName}!` : 'Hi!'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-md mx-auto">
                      {displayName
                        ? "I am your WellSync AI Assistant. I can answer your questions about food, healthy meals, and everyday nutrition in simple words."
                        : "I am your WellSync AI Assistant. How can I help you today?"}
                    </p>
                  </div>

                  {/* Redesigned Suggested Questions */}
                  <div className="w-full pt-2 space-y-2.5">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block text-left sm:text-center">
                      EXAMPLES TO ASK
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                      {SUGGESTED_PROMPTS.map((prompt, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendMessage(prompt)}
                          disabled={loading}
                          className="text-xs text-gray-700 hover:text-[#6B8E7B] bg-white hover:bg-[#EBF1ED]/70 border border-gray-200/80 hover:border-[#6B8E7B]/40 rounded-xl p-3 transition-all cursor-pointer shadow-2xs hover:shadow-xs group flex items-start justify-between gap-2"
                        >
                          <span className="font-medium leading-snug">{prompt}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#6B8E7B] group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* ================================================== */
                /* 6. CONVERSATION MESSAGE STREAM                     */
                /* ================================================== */
                messages.map((msg) => {
                  const isUser = msg.sender === 'user';

                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && (
                        <div className="w-8 h-8 rounded-xl bg-[#EBF1ED] text-[#6B8E7B] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                          <Bot className="w-4 h-4" />
                        </div>
                      )}

                      <div className={`max-w-xl sm:max-w-2xl space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                        {/* Message Bubble */}
                        <div
                          className={`p-4 sm:p-5 rounded-2xl text-xs sm:text-[13px] leading-relaxed ${
                            isUser
                              ? 'bg-[#6B8E7B] text-white rounded-tr-xs shadow-2xs'
                              : msg.isError
                              ? 'bg-rose-50 text-rose-900 border border-rose-200 rounded-tl-xs'
                              : 'bg-[#F8FAF7] text-[#1E293B] border border-gray-200/80 rounded-tl-xs shadow-2xs'
                          }`}
                        >
                          {/* Main Text Content */}
                          <div className="whitespace-pre-line font-normal leading-relaxed">
                            {msg.text}
                          </div>

                          {/* 7. Grounding Status Notice for Genuine AI Answers */}
                          {!isUser && !msg.isError && (
                            <div className="mt-3 pt-2.5 border-t border-gray-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              {msg.grounded ? (
                                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 bg-emerald-50/80 px-2 py-0.5 rounded-md border border-emerald-200/60">
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                  Checked with trusted sources
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 bg-amber-50/80 px-2 py-0.5 rounded-md border border-amber-200/60">
                                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                                  Could not find enough details in sources
                                </span>
                              )}

                              {msg.retrieval?.engine && (
                                <span className="text-gray-400 text-[10px]">
                                  Source Search Verified
                                </span>
                              )}
                            </div>
                          )}

                          {/* 7. Authoritative Sources & Citations */}
                          {!isUser && Array.isArray(msg.citations) && msg.citations.length > 0 && (
                            <div className="mt-3 space-y-2 pt-2 border-t border-gray-200/60">
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                                <BookOpen className="w-3 h-3 text-[#6B8E7B]" />
                                <span>Where this information comes from ({msg.citations.length}):</span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {msg.citations.map((cite, idx) => {
                                  const hasSafeUrl = isSafeUrl(cite.sourceUrl);

                                  return (
                                    <div
                                      key={idx}
                                      className="bg-white p-2.5 rounded-xl border border-gray-200/80 shadow-2xs space-y-1 hover:border-[#6B8E7B]/40 transition-colors"
                                    >
                                      <div className="flex items-start justify-between gap-1.5">
                                        <span className="font-semibold text-[#1E293B] text-[11px] block line-clamp-1">
                                          {cite.sourceTitle || 'Public Health Reference'}
                                        </span>

                                        {cite.score && (
                                          <span className="shrink-0 text-[9px] font-medium px-1.5 py-0.5 rounded bg-[#EBF1ED] text-[#6B8E7B]">
                                            {Math.round(cite.score * 100)}% Match
                                          </span>
                                        )}
                                      </div>

                                      {cite.excerpt && (
                                        <p className="text-[10px] text-gray-500 italic leading-snug line-clamp-2">
                                          "{cite.excerpt}"
                                        </p>
                                      )}

                                      {hasSafeUrl ? (
                                        <a
                                          href={cite.sourceUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 text-[10px] text-[#6B8E7B] hover:text-[#567564] hover:underline font-semibold pt-0.5"
                                        >
                                          <span>Read Source</span>
                                          <ExternalLink className="w-2.5 h-2.5" />
                                        </a>
                                      ) : (
                                        <span className="text-[9px] text-gray-400 block pt-0.5">
                                          Source: {cite.documentId || 'Medical Source'}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>

                        <span className={`text-[10px] text-gray-400 block px-1 ${isUser ? 'text-right' : 'text-left'}`}>
                          {msg.time}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Generating Loading State */}
              {loading && (
                <div className="flex gap-3 justify-start animate-in fade-in">
                  <div className="w-8 h-8 rounded-xl bg-[#EBF1ED] text-[#6B8E7B] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-[#F8FAF7] p-3 rounded-2xl border border-gray-200/80 flex items-center gap-2.5 shadow-2xs">
                    <RefreshCw className="w-3.5 h-3.5 text-[#6B8E7B] animate-spin" />
                    <span className="text-xs text-[#64748B] font-medium">
                      Searching verified sources and writing your answer...
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Compact Suggested Questions Strip (when active messages exist) */}
            {messages.length > 0 && (
              <div className="px-4 py-2 border-t border-gray-100 bg-[#F8FAF7]/60 overflow-x-auto scrollbar-none flex items-center gap-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider shrink-0">
                  EXAMPLES TO ASK:
                </span>
                {SUGGESTED_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(prompt)}
                    disabled={loading}
                    className="shrink-0 text-[11px] text-gray-600 bg-white hover:bg-[#EBF1ED] hover:text-[#6B8E7B] border border-gray-200/80 rounded-lg px-2.5 py-1 transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* ====================================================== */}
            {/* 8. MESSAGE COMPOSER                                    */}
            {/* ====================================================== */}
            <div className="p-3 sm:p-4 bg-white border-t border-gray-100 flex items-end gap-2.5">
              <div className="flex-1 relative">
                <label htmlFor="rag-query-input" className="sr-only">
                  Ask a wellness or nutrition question
                </label>
                <textarea
                  id="rag-query-input"
                  ref={textareaRef}
                  rows={1}
                  placeholder="Ask about nutrition, meals, or healthy food choices..."
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={loading}
                  maxLength={500}
                  className="w-full px-4 py-2.5 sm:py-3 bg-[#F8FAF7] border border-gray-200/80 rounded-xl text-xs sm:text-sm focus:ring-1 focus:ring-[#6B8E7B] focus:border-[#6B8E7B] focus:outline-none resize-none max-h-32 leading-relaxed placeholder-gray-400"
                />
              </div>

              <button
                onClick={() => handleSendMessage()}
                disabled={!inputQuery.trim() || loading}
                aria-label="Send wellness question"
                className="p-2.5 sm:p-3 rounded-xl bg-[#6B8E7B] hover:bg-[#567564] text-white disabled:opacity-40 transition-all cursor-pointer shadow-xs shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B8E7B]/50"
              >
                {loading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 9. CONFIRMATION MODALS                                       */}
      {/* ============================================================ */}

      {/* Delete Single Conversation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">Delete Conversation</h3>
                <p className="text-xs text-[#64748B]">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-[#1E293B]">
                "{deleteTarget.title}"
              </span>
              ? This conversation and its answers will be removed.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors cursor-pointer shadow-xs"
              >
                Delete Conversation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All History Modal */}
      {showClearAllModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1E293B]">Delete All Chat History</h3>
                <p className="text-xs text-[#64748B]">Clear all conversations</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Are you sure you want to delete all past conversations? All your chat history will be cleared.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowClearAllModal(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmClearAll}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors cursor-pointer shadow-xs"
              >
                Delete All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
