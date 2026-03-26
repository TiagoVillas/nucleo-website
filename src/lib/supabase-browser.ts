import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

/**
 * Cliente Supabase para uso em Client Components.
 * Usa cookies para armazenar a sessão, garantindo que o middleware
 * consiga ler a autenticação em cada requisição.
 */
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey)
