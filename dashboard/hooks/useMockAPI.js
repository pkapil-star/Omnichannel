'use client';
import conversations from '../mock/conversations.json';
import messages from '../mock/messages.json';
import gateLogs from '../mock/gateLogs.json';
import faqs from '../mock/faqs.json';

export function useMockAPI() {
  return {
    getConversations: (filters = {}) => {
      let list = [...conversations];
      if (filters.route)    list = list.filter(c => c.route === filters.route);
      if (filters.channel)  list = list.filter(c => c.channel === filters.channel);
      if (filters.search)   list = list.filter(c =>
        c.customerName.toLowerCase().includes(filters.search.toLowerCase()) ||
        c.lastMessage.toLowerCase().includes(filters.search.toLowerCase())
      );
      return list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    },
    getMessages: (conversationId) => messages[conversationId] || [],
    getGateLogs: () => gateLogs,
    getFAQs: () => faqs,
    getAnalytics: () => {
      const total      = gateLogs.length;
      const autoCount  = gateLogs.filter(l => l.route === 'auto').length;
      const pushCount  = gateLogs.filter(l => l.route === 'push').length;
      const queueCount = gateLogs.filter(l => l.route === 'queue').length;
      const resolved   = conversations.filter(c => c.resolved).length;
      const avgConf    = (gateLogs.reduce((s, l) => s + l.confidence, 0) / total).toFixed(2);
      return { total, autoCount, pushCount, queueCount, resolved, avgConf };
    },
  };
}
