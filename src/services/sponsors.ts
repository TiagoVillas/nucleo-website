import { unstable_cache } from 'next/cache'
import { supabase } from '@/lib/supabase'
import type { Sponsor } from '@/types'

async function fetchSponsors() {
  const { data, error } = await supabase
    .from('sponsors')
    .select('*')
    .order('name', { ascending: true })

  if (error) throw error
  return data as Sponsor[]
}

export const getSponsors = unstable_cache(fetchSponsors, ['sponsors:all'], {
  tags: ['sponsors'],
  revalidate: 3600,
})
