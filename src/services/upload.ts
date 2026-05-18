// Browser singleton — esta função deve ser chamada apenas em Client Components
import { supabase } from '@/lib/supabase-browser'

const BUCKET = 'project-images'
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export type UploadFolder = 'projects' | 'presentations' | 'sponsors'

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/**
 * Faz upload de uma imagem para o Supabase Storage.
 * @param file - Arquivo de imagem selecionado pelo usuário
 * @param folder - Subpasta no bucket: 'projects' | 'presentations' | 'sponsors'
 * @returns URL pública da imagem (pronta para salvar no banco)
 * @throws Error com mensagem em português se validação ou upload falhar
 */
export async function uploadImage(file: File, folder: UploadFolder): Promise<string> {
  // Validar tipo
  if (!ALLOWED_TYPES.includes(file.type as typeof ALLOWED_TYPES[number])) {
    throw new Error('Formato não suportado. Use JPG, PNG ou WebP.')
  }

  // Validar tamanho
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error('Arquivo muito grande. Máximo 5 MB.')
  }

  // Gerar nome único
  const ext = EXTENSIONS[file.type]
  const filename = `${crypto.randomUUID()}.${ext}`
  const path = `${folder}/${filename}`

  // Fazer upload — cacheControl 30d (filename é UUID, então qualquer
  // mudança gera um path novo; podemos cachear o antigo "para sempre").
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: '2592000' })

  if (uploadError) {
    console.error('[uploadImage] storage error:', uploadError)
    throw new Error('Erro ao enviar imagem. Tente novamente.')
  }

  // Obter URL pública
  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(path)

  return data.publicUrl
}
