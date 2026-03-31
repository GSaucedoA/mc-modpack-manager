/// <reference types="electron-vite/node" />

import type { ManifestVersion } from '@mc-modpack-manager/shared'

declare global {
  interface Window {
    api: {
      github: {
        validatePat: (pat: string) => Promise<{
          valid: boolean
          login?: string
          avatarUrl?: string
        }>
        getUser: (pat: string) => Promise<{
          login: string
          avatarUrl: string
        }>
      }
      modpack: {
        checkForUpdate: (params: {
          owner: string
          repo: string
          currentPackVersion: string
          appVersion: string
        }) => Promise<
          | { updateAvailable: false; latestVersion: string }
          | { updateAvailable: true; latestVersion: string; manifest: ManifestVersion }
          | { updateAvailable: false; latestVersion: string; appUpdateRequired: true; minimumAppVersion: string }
        >
        createRepo: (params: { repoName: string }) => Promise<{
          owner: string
          repo: string
          htmlUrl: string
          created: boolean
        }>
        connectRepo: (params: { owner: string; repoName: string }) => Promise<{
          owner: string
          repo: string
          htmlUrl: string
          created: boolean
        }>
      }
    }
  }
}
