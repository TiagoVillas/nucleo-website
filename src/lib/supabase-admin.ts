import 'server-only'
import { createClient } from '@supabase/supabase-js'

// Este arquivo só deve ser importado em Server Components ou Server Actions.
// Nunca importar em arquivos com 'use client'.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)
