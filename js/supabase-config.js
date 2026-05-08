/* ============================================
   SUPABASE CONFIGURATION
   ============================================ */

const SUPABASE_URL = 'https://wnrxbzoeabmfzwsannkg.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inducnhiem9lYWJtZnp3c2FubmtnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgyNTc3OTAsImV4cCI6MjA5MzgzMzc5MH0.F1dubAeoaGqSzk5fXocRlKzgVY2iNLNhR8cUPETKYck';

// Initialize Supabase client (loaded from CDN as window.supabase.createClient)
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        persistSession: false,
        autoRefreshToken: false
    }
});
