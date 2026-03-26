# Sistema de Upload de Imagem — Design Spec

> **Projeto:** Nucleo Website
> **Data:** 2026-03-26
> **Status:** Aprovado

## Problema

Não existe nenhuma função para fazer upload de imagens. Os campos de imagem nos tipos (`Project.cover_image`, `Presentation.image`, `ProjectInstance.sponsor_logo`) existem mas nunca são preenchidos. O bucket `project-images` no Supabase Storage está criado mas sem uso.

## Objetivo

Criar uma função `uploadImage()` reutilizável que faça upload direto do browser para o Supabase Storage e retorne a URL pública da imagem, pronta para ser salva no banco de dados.

## Escopo

**Incluído:**
- `src/services/upload.ts` com a função `uploadImage(file, folder)`
- Validação de tipo e tamanho
- SQL da Storage Policy necessária no Supabase

**Excluído:**
- Componente React de input de imagem (Fase 11 — admin panel)
- Deleção de imagens antigas
- Redimensionamento ou otimização server-side

## API

```typescript
type UploadFolder = 'projects' | 'presentations' | 'sponsors'

uploadImage(file: File, folder: UploadFolder): Promise<string>
// Retorna: URL pública da imagem (string)
// Lança: Error com mensagem descritiva se validação ou upload falhar
```

## Fluxo

```
uploadImage(file, folder)
  1. Validar tipo: aceita image/jpeg, image/png, image/webp
     → senão: throw new Error('Formato não suportado. Use JPG, PNG ou WebP.')
  2. Validar tamanho: máx 5 MB (5 * 1024 * 1024 bytes)
     → senão: throw new Error('Arquivo muito grande. Máximo 5 MB.')
  3. Gerar nome: crypto.randomUUID() + extensão original
     → ex: 'a1b2c3d4-...webp'
  4. Montar path: '{folder}/{filename}'
     → ex: 'projects/a1b2c3d4-....webp'
  5. Upload: supabase.storage.from('project-images').upload(path, file)
     → se erro do storage: throw new Error(error.message)
  6. Obter URL: supabase.storage.from('project-images').getPublicUrl(path)
  7. Retornar: url string
```

## Naming de Arquivos

`crypto.randomUUID()` + extensão da extensão do tipo MIME:
- `image/jpeg` → `.jpg`
- `image/png` → `.png`
- `image/webp` → `.webp`

Sem metadados no nome (sem nome original do arquivo), evita colisões e caracteres especiais.

## Pré-requisito: Storage Policy

O bucket `project-images` precisa de uma policy que permita uploads de usuários autenticados. Rodar no SQL Editor do Supabase:

```sql
-- Permitir leitura pública das imagens
CREATE POLICY "Imagens públicas"
ON storage.objects FOR SELECT
USING (bucket_id = 'project-images');

-- Permitir upload apenas para usuários autenticados
CREATE POLICY "Upload autenticado"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'project-images');

-- Permitir deleção apenas para admins (via client_users.role)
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

## Arquivo Afetado

| Arquivo | Ação |
|---|---|
| `src/services/upload.ts` | CRIAR |

## Uso Esperado (Fase 11)

```typescript
import { uploadImage } from '@/services/upload'

// Em um formulário admin de projeto:
const url = await uploadImage(file, 'projects')
// url = 'https://<project>.supabase.co/storage/v1/object/public/project-images/projects/uuid.jpg'
// Salvar url em projects.cover_image
```
