'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Send, CheckCircle } from 'lucide-react';
import Sidebar from '../../../components/Sidebar';
import { IntentChip, SentimentChip, ConfidenceBar, RouteChip } from '../../../components/Chips';
import { useMockAPI } from '../../../hooks/useMockAPI';

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function ConversationClient({ id }) {
  const router = useRouter();
  const api = useMockAPI();
  const conversations = api.getConversations();
  const conv = conversations.find(c => c.id === id);
  const [msgs, setMsgs] = useState(api.getMessages(id));
  const [reply, setReply] = useState('');
  const [resolved, setResolved] = useState(conv?.resolved || false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  if (!conv) return (
    <div className="flex min-h-screen bg-bg-primary items-center justify-center text-text-muted">
      Conversation not found.
    </div>
  );

  function sendReply() {
    if (!reply.trim()) return;
    setMsgs(prev => [...prev, {
      id: `local_${Date.now()}`,
      conversationId: id,
      sender: 'owner',
      text: reply.trim(),
      timestamp: new Date().toISOString(),
    }]);
    setReply('');
  }

  return (
    <div className="flex min-h-screen bg-bg-primary">
      <Sidebar />

      <main className="flex-1 md:ml-56 flex flex-col h-screen pb-16 md:pb-0">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-bg-secondary border-b border-border-col px-4 py-3 flex items-center gap-3">
          <button onClick={() => router.back()} className="text-text-secondary hover:text-accent transition-colors">
            <ArrowLeft size={18} />
          </button>
          <div className="w-8 h-8 rounded-full bg-bg-elevated flex items-center justify-center font-semibold text-sm text-accent">
            {conv.customerName[0]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-text-primary">{conv.customerName}</span>
              <span className="text-xs text-text-muted capitalize">{conv.channel}</span>
            </div>
            <div className="flex gap-1.5 mt-0.5 flex-wrap">
              <RouteChip route={conv.route} />
              <IntentChip intent={conv.intent} />
              <SentimentChip sentiment={conv.sentiment} />
              <ConfidenceBar value={conv.confidence} />
            </div>
          </div>
          {!resolved && (
            <button
              onClick={() => setResolved(true)}
              className="flex items-center gap-1.5 text-xs bg-success/20 hover:bg-success/30 text-success border border-success/30 px-3 py-1.5 rounded-lg transition-colors"
            >
              <CheckCircle size={13} />
              Resolve
            </button>
          )}
          {resolved && (
            <span className="text-xs text-success font-medium flex items-center gap-1">
              <CheckCircle size={13} /> Resolved
            </span>
          )}
        </div>

        {/* Message thread */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
          {msgs.map((msg, i) => {
            const isCustomer = msg.sender === 'customer';
            const isAuto     = msg.sender === 'auto';
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}
              >
                {/* Sender tag */}
                <span className="text-xs text-text-muted mb-1 px-1">
                  {isCustomer ? conv.customerName : isAuto ? 'Auto 🤖' : 'Owner 👤'}
                </span>

                {/* Bubble */}
                <div className={`max-w-xs md:max-w-md lg:max-w-lg rounded-2xl px-4 py-2.5 text-sm ${
                  isCustomer
                    ? 'bg-bg-surface text-text-primary rounded-tl-sm'
                    : isAuto
                    ? 'bg-success/20 text-success border border-success/30 rounded-tr-sm'
                    : 'bg-accent text-bg-primary rounded-tr-sm'
                }`}>
                  {msg.text}
                </div>

                <span className="text-xs text-text-muted mt-1 px-1">{formatTime(msg.timestamp)}</span>

                {/* Classification chips under inbound */}
                {isCustomer && msg.intent && (
                  <div className="flex gap-1.5 mt-1 px-1 flex-wrap">
                    <IntentChip intent={msg.intent} />
                    <SentimentChip sentiment={msg.sentiment} />
                    {msg.confidence && <ConfidenceBar value={msg.confidence} />}
                    {msg.faqMatch && (
                      <span className="text-xs text-info bg-info/10 border border-info/20 px-2 py-0.5 rounded-full">
                        📎 {msg.faqMatch}
                      </span>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Reply box */}
        {!resolved && (
          <div className="border-t border-border-col bg-bg-secondary px-4 py-3">
            <div className="flex gap-2 items-end">
              <textarea
                value={reply}
                onChange={e => setReply(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                placeholder="Type your reply… (Enter to send, Shift+Enter for new line)"
                rows={2}
                className="flex-1 bg-bg-surface border border-border-col rounded-xl px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent resize-none transition-colors"
              />
              <button
                onClick={sendReply}
                disabled={!reply.trim()}
                className="bg-accent hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed text-bg-primary rounded-xl p-2.5 transition-colors"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        )}
        {resolved && (
          <div className="border-t border-border-col bg-bg-secondary px-4 py-3 text-center text-sm text-text-muted">
            This conversation is resolved.
          </div>
        )}
      </main>
    </div>
  );
}
