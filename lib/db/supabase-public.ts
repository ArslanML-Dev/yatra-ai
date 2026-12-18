// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * The Supabase project's URL and publishable key. Both are public by design
 * (the browser uses them for sign-in); the data itself is guarded by
 * row-level security and the functions in supabase/migrations.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://yhrkfzpwckzkiwybkmxf.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_qGg3Sz0g27cQmLoB8paxIw_G4vHEkSy";
