'use client';
import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Send, CheckCircle, Check, Sparkles, Inbox as InboxIcon, Bot } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import { PLATFORMS, ROUTES, ROUTE_ORDER, PlatformIcon, PlatformAvatar } from '../../components/Chips';
import { useConversations, useMessages } from '../../hooks/useData';
import { apiConfigured } from '../../lib/api';

function RoutePill({ route, confidence }) {
  const r = ROUTES[route] || ROUTES.queue;
  const Icon = r.icon;
  return (
    <span title={r.why} className={`inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-semibold px-2 py-0.5 rounded-full ${r.cls}`}>
      <Icon size={10} /> {r.label}{confidence != null && <span className="opacity-60">· {Math.round(confidence * 100)}%</span>}
    </span>
  );
}

function formatTime(ts) {
  return ts ? new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
}

export default function InboxPage() {
  const [selectedChannel, setSelectedChannel] = useState('all');
  const [search, setSearch] = useState('');
  const [routeFilter, setRouteFilter] = useState('');

  const { conversations: allConversations, error, markRead, resolve } = useConversations();

  const channelCounts = useMemo(() => {
    const counts = { all: 0, whatsapp: 0, instagram: 0, gmail: 0, sms: 0 };
    allConversations.forEach(c => {
      if (c.unread) {
        counts.all += 1;
        if (counts[c.channel] !== undefined) counts[c.channel] += 1;
      }
    });
    return counts;
  }, [allConversations]);

  const filteredConversations = useMemo(() => {
    let list = allConversations;
    if (selectedChannel !== 'all') list = list.filter(c => c.channel === selectedChannel);
    if (routeFilter) list = list.filter(c => c.route === routeFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(c => c.customerName.toLowerCase().includes(q) || c.lastMessage.toLowerCase().includes(q));
    }
    return list;
  }, [allConversations, selectedChannel, routeFilter, search]);

  const [selectedId, setSelectedId] = useState(allConversations[0]?.id || '');
  const liveMessages = useMessages(selectedId);
  const [localReplies, setLocalReplies] = useState({});  // mock mode only: live mode has no owner reply path yet
  const [replyInput, setReplyInput] = useState('');
  const [resolvedMap, setResolvedMap] = useState({});
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (filteredConversations.length > 0 && !filteredConversations.some(c => c.id === selectedId)) {
      setSelectedId(filteredConversations[0].id);
    }
  }, [filteredConversations, selectedId]);

  const activeConv = allConversations.find(c => c.id === selectedId);
  const activeMessages = [...liveMessages, ...(localReplies[selectedId] || [])];
  const isResolved = selectedId ? (resolvedMap[selectedId] ?? activeConv?.resolved) : false;
  const platform = PLATFORMS[activeConv?.channel] || PLATFORMS.sms;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, selectedId]);

  useEffect(() => {
    if (activeConv?.unread) markRead(selectedId);
  }, [selectedId, activeConv?.unread]);  // eslint-disable-line react-hooks/exhaustive-deps

  const handleSend = () => {
    if (!replyInput.trim() || !selectedId) return;
    const newMsg = {
      id: `rep_${Date.now()}`,
      conversationId: selectedId,
      sender: 'owner',
      text: replyInput.trim(),
      timestamp: new Date().toISOString(),
    };
    setLocalReplies(prev => ({ ...prev, [selectedId]: [...(prev[selectedId] || []), newMsg] }));
    setReplyInput('');
  };

  const handleResolve = () => {
    if (!selectedId) return;
    setResolvedMap(prev => ({ ...prev, [selectedId]: true }));
    resolve(selectedId);
  };

  return (
    <div className="flex h-screen w-screen gap-3 text-app-text-main overflow-hidden font-sans">
      <Sidebar activeChannel={selectedChannel} onSelectChannel={setSelectedChannel} channelCounts={channelCounts} />

      {/* Conversation list */}
      <section className="w-full md:w-80 lg:w-96 my-3 mx-3 md:mx-0 glass flex flex-col flex-shrink-0 overflow-hidden">
        <div className="p-4 pb-3 space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-app-brown">
                {selectedChannel === 'all' ? 'Inbox' : PLATFORMS[selectedChannel].label}
              </h1>
              <p className="text-[11px] text-app-text-muted">{filteredConversations.length} conversations</p>
              {error && <p className="text-[11px] text-status-danger">Can&apos;t reach the server, retrying…</p>}
            </div>
            {channelCounts[selectedChannel] > 0 && (
              <span className="text-[11px] font-bold bg-app-brown text-white px-2.5 py-1 rounded-full shadow-md">
                {channelCounts[selectedChannel]} new
              </span>
            )}
          </div>

          <label className="relative block">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-text-muted" />
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-white/50 border border-white/70 rounded-2xl pl-9 pr-3 py-2 text-xs placeholder:text-app-text-subtle focus:outline-none focus:ring-2 focus:ring-app-blue/60 transition"
            />
          </label>

          {/* Route filter: sliding pill */}
          <div className="flex p-1 rounded-2xl bg-app-brown/5 text-[11px] font-semibold">
            {[{ id: '', label: 'All' }, ...ROUTE_ORDER.map((id) => ({ id, label: ROUTES[id].label }))].map(f => (
              <button key={f.id} onClick={() => setRouteFilter(f.id)}
                className={`relative flex-1 py-1.5 rounded-xl transition-colors ${routeFilter === f.id ? 'text-app-brown' : 'text-app-text-muted hover:text-app-brown'}`}>
                {routeFilter === f.id && (
                  <motion.span layoutId="route-pill" className="absolute inset-0 rounded-xl bg-white shadow-md"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
                )}
                <span className="relative">{f.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2" style={{ perspective: 900 }}>
          {filteredConversations.length === 0 && (
            <div className="p-8 text-center text-xs text-app-text-muted">Nothing here.</div>
          )}
          <AnimatePresence initial={false}>
            {filteredConversations.map(conv => {
              const isSelected = conv.id === selectedId;
              const done = resolvedMap[conv.id] ?? conv.resolved;
              const p = PLATFORMS[conv.channel] || PLATFORMS.sms;
              return (
                <motion.button
                  key={conv.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  whileHover={{ y: -3, rotateX: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedId(conv.id)}
                  className={`w-full text-left p-3 rounded-2xl border transition-colors ${
                    isSelected ? 'bg-white/85 border-white' : 'bg-white/30 border-transparent hover:bg-white/60'
                  }`}
                  style={isSelected ? { boxShadow: `0 12px 30px -12px ${p.color}99` } : undefined}
                >
                  <div className="flex items-start gap-3">
                    <PlatformAvatar name={conv.customerName} channel={conv.channel} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs truncate ${conv.unread ? 'font-bold' : 'font-semibold'}`}>{conv.customerName}</span>
                        <span className="text-[10px] text-app-text-subtle flex-shrink-0">{formatTime(conv.timestamp)}</span>
                      </div>
                      <p className={`text-[11px] truncate mt-0.5 ${conv.unread ? 'text-app-text-main' : 'text-app-text-muted'}`}>{conv.lastMessage}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[10px] font-semibold" style={{ color: p.color }}>via {p.label}</span>
                        <span className="flex items-center gap-1.5">
                          {done && <Check size={12} className="text-status-success" aria-label="Resolved" />}
                          <RoutePill route={conv.route} />
                          {conv.unread && <span className="w-2 h-2 rounded-full bg-app-blue shadow-[0_0_6px_#8EC5FF]" aria-label="Unread" />}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      </section>

      {/* Thread */}
      <section className="hidden md:flex flex-1 my-3 mr-3 glass flex-col overflow-hidden">
        {activeConv ? (
          <>
            <header className="px-6 py-4 flex items-center justify-between border-b border-white/60">
              <div className="flex items-center gap-3.5">
                <PlatformAvatar name={activeConv.customerName} channel={activeConv.channel} size="lg" />
                <div>
                  <h2 className="font-bold text-app-brown">{activeConv.customerName}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[11px] font-semibold whitespace-nowrap" style={{ color: platform.color }}>via {platform.label}</span>
                    <RoutePill route={activeConv.route} confidence={activeConv.confidence} />
                  </div>
                </div>
              </div>
              {isResolved ? (
                <span className="flex items-center gap-1.5 text-xs font-semibold text-status-success"><CheckCircle size={14} /> Resolved</span>
              ) : (
                <button onClick={handleResolve}
                  className="flex items-center gap-1.5 text-xs font-semibold bg-white/70 hover:bg-white border border-white px-3.5 py-2 rounded-2xl shadow-sm transition">
                  <CheckCircle size={14} /> Resolve
                </button>
              )}
            </header>

            {/* Thread backdrop tinted with the platform colour */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4"
              style={{ background: `radial-gradient(60% 50% at 100% 0%, ${platform.color}1f, transparent 70%)` }}>
              {activeMessages.map((msg, idx) => {
                const isCustomer = msg.sender === 'customer';
                const isAuto = msg.sender === 'auto';
                return (
                  <motion.div key={msg.id || idx} initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}>
                    <div className="flex items-center gap-1.5 text-[10px] text-app-text-subtle mb-1 px-1">
                      {isAuto && <span className="flex items-center gap-1 font-semibold text-[#1A5AA0]"><Bot size={11} /> AI reply</span>}
                      {msg.delivered === false && <span>sending…</span>}
                      {msg.delivered === true && <span>✓ sent</span>}
                      {!isCustomer && !isAuto && <span className="font-semibold text-app-brown">You</span>}
                      <span>{formatTime(msg.timestamp)}</span>
                    </div>
                    <div className={`max-w-md lg:max-w-lg rounded-3xl px-4 py-3 text-[13px] leading-relaxed shadow-lg ${
                      isCustomer
                        ? 'bg-white/80 backdrop-blur border border-white rounded-tl-md'
                        : isAuto
                        ? 'bg-gradient-to-br from-app-blue-soft to-app-blue/60 border border-white rounded-tr-md'
                        : 'bg-gradient-to-br from-app-brown-light to-app-brown text-white rounded-tr-md'
                    }`}>
                      {msg.text}
                    </div>
                    {isCustomer && msg.faqMatch && (
                      <span className="mt-1.5 px-1 text-[10px] text-[#1A5AA0] flex items-center gap-1">
                        <Sparkles size={10} /> Matched FAQ: {msg.faqMatch}
                      </span>
                    )}
                  </motion.div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <footer className="p-4">
              <div className="flex items-center gap-2.5 bg-white/70 border border-white rounded-3xl pl-2 pr-2 py-2 shadow-lg focus-within:ring-2 focus-within:ring-app-blue/60 transition">
                <PlatformIcon channel={activeConv.channel} size={11} />
                <textarea
                  value={replyInput}
                  onChange={e => setReplyInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={apiConfigured ? 'AI answers FAQs automatically. Owner replies come later.' : `Reply on ${platform.label}…`}
                  disabled={apiConfigured}
                  rows={1}
                  aria-label="Reply"
                  className="flex-1 bg-transparent text-[13px] placeholder:text-app-text-subtle focus:outline-none resize-none max-h-24 py-1"
                />
                <motion.button whileTap={{ scale: 0.9 }} onClick={handleSend} disabled={apiConfigured || !replyInput.trim()}
                  className="bg-app-brown text-white p-2.5 rounded-2xl disabled:opacity-30 disabled:cursor-not-allowed shadow-md" title="Send reply">
                  <Send size={14} />
                </motion.button>
              </div>
            </footer>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-app-text-muted">
            <InboxIcon size={36} className="mb-2 opacity-40" />
            <p className="text-xs">Pick a conversation</p>
          </div>
        )}
      </section>
    </div>
  );
}
