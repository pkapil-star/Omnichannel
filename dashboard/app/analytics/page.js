'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart2, TrendingUp } from 'lucide-react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
} from 'recharts';
import Sidebar from '../../components/Sidebar';
import { useMockAPI } from '../../hooks/useMockAPI';

const COLORS = {
  auto:  '#23A55A',
  push:  '#F23F43',
  queue: '#F0B232',
};

function KPICard({ label, value, sub, color = 'text-text-primary' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-bg-surface border border-border-col rounded-xl p-4 hover:bg-bg-surface-hover transition-colors"
    >
      <p className="text-xs text-text-secondary mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-text-muted mt-1">{sub}</p>}
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-bg-elevated border border-border-col rounded-lg px-3 py-2 text-xs text-text-primary shadow-lg">
        {payload.map(p => <div key={p.name}><span className="text-text-secondary">{p.name}: </span>{p.value}</div>)}
      </div>
    );
  }
  return null;
};

export default function AnalyticsPage() {
  const api = useMockAPI();
  const { total, autoCount, pushCount, queueCount, resolved, avgConf } = api.getAnalytics();
  const logs = api.getGateLogs();

  // Route distribution for donut
  const routeData = [
    { name: 'Auto-replied', value: autoCount  },
    { name: 'Push alert',   value: pushCount  },
    { name: 'In queue',     value: queueCount },
  ];

  // Channel breakdown
  const channelData = [
    { channel: 'WhatsApp', count: logs.filter(l => l.channel === 'whatsapp').length },
    { channel: 'Gmail',    count: logs.filter(l => l.channel === 'gmail').length },
  ];

  // Top FAQ matches (from logs with intent=faq and high confidence)
  const faqLogs = logs.filter(l => l.intent === 'faq' && l.confidence >= 0.85);
  const topFAQData = [
    { faq: 'Sunday Hours', count: 1 },
    { faq: 'Facial Price', count: 1 },
    { faq: 'Parking',      count: 1 },
  ];

  const autoRate = total ? Math.round((autoCount / total) * 100) : 0;

  const pieColors = ['#23A55A', '#F23F43', '#F0B232'];

  return (
    <div className="flex min-h-screen bg-bg-primary">
      <Sidebar />

      <main className="flex-1 md:ml-56 pb-16 md:pb-0 px-5 py-6">
        {/* Header */}
        <div className="flex items-center gap-2 mb-6">
          <BarChart2 size={18} className="text-accent" />
          <h1 className="text-text-primary font-semibold text-base">Analytics</h1>
        </div>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-8">
          <KPICard label="Total Messages"   value={total}       sub="All time" />
          <KPICard label="Auto-reply Rate"  value={`${autoRate}%`} sub={`${autoCount} messages`} color="text-success" />
          <KPICard label="Avg Confidence"   value={`${Math.round(avgConf * 100)}%`} sub="Gate score" color="text-accent" />
          <KPICard label="Push Alerts"      value={pushCount}   sub="Urgent / negative" color="text-danger" />
          <KPICard label="In Queue"         value={queueCount}  sub="Awaiting owner" color="text-warning" />
          <KPICard label="Resolved"         value={resolved}    sub="Conversations" color="text-success" />
        </section>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Route Distribution Donut */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-bg-surface border border-border-col rounded-xl p-5"
          >
            <h2 className="text-sm font-semibold text-text-primary mb-4">Route Distribution</h2>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={routeData}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {routeData.map((entry, i) => (
                    <Cell key={i} fill={pieColors[i]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  iconType="circle" iconSize={8}
                  formatter={(val) => <span className="text-xs text-text-secondary">{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Channel Breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-bg-surface border border-border-col rounded-xl p-5"
          >
            <h2 className="text-sm font-semibold text-text-primary mb-4">Channel Breakdown</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={channelData} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3F4147" vertical={false} />
                <XAxis dataKey="channel" tick={{ fill: '#949BA4', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#949BA4', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="#FFC93C" radius={[4, 4, 0, 0]} name="Messages" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Top FAQ Matches */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-bg-surface border border-border-col rounded-xl p-5 md:col-span-2"
          >
            <h2 className="text-sm font-semibold text-text-primary mb-4">Top FAQ Matches</h2>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={topFAQData} layout="vertical" barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke="#3F4147" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#949BA4', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="faq" type="category" tick={{ fill: '#949BA4', fontSize: 12 }} axisLine={false} tickLine={false} width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="#5865F2" radius={[0, 4, 4, 0]} name="Hits" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
