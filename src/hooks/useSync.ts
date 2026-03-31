import { useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as Network from 'expo-network';
import { syncDatabase } from '../lib/sync';

type SyncState = 'idle' | 'syncing' | 'error';

export function useSync(userId: string | null) {
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const appState = useRef<AppStateStatus>(AppState.currentState);
  const isSyncing = useRef(false);

  // Poll network state every 5 s (expo-network has no event listener)
  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      try {
        const state = await Network.getNetworkStateAsync();
        if (!cancelled) setIsOnline(!!state.isConnected && !!state.isInternetReachable);
      } catch {
        // keep previous value on error
      }
    };

    check();
    const interval = setInterval(check, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const runSync = async () => {
    if (!userId || isSyncing.current) return;
    isSyncing.current = true;
    setSyncState('syncing');
    try {
      await syncDatabase(userId);
      setLastSyncedAt(new Date());
      setSyncState('idle');
    } catch (err) {
      console.error('[Sync] Failed:', err);
      setSyncState('error');
    } finally {
      isSyncing.current = false;
    }
  };

  // Sync when userId becomes available (initial sign-in)
  useEffect(() => {
    if (userId) {
      runSync();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Sync when app comes back to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextState === 'active' &&
        userId
      ) {
        runSync();
      }
      appState.current = nextState;
    });
    return () => sub.remove();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  return { syncState, lastSyncedAt, isOnline, runSync };
}
