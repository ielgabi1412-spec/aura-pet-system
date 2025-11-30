
import { createClient } from '@supabase/supabase-js';

// Helper to safely access env vars without crashing if import.meta.env is undefined
const getEnv = (key: string, fallback: string) => {
  try {
    // Check if import.meta.env exists before accessing it
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env) {
        // @ts-ignore
        const value = import.meta.env[key];
        return value || fallback;
    }
  } catch (e) {
    console.warn(`Error accessing environment variable ${key}:`, e);
  }
  return fallback;
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL', "https://yicguhqmmbxrbikonlia.supabase.co");
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY', "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlpY2d1aHFtbWJ4cmJpa29ubGlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI2ODc0NDMsImV4cCI6MjA3ODI2MzQ0M30.Ti-pGkVPIZ9xWPiVT53XyzOCxe_ba2WhbAWhV1YpSp8");

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
