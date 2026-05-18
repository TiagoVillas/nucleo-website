// Browser singleton — esta função deve ser chamada apenas em Client Components
import { supabase } from '@/lib/supabase-browser'

const BUCKET = 'project-images'
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

// Compressão: limita lado maior a 1920px e converte pra WebP qualidade 0.85.
const MAX_DIMENSION = 1920
const WEBP_QUALITY = 0.85

export type UploadFolder = 'projects' | 'presentations' | 'sponsors'

async function compressToWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas não disponível neste navegador.')
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Falha ao gerar WebP.'))),
      'image/webp',
      WEBP_QUALITY,
    )
  })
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

  // Validar tamanho (do original, antes de comprimir)
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error('Arquivo muito grande. Máximo 5 MB.')
  }

  // Comprimir + converter pra WebP no browser antes de subir.
  let payload: Blob
  try {
    payload = await compressToWebp(file)
  } catch (err) {
    console.error('[uploadImage] compress error:', err)
    // Fallback: sobe original se falhar
    payload = file
  }

  // Gerar nome único
  const ext = payload.type === 'image/webp' ? 'webp' : 'jpg'
  const filename = `${crypto.randomUUID()}.${ext}`
  const path = `${folder}/${filename}`

  // Fazer upload — cacheControl 30d (filename é UUID, então qualquer
  // mudança gera um path novo; podemos cachear o antigo "para sempre").
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, payload, { cacheControl: '2592000', contentType: payload.type })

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
