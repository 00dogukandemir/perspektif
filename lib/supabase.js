import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jagxkaehbhtukeknozvn.supabase.co').trim();
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey || 'placeholder-key'
);

export const getServiceSupabase = () => {
  return createClient(supabaseUrl, supabaseServiceKey);
};
