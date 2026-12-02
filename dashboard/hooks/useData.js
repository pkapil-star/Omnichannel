'use client';
// One data layer for the pages: polls the real API, or reads mock/ when no API URL is configured.
import { useCallback, useEffect, useState } from 'react';
import { apiConfigured, apiGet, apiPost } from '../lib/api';
import { useMockAPI } from './useMockAPI';

// Polls `path` every `ms`. Data is stored with its path, so switching conversations never shows the previous thread.
function usePoll(path, ms, enabled) {
  const [state, setState] = useState({ path: null, data: undefined, error: null });
  const load = useCallback(async () => {
    if (!enabled || document.hidden) return;  // a hidden tab does not need fresh data
    try {
      setState({ path, data: await apiGet(path), error: null });
    } catch (e) {
      setState((s) => ({ ...s, error: e.message }));
    }
  }, [path, enabled]);
  useEffect(() => {
    if (!enabled) return;
    load();
    const t = setInterval(load, ms);
    return () => clearInterval(t);
  }, [load, ms, enabled]);
  return { data: state.path === path ? state.data : undefined, error: state.error, reload: load };
}

export function useConversations() {
  const mock = useMockAPI();
  const live = usePoll('/api/conversations', 4000, apiConfigured);
  const act = async (id, what) => {
    if (!apiConfigured) return;
    await apiPost(`/api/conversations/${encodeURIComponent(id)}/${what}`);
    live.reload();
  };
  return {
    conversations: apiConfigured ? live.data ?? [] : mock.getConversations(),
    error: live.error,
    markRead: (id) => act(id, 'read').catch(() => {}),
    resolve: (id) => act(id, 'resolve').catch(() => {}),
  };
}

export function useMessages(id) {
  const mock = useMockAPI();
  const live = usePoll(`/api/conversations/${encodeURIComponent(id || '')}/messages`, 3000, apiConfigured && Boolean(id));
  if (!apiConfigured) return id ? mock.getMessages(id) : [];
  return live.data ?? [];
}

export function useGateLogs() {
  const mock = useMockAPI();
  const live = usePoll('/api/gate-logs', 8000, apiConfigured);
  return apiConfigured ? live.data ?? [] : mock.getGateLogs();
}
