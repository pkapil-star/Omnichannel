'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Inbox as InboxIcon, MessageCircle, Mail, Filter } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import { RouteChip, IntentChip, SentimentChip } from '../../components/Chips';
import { useMockAPI } from '../../hooks/useMockAPI';

function ChannelIcon({ channel }) {
  if (channel === 'whatsapp') return <span title="WhatsApp" className="text-success text-xs font-bold">WA</span>;
  if (channel === 'gmail')    return <Mail size={12} className="text-danger" />;
  return <MessageCircle size={12} className="text-info" />;
}

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function InboxPage() {
  const router = useRouter();
  const api = useMockAPI();
  const [search, setSearch]     = useState('');
  const [route, setRoute]       = useState('');
  const [channel, setChannel]   = useState('');

  const conversations = api.getConversations({ search, route, channel });

  return (
    <div className="flex min-h-screen bg-bg-primary">
      <Sidebar />

      <main className="flex-1 md:ml-56 pb-16 md:pb-0">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-bg-secondary border-b border-border-col px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <InboxIcon size={18} className="text-accent" />
              <h1 className="text-text-primary font-semibold text-base">Inbox</h1>
              <span className="ml-1 text-xs bg-accent text-bg-primary font-bold px-2 py-0.5 rounded-full">
                {conversations.filter(c => c.unread).length}
              </span>
            </div>
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              className="w-full bg-bg-surface border border-border-col rounded-lg pl-9 pr-4 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
              placeholder="Search conversations..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Filters */}
          <div className="flex gap-2 flex-wrap">
            <Filter size={12} className="text-text-muted self-center" />
            {['', 'auto', 'push', 'queue'].map(r => (
              <button
                key={r}
                onClick={() => setRoute(r)}
                className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                  route === r
                    ? 'bg-accent text-bg-primary border-accent font-semibold'
                    : 'border-border-col text-text-secondary hover:border-accent hover:text-accent'
                }`}
              >
                {r === '' ? 'All' : r === 'auto' ? 'Auto 🤖' : r === 'push' ? 'Push 🔔' : 'Queue ⏳'}
              </button>
            ))}
            <div className="w-px bg-border-col mx-1" />
            {['', 'whatsapp', 'gmail'].map(ch => (
              <button
                key={ch}
                onClick={() => setChannel(ch)}
                className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                  channel === ch
                    ? 'bg-accent text-bg-primary border-accent font-semibold'
                    : 'border-border-col text-text-secondary hover:border-accent hover:text-accent'
                }`}
              >
                {ch === '' ? 'All channels' : ch === 'whatsapp' ? 'WhatsApp' : 'Gmail'}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation list */}
        <div className="divide-y divide-border-col">
          <AnimatePresence>
            {conversations.length === 0 && (
              <div className="p-10 text-center text-text-muted text-sm">No conversations match your filters.</div>
            )}
            {conversations.map((conv, i) => (
              <motion.div
                key={conv.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => router.push(`/conversation/${conv.id}`)}
                className={`flex items-start gap-3 px-5 py-4 cursor-pointer transition-colors hover:bg-bg-surface-hover ${
                  conv.unread ? 'bg-bg-surface' : 'bg-bg-primary'
                }`}
              >
                {/* Avatar */}
                <div className="w-9 h-9 rounded-full bg-bg-elevated flex-shrink-0 flex items-center justify-center font-semibold text-sm text-accent">
                  {conv.customerName[0]}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <div className="flex items-center gap-1.5">
                      <ChannelIcon channel={conv.channel} />
                      <span className={`text-sm font-medium ${conv.unread ? 'text-text-primary' : 'text-text-secondary'}`}>
                        {conv.customerName}
                      </span>
                      {conv.unread && <span className="w-2 h-2 rounded-full bg-accent flex-shrink-0" />}
                    </div>
                    <span className="text-xs text-text-muted flex-shrink-0">{formatTime(conv.timestamp)}</span>
                  </div>

                  <p className="text-xs text-text-secondary truncate mb-2">{conv.lastMessage}</p>

                  <div className="flex flex-wrap gap-1.5">
                    <RouteChip route={conv.route} />
                    <IntentChip intent={conv.intent} />
                    <SentimentChip sentiment={conv.sentiment} />
                    <span className="text-xs text-text-muted self-center">{Math.round(conv.confidence * 100)}%</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
