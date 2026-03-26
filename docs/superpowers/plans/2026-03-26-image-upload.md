# Image Upload System — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar a função `uploadImage(file, folder)` em `src/services/upload.ts` que faz upload direto do browser para o Supabase Storage e retorna a URL pública da imagem.

**Architecture:** Upload client-side usando o browser singleton do Supabase (`src/lib/supabase.ts`). Validação local de tipo e tamanho antes de qualquer chamada de rede. Nome de arquivo gerado com `crypto.randomUUID()` para evitar colisões. Retorna a URL pública pronta para salvar no banco.

**Tech Stack:** Next.js 16 (App Router), TypeScript, `@supabase/supabase-js` 2.99, Supabase Storage bucket `project-images`

---

## Pré-requisito: Storage Policies no Supabase

**ATENÇÃO:** Este passo deve ser feito ANTES de testar o upload. Sem as policies, o upload retorna 403.

Rodar no **SQL Editor** do Supabase Studio (https://supabase.com → seu projeto → SQL Editor):

```sql
-- Leitura pública de todas as imagens
CREATE POLICY "Imagens públicas"
ON storage.objects FOR SELECT
USING (bucket_id = 'project-images');

-- Upload para usuários autenticados
CREATE POLICY "Upload autenticado"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'project-images');

-- Deleção restrita a admins
CREATE POLICY "Deletar imagens admin"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'project-images'
  AND (
    SELECT role FROM client_users WHERE user_id = auth.uid()
  ) = 'admin'
);
```

---

## File Map

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `src/services/upload.ts` | CRIAR | Função `uploadImage` — validação + upload + URL pública |

---

## Task 1: Criar src/services/upload.ts

**Files:**
- Create: `src/services/upload.ts`

O arquivo segue o mesmo padrão dos outros services: importa o browser singleton, exporta funções assíncronas, sem estado global.

- [ ] **Step 1: Criar o arquivo**

Criar `/Users/tvillas/Documents/MyPROJECTS/nucleo-website/website/src/services/upload.ts` com o seguinte conteúdo:

```typescript
import { supabase } from '@/lib/supabase'

const BUCKET = 'project-images'
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

type UploadFolder = 'projects' | 'presentations' | 'sponsors'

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

  // Fazer upload
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file)

  if (uploadError) {
    throw new Error(uploadError.message)
  }

  // Obter URL pública
  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(path)

  return data.publicUrl
}
```

- [ ] **Step 2: Verificar TypeScript**

```bash
cd /Users/tvillas/Documents/MyPROJECTS/nucleo-website/website
npx tsc --noEmit
```

Expected: zero erros de tipo.

- [ ] **Step 3: Commit**

```bash
git add src/services/upload.ts
git commit -m "feat: add uploadImage service for Supabase Storage"
```

---

## Verificação Manual (após rodar as Storage Policies)

Para testar que `uploadImage` funciona end-to-end:

1. Iniciar o dev server: `npm run dev`
2. Logar com um usuário que tenha role `admin`
3. No console do browser (DevTools), executar:

```javascript
// Criar um arquivo de teste programaticamente
const blob = new Blob([''], { type: 'image/png' })
const file = new File([blob], 'test.png', { type: 'image/png' })

// Importar e chamar (funciona em Next.js client components via HMR)
// OU testar indiretamente criando um componente temporário de teste
```

4. Verificar no Supabase Studio → Storage → project-images → pasta `projects/` que o arquivo aparece
5. Verificar que a URL retornada é acessível no browser

**Teste de validação (deve lançar erros):**
- Arquivo maior que 5 MB → `'Arquivo muito grande. Máximo 5 MB.'`
- Arquivo `.gif` ou `.svg` → `'Formato não suportado. Use JPG, PNG ou WebP.'`
