import { writeFile, rm, mkdir } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import type { ManifestVersion, ManifestMod } from '@mc-modpack-manager/shared'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'

export interface PublishReleaseParams {
  owner: string
  repo: string
  manifest: ManifestVersion
  tag: string
  name: string
  body: string
  curseForgeApiKey?: string
}

export interface ModUrlResolverPort {
  getDownloadUrl(mod: ManifestMod): Promise<string>
}

export class PublishReleaseUseCase {
  constructor(
    private readonly github: GitHubAdapter,
    private readonly fs: FileSystemAdapter,
    private readonly resolver: ModUrlResolverPort,
  ) {}

  async execute(params: PublishReleaseParams): Promise<void> {
    const { owner, repo, manifest, tag, name, body } = params

    const tempDir = join(tmpdir(), `mc-modpack-publish-${Date.now()}`)
    const manifestPath = join(tempDir, 'manifest.json')
    
    try {
      await mkdir(tempDir, { recursive: true })

      // 1. Asegurar SHA256 reales para todos los mods
      const updatedMods: ManifestMod[] = []
      for (const mod of manifest.mods) {
        // Si es Modrinth o si sospechamos que el SHA256 es en realidad un SHA1 (longitud 40)
        // CurseForge a veces da SHA1 si no hay SHA256 disponible
        if (mod.source === 'modrinth' || mod.sha256.length === 40) {
          const downloadUrl = await this.resolver.getDownloadUrl(mod)
          const tempFile = join(tempDir, mod.filename)
          
          await this.fs.downloadFile(downloadUrl, tempFile)
          const realSha256 = await this.fs.sha256(tempFile)
          
          updatedMods.push({ ...mod, sha256: realSha256 })
          // Limpiar el mod descargado para no ocupar espacio innecesario
          await rm(tempFile, { force: true })
        } else {
          updatedMods.push(mod)
        }
      }

      const finalManifest: ManifestVersion = {
        ...manifest,
        mods: updatedMods,
      }

      // 2. Guardar manifest final
      await writeFile(manifestPath, JSON.stringify(finalManifest, null, 2), 'utf-8')

      // 3. Crear release en GitHub
      const release = await this.github.createRelease(owner, repo, tag, name, body)

      // 4. Subir el manifest como asset
      const manifestData = await import('fs/promises').then(fs => fs.readFile(manifestPath))
      await this.github.uploadAsset(owner, repo, release.id, 'manifest.json', manifestData)

    } catch (error) {
      throw new Error(`Error al publicar release: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      await rm(tempDir, { recursive: true, force: true })
    }
  }
}
