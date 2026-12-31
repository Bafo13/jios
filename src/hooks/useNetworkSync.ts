import { useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { syncQueue } from '../lib/syncQueue';

export function useNetworkSync() {
  useEffect(() => {
    // Listen for network state changes
    const unsubscribe = NetInfo.addEventListener(state => {
      // If we've regained connection and we have internet access (web often reports null for isInternetReachable)
      if (state.isConnected && state.isInternetReachable !== false) {
        console.log('[useNetworkSync] Network connected, flushing sync queue...');
        // Flush the queue
        syncQueue.flush();
      }
    });

    // Cleanup subscription on unmount
    return () => {
      unsubscribe();
    };
  }, []);
}
