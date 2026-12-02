'use client';
import { motion } from 'framer-motion';
import { MessageSquare, Gauge, CheckCircle, Sparkles } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import { PLATFORMS, ROUTES, ROUTE_ORDER, PlatformIcon } from '../../components/Chips';
import { useConversations, useGateLogs } from '../../hooks/useData';
import { apiConfigured } from '../../lib/api';

// shortcut: sample FAQ hit counts until the dashboard API serves gate_logs with the matched FAQ
const TOP_FAQS = [
  { faq: 'Sunday hours', hits: 14 },
  { faq: 'Facial price', hits: 9 },
  { faq: 'Parking', hits: 8 },
  { faq: 'Balayage', hits: 7 },
  { faq: 'Haircut price', hits: 6 },
];

const rise = (i) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.06 } });

function Bar({ pct, className, style, delay = 0 }) {
  return (
    <div className="h-2.5 rounded-full bg-app-brown/5 overflow-hidden">
      <motion.div className={`h-full rounded-full ${className || ''}`} style={style}
        initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, delay, ease: 'easeOut' }} />
    </div>
  );
}

function Ring({ pct }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="w-36 h-36 -rotate-90" aria-hidden="true">
      <defs>
        <linearGradient id="ring" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#8EC5FF" /><stop offset="100%" stopColor="#25D366" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(59,36,24,0.08)" strokeWidth="12" />
      <motion.circle cx="60" cy="60" r={r} fill="none" stroke="url(#ring)" strokeWidth="12" strokeLinecap="round"
        strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct / 100) }}
        transition={{ duration: 1.2, ease: 'easeOut' }} />
    </svg>
  );
}

export default function AnalyticsPage() {
  const { conversations } = useConversations();
  const logs = useGateLogs();
  const total = logs.length;
  const count = (route) => logs.filter((l) => l.route === route).length;
  const [autoCount, pushCount, queueCount] = ROUTE_ORDER.map(count);
  const avgConf = total ? logs.reduce((s, l) => s + l.confidence, 0) / total : 0;
  const resolved = conversations.filter(c => c.resolved).length;
  const autoRate = total ? Math.round((autoCount / total) * 100) : 0;
  const routeCounts = { auto: autoCount, push: pushCount, queue: queueCount };

  const channels = Object.keys(PLATFORMS).map(id => ({ id, count: conversations.filter(c => c.channel === id).length }));
  const maxChannel = Math.max(1, ...channels.map(c => c.count));
  const maxFaq = TOP_FAQS[0].hits;

  const stats = [
    { label: 'Conversations', value: conversations.length, icon: MessageSquare },
    { label: 'Avg confidence', value: `${Math.round(avgConf * 100)}%`, icon: Gauge },
    { label: 'Resolved', value: resolved, icon: CheckCircle },
  ];

  return (
    <div className="flex h-screen w-screen gap-3 text-app-text-main overflow-hidden font-sans">
      <Sidebar activeChannel="all" />

      <main className="flex-1 h-screen overflow-y-auto px-4 md:pl-1 md:pr-4 py-4 pb-24 md:pb-4 space-y-4" style={{ perspective: 1200 }}>
        <motion.header {...rise(0)} className="px-2 pt-2">
          <h1 className="text-2xl font-bold tracking-tight text-app-brown">Performance</h1>
          <p className="text-xs text-app-text-muted">How the AI gate handled your messages</p>
        </motion.header>

        {/* Hero: auto-reply ring + gate routes */}
        <div className="grid lg:grid-cols-5 gap-4">
          <motion.div {...rise(1)} whileHover={{ rotateY: -4, rotateX: 3 }}
            className="lg:col-span-2 glass-dark p-6 flex items-center gap-6">
            <div className="relative">
              <Ring pct={autoRate} />
              <div className="absolute inset-0 grid place-items-center">
                <span className="text-3xl font-bold text-white">{autoRate}%</span>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-app-blue text-xs font-semibold"><Sparkles size={13} /> Auto-reply rate</div>
              <p className="text-white text-lg font-semibold mt-1 leading-snug">{autoCount} of {total} messages answered by AI</p>
              <p className="text-app-cream/60 text-xs mt-2">Only confident FAQ matches are auto-replied</p>
            </div>
          </motion.div>

          <div className="lg:col-span-3 grid sm:grid-cols-3 gap-4">
            {ROUTE_ORDER.map((id, i) => {
              const r = ROUTES[id];
              const Icon = r.icon;
              const n = routeCounts[id];
              return (
                <motion.div key={id} {...rise(i + 2)} whileHover={{ y: -6, rotateX: 6 }} className="glass p-5 flex flex-col justify-between">
                  <span className="w-10 h-10 rounded-2xl grid place-items-center text-white shadow-lg"
                    style={{ background: `linear-gradient(135deg, ${r.color}cc, ${r.color})`, boxShadow: `0 10px 24px -8px ${r.color}` }}>
                    <Icon size={18} />
                  </span>
                  <div className="mt-6">
                    <p className="text-3xl font-bold text-app-brown">{n}</p>
                    <p className="text-xs text-app-text-muted mb-3">{r.label}</p>
                    <Bar pct={total ? (n / total) * 100 : 0} style={{ background: r.color }} delay={0.2 + i * 0.1} />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Small stats */}
        <div className="grid grid-cols-3 gap-4">
          {stats.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div key={s.label} {...rise(i + 5)} whileHover={{ y: -4 }} className="glass px-5 py-4 flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-white/70 grid place-items-center text-app-brown"><Icon size={16} /></span>
                <div>
                  <p className="text-xl font-bold text-app-brown leading-none">{s.value}</p>
                  <p className="text-[11px] text-app-text-muted mt-1">{s.label}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Channels + FAQs */}
        <div className="grid md:grid-cols-2 gap-4">
          <motion.section {...rise(8)} className="glass p-6">
            <h2 className="text-sm font-bold text-app-brown mb-5">Messages by platform</h2>
            <div className="space-y-4">
              {channels.map((ch, i) => {
                const p = PLATFORMS[ch.id];
                return (
                  <motion.div key={ch.id} whileHover={{ x: 4 }} className="flex items-center gap-3">
                    <PlatformIcon channel={ch.id} size={10} />
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-semibold">{p.label}</span>
                        <span className="text-app-text-muted">{ch.count}</span>
                      </div>
                      <Bar pct={(ch.count / maxChannel) * 100} className={`bg-gradient-to-r ${p.gradient}`} delay={0.3 + i * 0.1} />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.section>

          {!apiConfigured && (
            <motion.section {...rise(9)} className="glass p-6">
              <h2 className="text-sm font-bold text-app-brown mb-5">Most asked FAQs</h2>
              <ol className="space-y-4">
                {TOP_FAQS.map((f, i) => (
                  <motion.li key={f.faq} whileHover={{ x: 4 }} className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-xl bg-app-brown text-white text-[11px] font-bold grid place-items-center shadow-md">{i + 1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-semibold">{f.faq}</span>
                        <span className="text-app-text-muted">{f.hits}</span>
                      </div>
                      <Bar pct={(f.hits / maxFaq) * 100} className="bg-gradient-to-r from-app-brown-light to-app-blue" delay={0.3 + i * 0.1} />
                    </div>
                  </motion.li>
                ))}
              </ol>
            </motion.section>
          )}
        </div>
      </main>
    </div>
  );
}
