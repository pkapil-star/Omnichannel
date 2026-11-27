'use client';
import { motion } from 'framer-motion';
import { 
  BarChart2, 
  TrendingUp, 
  CheckCircle, 
  Clock, 
  Bell, 
  MessageSquare, 
  Sparkles,
  ArrowUpRight 
} from 'lucide-react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts';
import Sidebar from '../../components/Sidebar';
import { useMockAPI } from '../../hooks/useMockAPI';

function StatCard({ label, value, sub, icon: Icon, color = 'text-app-brown' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-app-cream-light border border-app-cream-muted/70 rounded-2xl p-4.5 flex flex-col justify-between shadow-sm hover:border-app-blue transition-all"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-app-text-muted">{label}</span>
        {Icon && (
          <div className="w-7 h-7 rounded-lg bg-app-cream flex items-center justify-center text-app-brown">
            <Icon size={14} />
          </div>
        )}
      </div>
      <div>
        <p className={`text-2xl font-bold tracking-tight ${color}`}>{value}</p>
        {sub && <p className="text-[11px] text-app-text-subtle font-medium mt-1">{sub}</p>}
      </div>
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-app-brown text-app-cream-light rounded-xl px-3 py-2 text-xs shadow-xl border border-app-brown-light">
        {payload.map((p, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span className="text-app-cream-muted">{p.name || p.dataKey}:</span>
            <span className="font-bold text-app-blue">{p.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function AnalyticsPage() {
  const api = useMockAPI();
  const { total, autoCount, pushCount, queueCount, resolved, avgConf } = api.getAnalytics();
  const logs = api.getGateLogs();

  const routeData = [
    { name: 'Auto-Replied', value: autoCount },
    { name: 'Push Alerts',  value: pushCount },
    { name: 'Queue Review', value: queueCount },
  ];

  const channelData = [
    { channel: 'WhatsApp',  count: 6 },
    { channel: 'Instagram', count: 2 },
    { channel: 'Gmail',     count: 3 },
    { channel: 'SMS',       count: 2 },
  ];

  const topFAQData = [
    { faq: 'Sunday Hours', hits: 14 },
    { faq: 'Facial Price', hits: 9 },
    { faq: 'Parking Spot', hits: 8 },
    { faq: 'Balayage Hair', hits: 7 },
    { faq: 'Haircut Rate', hits: 6 },
  ];

  const autoRate = total ? Math.round((autoCount / total) * 100) : 0;
  // Palette: Soft luxury tones
  const pieColors = ['#2E7D32', '#C62828', '#B26A00'];

  return (
    <div className="flex h-screen w-screen bg-app-cream text-app-text-main overflow-hidden font-sans">
      <Sidebar activeChannel="all" />

      <main className="flex-1 h-screen overflow-y-auto bg-app-cream px-7 py-6 pb-20 md:pb-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-app-cream-muted/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-app-blue flex items-center justify-center shadow-md shadow-app-blue/20">
              <BarChart2 size={18} className="text-app-brown" />
            </div>
            <div>
              <h1 className="text-base font-bold text-app-brown">Omnichannel Analytics</h1>
              <p className="text-xs text-app-text-muted">Real-time gate performance across WhatsApp, Instagram, Gmail & SMS</p>
            </div>
          </div>
        </div>

        {/* 6 Key Stat Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-6 gap-3.5 mb-6">
          <StatCard label="Total Handled" value="13" sub="Across all platforms" icon={MessageSquare} />
          <StatCard label="Auto-reply Rate" value={`${autoRate}%`} sub={`${autoCount} inquiries`} icon={TrendingUp} color="text-status-success" />
          <StatCard label="Avg AI Score" value={`${Math.round(avgConf * 100)}%`} sub="Confidence threshold" icon={Sparkles} color="text-app-brown" />
          <StatCard label="Push Alerts" value={pushCount} sub="Urgent complaints" icon={Bell} color="text-status-danger" />
          <StatCard label="In Queue" value={queueCount} sub="Owner review" icon={Clock} color="text-status-warning" />
          <StatCard label="Resolved" value="5" sub="Completed threads" icon={CheckCircle} color="text-status-success" />
        </section>

        {/* Charts Grid */}
        <div className="grid md:grid-cols-2 gap-5 mb-5">
          {/* Donut Chart: Route Distribution */}
          <div className="bg-app-cream-light border border-app-cream-muted/70 rounded-2xl p-5 shadow-sm">
            <h2 className="text-xs font-bold text-app-brown uppercase tracking-wider mb-4">
              Decision Route Distribution
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={routeData}
                  cx="50%" cy="50%"
                  innerRadius={65} outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {routeData.map((entry, index) => (
                    <Cell key={index} fill={pieColors[index]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={val => <span className="text-xs text-app-text-muted font-medium">{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Bar Chart: Channel Volume */}
          <div className="bg-app-cream-light border border-app-cream-muted/70 rounded-2xl p-5 shadow-sm">
            <h2 className="text-xs font-bold text-app-brown uppercase tracking-wider mb-4">
              Channel Volume Breakdown
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={channelData} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5D6C2" vertical={false} />
                <XAxis dataKey="channel" tick={{ fill: '#7A6458', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#7A6458', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="#8EC5FF" radius={[6, 6, 0, 0]} name="Inquiries" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top FAQ Matches Chart */}
        <div className="bg-app-cream-light border border-app-cream-muted/70 rounded-2xl p-5 shadow-sm">
          <h2 className="text-xs font-bold text-app-brown uppercase tracking-wider mb-3">
            Top Matched Knowledge Base Questions
          </h2>
          <ResponsiveContainer width="100%" height={170}>
            <BarChart data={topFAQData} layout="vertical" barSize={16}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5D6C2" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#7A6458', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis dataKey="faq" type="category" tick={{ fill: '#7A6458', fontSize: 11 }} axisLine={false} tickLine={false} width={110} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="hits" fill="#3B2418" radius={[0, 6, 6, 0]} name="Matches" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </main>
    </div>
  );
}
