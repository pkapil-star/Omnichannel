'use client';
import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  MessageSquare,
  Mail,
  Smartphone,
  Send,
  CheckCircle,
  Sparkles,
  Layers,
  Inbox as InboxIcon,
  Bot,
  User,
  Check,
  Clock,
  ArrowRight
} from 'lucide-react';
import { InstagramIcon } from '../../components/InstagramIcon';
import Sidebar from '../../components/Sidebar';
import { RouteChip, IntentChip, SentimentChip, ConfidenceBar } from '../../components/Chips';
import { useMockAPI } from '../../hooks/useMockAPI';

function ChannelBadge({ channel }) {
  if (channel === 'whatsapp') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#128C7E] bg-[#E8F8F5] border border-[#A2E9DC] px-1.5 py-0.2 rounded-md">
        <MessageSquare size={10} /> WhatsApp
      </span>
    );
  }
  if (channel === 'instagram') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#C13584] bg-[#FCE4EC] border border-[#F8BBD0] px-1.5 py-0.2 rounded-md">
        <InstagramIcon size={10} /> Instagram
      </span>
    );
  }
  if (channel === 'gmail') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#D93025] bg-[#FCE8E6] border border-[#F6AEA9] px-1.5 py-0.2 rounded-md">
        <Mail size={10} /> Gmail
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1A5AA0] bg-app-blue-soft border border-app-blue/40 px-1.5 py-0.2 rounded-md">
      <Smartphone size={10} /> Messages
    </span>
  );
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function InboxPage() {
  const api = useMockAPI();
  const [selectedChannel, setSelectedChannel] = useState('all');
  const [search, setSearch] = useState('');
  const [routeFilter, setRouteFilter] = useState('');

  // Fetch all base conversations
  const allConversations = api.getConversations();

  // Calculate unread badge counts for each platform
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

  // Filter conversations according to current platform, search, and route
  const filteredConversations = useMemo(() => {
    let list = allConversations;
    if (selectedChannel !== 'all') {
      list = list.filter(c => c.channel === selectedChannel);
    }
    if (routeFilter) {
      list = list.filter(c => c.route === routeFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(c => 
        c.customerName.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allConversations, selectedChannel, routeFilter, search]);

  // Selected conversation ID
  const [selectedId, setSelectedId] = useState(allConversations[0]?.id || 'conv_001');

  // Track conversation reply updates & resolved status in local state
  const [threads, setThreads] = useState({});
  const [replyInput, setReplyInput] = useState('');
  const [resolvedMap, setResolvedMap] = useState({});
  const messagesEndRef = useRef(null);

  // Sync selection if list changes and current selection is not visible
  useEffect(() => {
    if (filteredConversations.length > 0) {
      const exists = filteredConversations.some(c => c.id === selectedId);
      if (!exists) {
        setSelectedId(filteredConversations[0].id);
      }
    }
  }, [filteredConversations, selectedId]);

  // Load message thread for active conversation
  useEffect(() => {
    if (selectedId && !threads[selectedId]) {
      setThreads(prev => ({
        ...prev,
        [selectedId]: api.getMessages(selectedId)
      }));
    }
  }, [selectedId, api, threads]);

  // Auto-scroll to bottom on thread change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threads, selectedId]);

  const activeConv = allConversations.find(c => c.id === selectedId);
  const activeMessages = selectedId ? (threads[selectedId] || api.getMessages(selectedId)) : [];
  const isResolved = selectedId ? (resolvedMap[selectedId] ?? activeConv?.resolved) : false;

  const handleSend = () => {
    if (!replyInput.trim() || !selectedId) return;

    const newMsg = {
      id: `rep_${Date.now()}`,
      conversationId: selectedId,
      sender: 'owner',
      text: replyInput.trim(),
      timestamp: new Date().toISOString()
    };

    setThreads(prev => ({
      ...prev,
      [selectedId]: [...(prev[selectedId] || api.getMessages(selectedId)), newMsg]
    }));
    setReplyInput('');
  };

  const handleResolve = () => {
    if (!selectedId) return;
    setResolvedMap(prev => ({ ...prev, [selectedId]: true }));
  };

  const channelNames = {
    all: 'All Omnichannel Messages',
    whatsapp: 'WhatsApp Direct Messages',
    instagram: 'Instagram Direct Messages',
    gmail: 'Gmail Customer Inquiries',
    sms: 'SMS & Contact Messages',
  };

  return (
    <div className="flex h-screen w-screen bg-app-cream text-app-text-main overflow-hidden font-sans">
      {/* 1. Primary Left Navigation Bar (Platform selector) */}
      <Sidebar 
        activeChannel={selectedChannel} 
        onSelectChannel={setSelectedChannel}
        channelCounts={channelCounts}
      />

      {/* 2. Middle Pane: Compact Customer Message List */}
      <section className="w-full md:w-80 lg:w-96 h-screen flex flex-col bg-app-cream-light border-r border-app-cream-muted/60 flex-shrink-0 z-10 shadow-sm">
        {/* Pane Top Header */}
        <div className="p-4 border-b border-app-cream-muted/50 bg-app-cream-light flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-bold text-sm tracking-tight text-app-brown">
                {selectedChannel === 'all' ? 'Unified Inbox' : selectedChannel.toUpperCase()}
              </h1>
              <p className="text-[11px] text-app-text-muted">
                {filteredConversations.length} conversation{filteredConversations.length !== 1 ? 's' : ''}
              </p>
            </div>
            {channelCounts[selectedChannel] > 0 && (
              <span className="text-[11px] font-bold bg-app-blue text-app-brown px-2 py-0.5 rounded-full shadow-sm">
                {channelCounts[selectedChannel]} new
              </span>
            )}
          </div>

          {/* Search Field */}
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-text-muted" />
            <input
              type="text"
              placeholder="Search customer name or text..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-app-cream/70 border border-app-cream-muted rounded-xl pl-8 pr-3 py-1.5 text-xs text-app-text-main placeholder:text-app-text-subtle focus:outline-none focus:border-app-blue focus:bg-white transition-all shadow-inner"
            />
          </div>

          {/* Decision Route Filter Badges */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar text-[11px]">
            {[
              { id: '', label: 'All' },
              { id: 'auto', label: 'Auto 🤖' },
              { id: 'push', label: 'Push 🔔' },
              { id: 'queue', label: 'Queue ⏳' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setRouteFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-all border ${
                  routeFilter === f.id
                    ? 'bg-app-brown text-app-cream-light border-app-brown shadow-sm'
                    : 'bg-app-cream/80 text-app-text-muted border-app-cream-muted hover:border-app-text-muted'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Conversation Items */}
        <div className="flex-1 overflow-y-auto divide-y divide-app-cream-muted/40 bg-app-cream-light">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-app-text-muted">
              No conversations in {selectedChannel === 'all' ? 'this view' : selectedChannel}.
            </div>
          ) : (
            filteredConversations.map(conv => {
              const isSelected = conv.id === selectedId;
              const hasResolved = resolvedMap[conv.id] ?? conv.resolved;

              return (
                <div
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  className={`group relative p-3.5 cursor-pointer transition-all border-l-4 ${
                    isSelected
                      ? 'bg-app-blue-soft border-app-blue shadow-sm'
                      : 'border-transparent hover:bg-app-cream/50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Customer Initials Avatar */}
                    <div className="w-8 h-8 rounded-full bg-app-cream-dark/60 border border-app-cream-muted flex items-center justify-center font-bold text-xs text-app-brown flex-shrink-0 shadow-sm">
                      {conv.customerName[0]}
                    </div>

                    {/* Metadata & Message Snippet */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className={`text-xs font-bold truncate ${
                            isSelected ? 'text-app-brown' : 'text-app-text-main'
                          }`}>
                            {conv.customerName}
                          </span>
                          {conv.unread && (
                            <span className="w-2 h-2 rounded-full bg-app-blue flex-shrink-0" />
                          )}
                        </div>
                        <span className="text-[10px] text-app-text-subtle font-medium flex-shrink-0">
                          {formatTime(conv.timestamp)}
                        </span>
                      </div>

                      <p className="text-[11px] text-app-text-muted truncate mb-2 leading-relaxed">
                        {conv.lastMessage}
                      </p>

                      {/* Tag Chips */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <ChannelBadge channel={conv.channel} />
                        <RouteChip route={conv.route} />
                        {hasResolved && (
                          <span className="text-[10px] text-status-success font-semibold flex items-center gap-0.5">
                            <Check size={10} /> Done
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 3. Right Pane: Expanded Detail & Active Chat Thread */}
      <section className="flex-1 h-screen flex flex-col bg-app-cream overflow-hidden">
        {activeConv ? (
          <>
            {/* Top Detail Navigation Header */}
            <header className="px-6 py-4 border-b border-app-cream-muted/60 bg-app-cream-light flex items-center justify-between z-10 flex-shrink-0 shadow-sm">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-app-brown text-app-cream-light flex items-center justify-center font-bold text-sm shadow-md">
                  {activeConv.customerName[0]}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-app-brown">{activeConv.customerName}</h2>
                    <ChannelBadge channel={activeConv.channel} />
                    {isResolved && (
                      <span className="text-[10px] bg-status-success-bg text-status-success border border-status-success/30 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                        <CheckCircle size={10} /> Resolved
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <RouteChip route={activeConv.route} />
                    <IntentChip intent={activeConv.intent} />
                    <SentimentChip sentiment={activeConv.sentiment} />
                    <ConfidenceBar value={activeConv.confidence} />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                {!isResolved && (
                  <button
                    onClick={handleResolve}
                    className="flex items-center gap-1.5 text-xs bg-app-cream hover:bg-status-success-bg hover:text-status-success border border-app-cream-muted px-3.5 py-1.5 rounded-xl font-medium transition-all shadow-sm"
                  >
                    <CheckCircle size={14} />
                    <span>Mark Resolved</span>
                  </button>
                )}
              </div>
            </header>

            {/* AI Decision Context Bar */}
            <div className="px-6 py-2.5 bg-app-cream-light/70 border-b border-app-cream-muted/40 flex items-center justify-between text-xs text-app-text-muted">
              <div className="flex items-center gap-2">
                <Sparkles size={13} className="text-app-blue fill-app-blue" />
                <span>
                  <strong className="text-app-brown">Gate Assessment:</strong>{' '}
                  {activeConv.route === 'auto'
                    ? 'All 3 conditions passed — Auto-replied by Gemini'
                    : activeConv.route === 'push'
                    ? 'Urgent / Negative sentiment flagged — Owner push sent'
                    : 'Low confidence / Booking request — Held in queue'}
                </span>
              </div>
              <span className="text-[11px] font-mono text-app-text-subtle">Ref: {activeConv.id}</span>
            </div>

            {/* Chat Thread Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-app-cream">
              {activeMessages.map((msg, idx) => {
                const isCustomer = msg.sender === 'customer';
                const isAuto = msg.sender === 'auto';
                const isOwner = msg.sender === 'owner';

                return (
                  <motion.div
                    key={msg.id || idx}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}
                  >
                    {/* Timestamp & Label */}
                    <div className="flex items-center gap-1.5 text-[11px] text-app-text-subtle mb-1 px-1">
                      {isCustomer ? (
                        <>
                          <User size={11} className="text-app-text-muted" />
                          <span>{activeConv.customerName}</span>
                        </>
                      ) : isAuto ? (
                        <>
                          <Bot size={12} className="text-[#1A5AA0]" />
                          <span className="font-semibold text-[#1A5AA0]">AI Automated Answer</span>
                        </>
                      ) : (
                        <>
                          <User size={11} className="text-app-brown" />
                          <span className="font-semibold text-app-brown">You (Owner)</span>
                        </>
                      )}
                      <span>•</span>
                      <span>{formatTime(msg.timestamp)}</span>
                    </div>

                    {/* Chat Bubble */}
                    <div
                      className={`max-w-md lg:max-w-lg rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm ${
                        isCustomer
                          ? 'bg-app-cream-light text-app-text-main border border-app-cream-muted/70 rounded-tl-sm'
                          : isAuto
                          ? 'bg-app-blue-soft text-app-text-main border border-app-blue/40 rounded-tr-sm'
                          : 'bg-app-brown text-app-cream-light font-medium rounded-tr-sm shadow-md'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {/* RAG Knowledge match tag under customer message */}
                    {isCustomer && (msg.intent || msg.faqMatch) && (
                      <div className="flex items-center gap-1.5 mt-1.5 px-1">
                        {msg.faqMatch && (
                          <span className="text-[10px] text-[#1A5AA0] bg-app-blue-soft border border-app-blue/50 px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                            <Sparkles size={9} /> Matched FAQ: &quot;{msg.faqMatch}&quot;
                          </span>
                        )}
                        {msg.intent && <IntentChip intent={msg.intent} />}
                        {msg.sentiment && <SentimentChip sentiment={msg.sentiment} />}
                      </div>
                    )}
                  </motion.div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Bottom Interactive Reply Input */}
            <footer className="p-4 bg-app-cream-light border-t border-app-cream-muted/60 z-10 flex-shrink-0">
              {isResolved && (
                <div className="mb-2 text-center text-xs text-status-success font-medium flex items-center justify-center gap-1">
                  <CheckCircle size={13} /> Thread marked as resolved.
                </div>
              )}
              <div className="flex items-center gap-2 bg-app-cream border border-app-cream-muted rounded-2xl px-3.5 py-2 focus-within:border-app-blue focus-within:bg-white transition-all shadow-inner">
                <textarea
                  value={replyInput}
                  onChange={e => setReplyInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={`Reply via ${activeConv.channel.toUpperCase()}... (Press Enter)`}
                  rows={1}
                  className="flex-1 bg-transparent text-xs text-app-text-main placeholder:text-app-text-subtle focus:outline-none resize-none max-h-24 py-1"
                />
                <button
                  onClick={handleSend}
                  disabled={!replyInput.trim()}
                  className="bg-app-blue hover:bg-app-blue-hover disabled:opacity-40 disabled:cursor-not-allowed text-app-brown font-bold p-2 rounded-xl transition-all shadow-sm"
                  title="Send reply"
                >
                  <Send size={14} />
                </button>
              </div>
            </footer>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-app-text-muted">
            <InboxIcon size={36} className="mb-2 text-app-cream-muted" />
            <p className="text-xs">Select a message from the left to start viewing</p>
          </div>
        )}
      </section>
    </div>
  );
}
