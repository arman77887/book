
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://uavstaurxcnbfbnbyzbo.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_qTdNv2U09Y_PHq__DdW3-w_KVAnJQQb';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);
