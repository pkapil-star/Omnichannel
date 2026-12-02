'use client';
import { MessageCircle, Mail, Smartphone, Bot, Bell, Clock } from 'lucide-react';
import { InstagramIcon } from './InstagramIcon';

// One place for platform identity: colour, gradient and icon used by the sidebar, list and thread
export const PLATFORMS = {
  whatsapp:  { label: 'WhatsApp',  icon: MessageCircle, color: '#25D366', gradient: 'from-[#25D366] to-[#128C7E]' },
  instagram: { label: 'Instagram', icon: InstagramIcon, color: '#E1306C', gradient: 'from-[#F58529] via-[#DD2A7B] to-[#8134AF]' },
  gmail:     { label: 'Gmail',     icon: Mail,          color: '#EA4335', gradient: 'from-[#EA4335] to-[#FBBC05]' },
  sms:       { label: 'SMS',       icon: Smartphone,    color: '#4A90E2', gradient: 'from-[#8EC5FF] to-[#4A90E2]' },
};

// Gate routes, shared by the inbox pills and the analytics breakdown
export const ROUTES = {
  auto:  { label: 'Auto-replied', icon: Bot,   color: '#2E7D32', cls: 'text-status-success bg-status-success-bg/80', why: 'FAQ match above the confidence threshold, Gemini answered' },
  push:  { label: 'Urgent',       icon: Bell,  color: '#C62828', cls: 'text-status-danger bg-status-danger-bg/80',   why: 'Negative sentiment, owner was alerted' },
  queue: { label: 'Needs you',    icon: Clock, color: '#B26A00', cls: 'text-status-warning bg-status-warning-bg/80', why: 'Not confident enough to auto-reply, held for the owner' },
  pending: { label: 'Analysing', icon: Clock, color: '#7A6458', cls: 'text-app-text-muted bg-white/60', why: 'The AI is still deciding' },  // only while the worker has not decided yet
};
export const ROUTE_ORDER = ['auto', 'push', 'queue'];  // the routes the gate can choose; pending is not one of them

export function PlatformIcon({ channel, size = 12 }) {
  const p = PLATFORMS[channel] || PLATFORMS.sms;
  const Icon = p.icon;
  return (
    <span className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br ${p.gradient} text-white shadow-md`}
      style={{ width: size * 1.9, height: size * 1.9 }} title={p.label}>
      <Icon size={size} />
    </span>
  );
}

// Initial in a platform-tinted ring, with the platform logo pinned to the corner
export function PlatformAvatar({ name, channel, size = 'md' }) {
  const p = PLATFORMS[channel] || PLATFORMS.sms;
  const box = size === 'lg' ? 'w-12 h-12 text-base' : 'w-10 h-10 text-sm';
  return (
    <div className="relative flex-shrink-0">
      <div className={`${box} rounded-2xl p-[2px] bg-gradient-to-br ${p.gradient} shadow-lg`}>
        <div className="w-full h-full rounded-[14px] bg-app-cream-light flex items-center justify-center font-bold text-app-brown">
          {name[0]}
        </div>
      </div>
      <span className="absolute -bottom-1 -right-1 ring-2 ring-app-cream-light rounded-full">
        <PlatformIcon channel={channel} size={size === 'lg' ? 10 : 8} />
      </span>
    </div>
  );
}

const routeConfig = {
  auto:  { label: 'Auto 🤖',  className: 'bg-status-success-bg text-status-success border border-status-success/30' },
  push:  { label: 'Push 🔔',  className: 'bg-status-danger-bg text-status-danger border border-status-danger/30 font-semibold' },
  queue: { label: 'Queue ⏳', className: 'bg-status-warning-bg text-status-warning border border-status-warning/30' },
};

const intentConfig = {
  faq:       { label: 'FAQ',       className: 'bg-app-blue-soft text-[#1A5AA0] border border-app-blue/40' },
  complaint: { label: 'Complaint', className: 'bg-status-danger-bg text-status-danger border border-status-danger/30' },
  booking:   { label: 'Booking',   className: 'bg-[#FFF8E7] text-[#9E6500] border border-[#FFE082]' },
  other:     { label: 'General',   className: 'bg-app-cream-dark/40 text-app-text-muted border border-app-cream-muted' },
};

const sentimentConfig = {
  positive: { label: '😊 Positive', className: 'bg-status-success-bg text-status-success' },
  neutral:  { label: '😐 Neutral',  className: 'bg-app-cream-dark/50 text-app-text-muted' },
  negative: { label: '😠 Urgent',   className: 'bg-status-danger-bg text-status-danger font-medium' },
};

export function RouteChip({ route }) {
  const c = routeConfig[route] || routeConfig.queue;
  return <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${c.className}`}>{c.label}</span>;
}

export function IntentChip({ intent }) {
  const c = intentConfig[intent] || intentConfig.other;
  return <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${c.className}`}>{c.label}</span>;
}

export function SentimentChip({ sentiment }) {
  const c = sentimentConfig[sentiment] || sentimentConfig.neutral;
  return <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${c.className}`}>{c.label}</span>;
}

export function ConfidenceBar({ value }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.85 ? 'bg-status-success' : value >= 0.6 ? 'bg-status-warning' : 'bg-status-danger';
  return (
    <div className="flex items-center gap-1.5" title={`Confidence: ${pct}%`}>
      <div className="w-14 h-1.5 bg-app-cream-dark/70 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] font-semibold text-app-text-muted">{pct}%</span>
    </div>
  );
}
