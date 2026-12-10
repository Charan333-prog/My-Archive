import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://tbqbojmsvrkdfcclpoar.supabase.co';
const supabasePublishableKey = 'sb_publishable_rxLhHmdHWmnat8wnX8KjtA_JAWtgFb2';

// Use only the publishable key in browser code, never a secret or service-role key.
export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    persistSession: true,
  },
});
