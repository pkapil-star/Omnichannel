'use client';

const routeConfig = {
  auto:  { label: 'Auto 🤖',  className: 'bg-success/20 text-success border border-success/30' },
  push:  { label: 'Push 🔔',  className: 'bg-danger/20 text-danger border border-danger/30' },
  queue: { label: 'Queue ⏳', className: 'bg-warning/20 text-warning border border-warning/30' },
};

const intentConfig = {
  faq:       { label: 'FAQ',       className: 'bg-info/20 text-info border border-info/30' },
  complaint: { label: 'Complaint', className: 'bg-danger/20 text-danger border border-danger/30' },
  booking:   { label: 'Booking',   className: 'bg-accent/20 text-accent border border-accent/30' },
  other:     { label: 'Other',     className: 'bg-bg-elevated text-text-secondary border border-border-col' },
};

const sentimentConfig = {
  positive: { label: '😊 Positive', className: 'bg-success/10 text-success' },
  neutral:  { label: '😐 Neutral',  className: 'bg-bg-elevated text-text-secondary' },
  negative: { label: '😠 Negative', className: 'bg-danger/10 text-danger' },
};

export function RouteChip({ route }) {
  const c = routeConfig[route] || routeConfig.queue;
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.className}`}>{c.label}</span>;
}

export function IntentChip({ intent }) {
  const c = intentConfig[intent] || intentConfig.other;
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.className}`}>{c.label}</span>;
}

export function SentimentChip({ sentiment }) {
  const c = sentimentConfig[sentiment] || sentimentConfig.neutral;
  return <span className={`text-xs px-2 py-0.5 rounded-full ${c.className}`}>{c.label}</span>;
}

export function ConfidenceBar({ value }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.85 ? 'bg-success' : value >= 0.6 ? 'bg-warning' : 'bg-danger';
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-bg-elevated rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-text-muted">{pct}%</span>
    </div>
  );
}
