import { writeFile, rm } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import type { ManifestVersion } from '@mc-modpack-manager/shared'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'

export interface PublishReleaseParams {
  owner: string
  repo: string
  manifest: ManifestVersion
  tag: string
  name: string
  body: string
}

export class PublishReleaseUseCase {
  constructor(private readonly github: GitHubAdapter) {}

  async execute(params: PublishReleaseParams): Promise<void> {
    const { owner, repo, manifest, tag, name, body } = params

    // 1. Guardar manifest temporalmente
    const tempDir = join(tmpdir(), `mc-modpack-${Date.now()}`)
    const manifestPath = join(tempDir, 'manifest.json')
    
    try {
      // Crear carpeta temporal (fs/promises rm/mkdir)
      const fs = await import('fs/promises')
      await fs.mkdir(tempDir, { recursive: true })
      
      await writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8')

      // 2. Crear release en GitHub
      const release = await this.github.createRelease(owner, repo, tag, name, body)

      // 3. Subir el manifest como asset
      const manifestData = await fs.readFile(manifestPath)
      await this.github.uploadAsset(owner, repo, release.id, 'manifest.json', manifestData)

    } catch (error) {
      throw new Error(`Error al publicar release: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      // Limpiar temporal
      try {
        await rm(tempDir, { recursive: true, force: true })
      } catch {
        // Ignorar error al limpiar
      }
    }
  }
}
