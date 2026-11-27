'use client';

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
