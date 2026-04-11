import axios from 'axios'
import { readFile } from 'fs/promises'
import { basename } from 'path'
import type { ServerInteractor, ServerStatus } from '@mc-modpack-manager/shared'

export interface PelicanConfig {
  baseUrl: string
  apiKey: string
  serverId: string
}

export class PelicanServerInteractor implements ServerInteractor {
  readonly id = 'pelican'
  readonly displayName = 'Pelican / Pterodactyl'

  constructor(private readonly config: PelicanConfig) {}

  async getStatus(): Promise<ServerStatus> {
    try {
      const response = await axios.get(`${this.config.baseUrl}/api/client/servers/${this.config.serverId}/resources`, {
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          Accept: 'application/json',
        },
      })
      const { data } = response
      return {
        online: data.attributes?.current_state === 'running',
      }
    } catch (error) {
      console.error('Error getting server status:', error)
      return { online: false }
    }
  }

  async uploadServerMods(zipPath: string, onProgress?: (pct: number) => void): Promise<void> {
    try {
      // 1. Obtener la URL de subida
      const uploadUrlResponse = await axios.get(
        `${this.config.baseUrl}/api/client/servers/${this.config.serverId}/files/upload`,
        {
          headers: {
            Authorization: `Bearer ${this.config.apiKey}`,
            Accept: 'application/json',
          },
        }
      )
      const uploadUrl = uploadUrlResponse.data.attributes.url

      // 2. Subir el archivo
      const fileBuffer = await readFile(zipPath)
      const fileName = basename(zipPath)

      // En Node.js, Axios puede aceptar un FormData de la API de Web (v20+)
      const formData = new FormData()
      formData.append('files', new Blob([fileBuffer]), fileName)

      await axios.post(uploadUrl, formData, {
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total)
            onProgress(pct)
          }
        },
      })
    } catch (error) {
      throw new Error(`Error uploading server mods: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async updateModLoader(): Promise<void> {
    throw new Error('Update mod loader via Pelican is not yet supported')
  }

  async restart(): Promise<void> {
    try {
      await axios.post(
        `${this.config.baseUrl}/api/client/servers/${this.config.serverId}/power`,
        { signal: 'restart' },
        {
          headers: {
            Authorization: `Bearer ${this.config.apiKey}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
        }
      )
    } catch (error) {
      throw new Error(`Error restarting server: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }
}
