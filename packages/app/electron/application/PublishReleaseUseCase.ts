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

      // 1. Crear release en GitHub primero para tener el ID donde subir assets
      const release = await this.github.createRelease(owner, repo, tag, name, body)

      // 2. Asegurar SHA256 reales y subir mods locales
      const updatedMods: ManifestMod[] = []
      for (const mod of manifest.mods) {
        if (mod.source === 'local' && mod.localPath) {
          // Es un mod local pendiente de subir
          const fileData = await import('fs/promises').then(fs => fs.readFile(mod.localPath!))
          const assetName = mod.filename
          
          // Subir a GitHub
          const asset = await this.github.uploadAsset(owner, repo, release.id, assetName, fileData)
          
          // El downloadUrl será el browser_download_url de GitHub
          updatedMods.push({ 
            ...mod, 
            downloadUrl: asset.browser_download_url,
            localPath: undefined // Limpiar el path local para el manifest final
          })
        } else if (mod.source === 'modrinth' || mod.sha256.length === 40) {
          // Resolver y hashear mods de fuentes externas si es necesario
          const downloadUrl = await this.resolver.getDownloadUrl(mod)
          const tempFile = join(tempDir, mod.filename)
          
          await this.fs.downloadFile(downloadUrl, tempFile)
          const realSha256 = await this.fs.sha256(tempFile)
          
          updatedMods.push({ ...mod, sha256: realSha256 })
          await rm(tempFile, { force: true })
        } else {
          updatedMods.push(mod)
        }
      }

      const finalManifest: ManifestVersion = {
        ...manifest,
        mods: updatedMods,
      }

      // 3. Guardar manifest final
      await writeFile(manifestPath, JSON.stringify(finalManifest, null, 2), 'utf-8')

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
