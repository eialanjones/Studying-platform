import { useEffect, useState, useCallback, useRef } from 'react';
import { useEducationStore, useEducationActions } from './useEducationStore';

/**
 * Hook to clear storage data when entering the page
 * @param options - Cleanup options
 * @param options.clearAll - If true, clears all data including progress. If false, only clears session data. Default: false.
 * @param options.delay - Delay in milliseconds before clearing. Default: 0.
 */
export const useStorageCleanup = (options: { clearAll?: boolean; delay?: number } = {}) => {
  const { clearAll = false, delay = 0 } = options;
  const store = useEducationStore();
  const hasRunRef = useRef(false);

  useEffect(() => {
    // Prevent running multiple times
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    const cleanup = () => {
      if (clearAll) {
        console.log('Clearing all education store data...');
        store.clearAllData();
      } else {
        console.log('Clearing session data only...');
        store.clearSessionData();
      }
    };

    if (delay > 0) {
      const timer = setTimeout(cleanup, delay);
      return () => clearTimeout(timer);
    } else {
      cleanup();
    }
  }, [clearAll, delay, store]); // Store is stable, so this should be fine
};

/**
 * Hook to clear storage only on first page load
 * @param clearAll - If true, clears all data including progress. Default: false.
 */
export const useInitialCleanup = (clearAll: boolean = false) => {
  const hasRunRef = useRef(false);

  useEffect(() => {
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    const store = useEducationStore.getState();

    const cleanup = () => {
      if (clearAll) {
        console.log('Clearing all education store data...');
        store.clearAllData();
      } else {
        console.log('Clearing session data only...');
        store.clearSessionData();
      }
    };

    const timer = setTimeout(cleanup, 100);
    return () => clearTimeout(timer);
  }, [clearAll]);
};