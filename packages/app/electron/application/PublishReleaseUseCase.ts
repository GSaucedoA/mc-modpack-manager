import { readFile, writeFile, rm, mkdir } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import type { ManifestVersion, ManifestMod } from '@mc-modpack-manager/shared'
import type { GitHubAdapter } from '../infrastructure/GitHubAdapter'
import type { FileSystemAdapter } from '../infrastructure/FileSystemAdapter'
import { ManualDownloadRequiredError, type ModUrlResolverPort } from './ModUrlResolver'

export interface PublishReleaseParams {
  owner: string
  repo: string
  manifest: ManifestVersion
  tag: string
  name: string
  body: string
  curseForgeApiKey?: string
}

interface PublishContext {
  owner: string
  repo: string
  releaseId: number
  tempDir: string
}

const SHA256_HEX_LENGTH = 64

type OptionalModField = 'localPath' | 'downloadUrl' | 'manualDownloadPage'

function withoutField(mod: ManifestMod, field: OptionalModField): ManifestMod {
  const copy = { ...mod }
  delete copy[field]
  return copy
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

      // El release se crea primero para tener dónde subir los mods locales
      const release = await this.github.createRelease(owner, repo, tag, name, body)
      const context: PublishContext = { owner, repo, releaseId: release.id, tempDir }

      const finalMods: ManifestMod[] = []
      for (const mod of manifest.mods) {
        finalMods.push(await this.finalizeMod(mod, context))
      }

      const finalManifest: ManifestVersion = { ...manifest, mods: finalMods }
      await writeFile(manifestPath, JSON.stringify(finalManifest, null, 2), 'utf-8')
      await this.github.uploadAsset(owner, repo, release.id, 'manifest.json', await readFile(manifestPath))
    } catch (error) {
      throw new Error(`Error al publicar release: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      await rm(tempDir, { recursive: true, force: true })
    }
  }

  /** Deja el mod listo para que un jugador lo descargue sin credenciales y lo verifique por hash. */
  private async finalizeMod(mod: ManifestMod, context: PublishContext): Promise<ManifestMod> {
    if (mod.source === 'local' && mod.localPath) return this.uploadLocalMod(mod, mod.localPath, context)
    if (mod.source === 'curseforge') return this.pinCurseForgeMod(mod, context)
    if (mod.source === 'modrinth' || mod.sha256.length !== SHA256_HEX_LENGTH) {
      const url = await this.resolver.getDownloadUrl(mod)
      return { ...mod, sha256: await this.hashRemoteFile(url, mod.filename, context) }
    }
    return mod
  }

  private async uploadLocalMod(mod: ManifestMod, localPath: string, context: PublishContext): Promise<ManifestMod> {
    const published = withoutField(mod, 'localPath')
    const asset = await this.github.uploadAsset(
      context.owner, context.repo, context.releaseId, mod.filename, await readFile(localPath),
    )
    return { ...published, downloadUrl: asset.browser_download_url }
  }

  /**
   * Guarda el enlace del CDN de CurseForge en el manifest: así los jugadores descargan
   * sin API key. Si el autor no permite descargas por API, guarda la página para bajarlo a mano.
   */
  private async pinCurseForgeMod(mod: ManifestMod, context: PublishContext): Promise<ManifestMod> {
    if (mod.downloadUrl && !mod.manualDownloadPage && mod.sha256.length === SHA256_HEX_LENGTH) return mod

    try {
      const url = await this.resolver.getDownloadUrl(mod)
      return { ...withoutField(mod, 'manualDownloadPage'), downloadUrl: url, sha256: await this.hashRemoteFile(url, mod.filename, context) }
    } catch (error) {
      if (!(error instanceof ManualDownloadRequiredError)) throw error
      return { ...withoutField(mod, 'downloadUrl'), manualDownloadPage: error.pageUrl }
    }
  }

  private async hashRemoteFile(url: string, filename: string, context: PublishContext): Promise<string> {
    const tempFile = join(context.tempDir, filename)
    await this.fs.downloadFile(url, tempFile)
    const sha256 = await this.fs.sha256(tempFile)
    await rm(tempFile, { force: true })
    return sha256
  }
}
