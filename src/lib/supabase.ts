/// <reference types="vite/client" />
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppData } from '../types/shift';
import { normalizeAppData } from './storage';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_ANON_KEY &&
      SUPABASE_URL.startsWith('http') &&
      !SUPABASE_URL.includes('your-project-ref') &&
      !SUPABASE_ANON_KEY.includes('your-supabase-anon-key')
  );
}

let cachedClient: SupabaseClient | null = null;
let clientPromise: Promise<SupabaseClient | null> | null = null;

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;
  if (cachedClient) return cachedClient;
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) => {
      cachedClient = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
      return cachedClient;
    });
  }
  return clientPromise;
}

export interface CloudStateRow {
  data: AppData;
  updatedAt: string;
}

export async function pullCloudState(userId: string): Promise<CloudStateRow | null> {
  const client = await getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from('shift_planner_state')
    .select('data, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    data: normalizeAppData(data.data as Partial<AppData>),
    updatedAt: data.updated_at as string
  };
}

export async function pushCloudState(userId: string, appData: AppData): Promise<string> {
  const client = await getSupabaseClient();
  if (!client) throw new Error('Supabase není nakonfigurován.');

  const now = new Date().toISOString();
  const { error } = await client
    .from('shift_planner_state')
    .upsert(
      {
        user_id: userId,
        data: appData,
        updated_at: now
      },
      { onConflict: 'user_id' }
    );

  if (error) throw new Error(error.message);
  return now;
}