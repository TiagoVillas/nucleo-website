import { supabase } from '@/lib/supabase'
import type { Sponsor } from '@/types'

export async function getSponsors() {
  const { data, error } = await supabase
    .from('sponsors')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) throw error
  return data as Sponsor[]
}
