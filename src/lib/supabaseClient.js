import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// True only when both values are present. The app stays runnable (demo mode)
// without them, but it will NOT pretend the database is connected.
export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true, // session persistence across reloads
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

if (!isSupabaseConfigured) {
  // eslint-disable-next-line no-console
  console.warn(
    '[Smart Digital Solutions] Supabase is not configured. Set VITE_SUPABASE_URL ' +
      'and VITE_SUPABASE_ANON_KEY in a .env file to enable the database and admin area.',
  )
}
