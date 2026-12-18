import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AppData } from '../types/shift';
import { createDefaultData, storageRepository } from '../lib/storage';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  pullCloudState,
  pushCloudState
} from '../lib/supabase';

const LOCAL_UPDATED_AT_KEY = 'shift_planner_local_updated_at';
const LAST_CLOUD_USER_KEY = 'shift_planner_last_cloud_user_id';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

function getLocalUpdatedAt(): number {
  try {
    const raw = localStorage.getItem(LOCAL_UPDATED_AT_KEY);
    return raw ? Date.parse(raw) || 0 : 0;
  } catch {
    return 0;
  }
}

export function setLocalUpdatedAt(iso: string): void {
  try {
    localStorage.setItem(LOCAL_UPDATED_AT_KEY, iso);
  } catch {
    // Ignore storage errors
  }
}

function getLastCloudUserId(): string | null {
  try {
    return localStorage.getItem(LAST_CLOUD_USER_KEY);
  } catch {
    return null;
  }
}

function setLastCloudUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(LAST_CLOUD_USER_KEY, userId);
    } else {
      localStorage.removeItem(LAST_CLOUD_USER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function useCloudSync(
  data: AppData,
  onReplaceLocalData: (next: AppData) => void
) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(configured);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const dataRef = useRef(data);
  dataRef.current = data;
  const skipNextPushRef = useRef(false);
  const initializedUserRef = useRef<string | null>(null);

  const reconcileWithCloud = useCallback(
    async (userId: string) => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const previousUserId = getLastCloudUserId();
        const isDifferentUser = previousUserId !== null && previousUserId !== userId;
        setLastCloudUserId(userId);

        const cloud = await pullCloudState(userId);
        const localData = dataRef.current;
        const localTs = getLocalUpdatedAt();

        if (!cloud) {
          if (isDifferentUser) {
            skipNextPushRef.current = true;
            onReplaceLocalData(createDefaultData());
            setLocalUpdatedAt(new Date().toISOString());
          } else if (localData.shifts.length > 0 || localData.adjustments.length > 0) {
            const pushedAt = await pushCloudState(userId, localData);
            setLocalUpdatedAt(pushedAt);
            setLastSyncedAt(pushedAt);
          }
          setSyncStatus('synced');
          return;
        }

        const cloudTs = Date.parse(cloud.updatedAt) || 0;
        const localEmpty = localData.shifts.length === 0 && localData.adjustments.length === 0;

        if (isDifferentUser || localEmpty || cloudTs > localTs) {
          skipNextPushRef.current = true;
          onReplaceLocalData(cloud.data);
          setLocalUpdatedAt(cloud.updatedAt);
          setLastSyncedAt(cloud.updatedAt);
        } else {
          const pushedAt = await pushCloudState(userId, localData);
          setLocalUpdatedAt(pushedAt);
          setLastSyncedAt(pushedAt);
        }
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Synchronizace se nezdařila.');
      }
    },
    [onReplaceLocalData]
  );

  useEffect(() => {
    if (!configured) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    let unsubscribe: (() => void) | undefined;

    void getSupabaseClient()
      .then((client) => {
        if (!active || !client) {
          if (active) setAuthLoading(false);
          return;
        }

        void client.auth.getSession().then(({ data: sessionData }) => {
          if (!active) return;
          const nextUser = sessionData.session?.user ?? null;
          setUser(nextUser);
          setAuthLoading(false);
          if (nextUser && initializedUserRef.current !== nextUser.id) {
            initializedUserRef.current = nextUser.id;
            void reconcileWithCloud(nextUser.id);
          }
        });

        const {
          data: { subscription }
        } = client.auth.onAuthStateChange((_event, session) => {
          if (!active) return;
          const nextUser = session?.user ?? null;
          setUser(nextUser);
          setAuthLoading(false);
          if (nextUser && initializedUserRef.current !== nextUser.id) {
            initializedUserRef.current = nextUser.id;
            void reconcileWithCloud(nextUser.id);
          }
          if (!nextUser) {
            initializedUserRef.current = null;
            setSyncStatus('idle');
            setLastSyncedAt(null);
          }
        });

        unsubscribe = () => subscription.unsubscribe();
      })
      .catch(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [configured, reconcileWithCloud]);

  // Debounced background push when local data changes while signed in
  useEffect(() => {
    if (!user) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    const nowIso = new Date().toISOString();
    setLocalUpdatedAt(nowIso);

    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const pushedAt = await pushCloudState(user.id, dataRef.current);
        setLocalUpdatedAt(pushedAt);
        setLastSyncedAt(pushedAt);
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Chyba synchronizace.');
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [data, user]);

  const signIn = useCallback(async (email: string, password: string) => {
    const client = await getSupabaseClient();
    if (!client) return { error: 'Supabase není nakonfigurován.' };
    const { error } = await client.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const client = await getSupabaseClient();
    if (!client) return { error: 'Supabase není nakonfigurován.', needsConfirmation: false };
    const { data: res, error } = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin }
    });
    return {
      error: error ? error.message : null,
      needsConfirmation: !error && !res.session
    };
  }, []);

  const signInWithMagicLink = useCallback(async (email: string) => {
    const client = await getSupabaseClient();
    if (!client) return { error: 'Supabase není nakonfigurován.' };
    const { error } = await client.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin }
    });
    return { error: error ? error.message : null };
  }, []);

  const signOut = useCallback(async () => {
    const client = await getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    initializedUserRef.current = null;
    setLastCloudUserId(null);
    try {
      localStorage.removeItem(LOCAL_UPDATED_AT_KEY);
    } catch {
      // Ignore
    }
    storageRepository.clear();
    skipNextPushRef.current = true;
    onReplaceLocalData(createDefaultData());
    setUser(null);
    setSyncStatus('idle');
    setLastSyncedAt(null);
    setSyncError(null);
  }, [onReplaceLocalData]);

  const syncNow = useCallback(async () => {
    if (!user) return;
    await reconcileWithCloud(user.id);
  }, [user, reconcileWithCloud]);

  return {
    configured,
    authLoading,
    user,
    syncStatus,
    lastSyncedAt,
    syncError,
    signIn,
    signUp,
    signInWithMagicLink,
    signOut,
    syncNow
  };
}