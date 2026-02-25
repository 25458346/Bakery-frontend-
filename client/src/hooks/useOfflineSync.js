import { useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { flushQueue, getQueueSize } from '../utils/offlineQueue';

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSyncResult, setLastSyncResult] = useState(null);
  const syncTimeoutRef = useRef(null);
  const retryCountRef = useRef(0);

  const runSync = async (isManual = false) => {
    if (!navigator.onLine) {
      setIsOnline(false);
      return { synced: 0, failed: 0, reason: 'offline' };
    }

    setIsOnline(true);
    
    try {
      setIsSyncing(true);
      const result = await flushQueue(api);
      const queueSize = await getQueueSize();
      
      setPendingCount(queueSize);
      setLastSyncResult({
        ...result,
        at: new Date().toISOString(),
        manual: isManual
      });
      
      retryCountRef.current = 0;
      localStorage.setItem('offline_sync_last_result', JSON.stringify({
        ...result,
        queueSize,
        at: new Date().toISOString()
      }));

      return result;
    } catch (err) {
      console.error('Offline sync failed:', err);
      retryCountRef.current += 1;
      return { synced: 0, failed: 0, error: err.message };
    } finally {
      setIsSyncing(false);
    }
  };

  const forceSyncNow = async () => {
    return runSync(true);
  };

  useEffect(() => {
    const initSync = async () => {
      const queueSize = await getQueueSize();
      setPendingCount(queueSize);
      
      if (navigator.onLine && queueSize > 0) {
        await runSync();
      }
    };
    
    initSync();

    const handleOnline = async () => {
      setIsOnline(true);
      const queueSize = await getQueueSize();
      if (queueSize > 0) {
        await runSync();
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const interval = setInterval(async () => {
      if (navigator.onLine) {
        const queueSize = await getQueueSize();
        setPendingCount(queueSize);
        if (queueSize > 0) {
          await runSync();
        }
      } else {
        setIsOnline(false);
      }
    }, 10000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);

  return {
    isOnline,
    isSyncing,
    pendingCount,
    lastSyncResult,
    forceSyncNow,
    refreshPending: async () => {
      const count = await getQueueSize();
      setPendingCount(count);
      return count;
    }
  };
}
