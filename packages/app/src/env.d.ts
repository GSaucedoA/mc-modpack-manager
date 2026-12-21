/// <reference types="electron-vite/node" />

import type { ManifestVersion, ModSearchResult, ModVersion } from '@mc-modpack-manager/shared'
import type { GameApi } from './features/game/types'
import type { VersionsApi } from './features/versions/types'
import type { AccountApi } from './features/account/types'

declare global {
  interface Window {
    api: {
      github: {
        loginStart: () => Promise<{ userCode: string; verificationUri: string; expiresAt: number }>
        loginWait: () => Promise<string>
        loginCancel: () => Promise<void>
        validatePat: (pat: string) => Promise<{
          valid: boolean
          login?: string
          avatarUrl?: string
        }>
        getUser: (pat: string) => Promise<{
          login: string
          avatarUrl: string
        }>
        listReleases: (params: { owner: string; repo: string }) => Promise<unknown[]>
        createRelease: (params: { owner: string; repo: string; tag: string; name: string; body: string }) => Promise<unknown>
        uploadAsset: (params: { owner: string; repo: string; releaseId: number; name: string; path: string }) => Promise<unknown>
      }
      modpack: {
        checkForUpdate: (params: {
          owner: string
          repo: string
          currentPackVersion: string
          appVersion: string
          githubPat?: string
        }) => Promise<
          | { updateAvailable: false; latestVersion: string }
          | { updateAvailable: true; latestVersion: string; manifest: ManifestVersion }
          | { updateAvailable: false; latestVersion: string; appUpdateRequired: true; minimumAppVersion: string }
          | { updateAvailable: false; latestVersion: string; problem: 'no-access' | 'offline' | 'unknown'; message: string }
        >
        createRepo: (params: { repoName: string }) => Promise<{
          owner: string; repo: string; htmlUrl: string; created: boolean
        }>
        connectRepo: (params: { owner: string; repoName: string }) => Promise<{
          owner: string; repo: string; htmlUrl: string; created: boolean
        }>
        install: (params: {
          manifest: ManifestVersion
          instancePath: string
          githubPat?: string
        }) => Promise<{
          installed: string[]
          removed: string[]
          skipped: string[]
          manual: Array<{ filename: string; pageUrl: string }>
        }>
        applyMigrations: (params: {
          manifest: ManifestVersion
          instancePath: string
          oldVersion: string
          oldServerIp?: string
        }) => Promise<{
          applied: string[]
          skipped: string[]
          failed: Array<{ id: string; error: string }>
        }>
        scanLocalInstance: (instancePath: string) => Promise<ManifestVersion>
        /** Packs que el usuario ya administra en GitHub; latestVersion null = sin versiones publicadas */
        findRepos: (githubPat: string) => Promise<Array<{
          owner: string; repo: string; htmlUrl: string; private: boolean; latestVersion: string | null
        }>>
      }
      modSource: {
        search: (params: {
          source: 'modrinth' | 'curseforge' | 'local'
          query: string
          gameVersion: string
          loader: string
          curseForgeApiKey?: string
        }) => Promise<ModSearchResult[]>
        resolve: (params: {
          source: 'modrinth' | 'curseforge' | 'local'
          sourceId: string
          versionId: string
          gameVersion?: string
          loader?: string
          curseForgeApiKey?: string
        }) => Promise<ModVersion>
        resolveDeps: (params: {
          mods: Array<{ source: string; sourceId: string; versionId: string }>
          gameVersion: string
          loader: string
          curseForgeApiKey?: string
        }) => Promise<{
          resolved: Array<{ source: string; version: ModVersion }>
          unresolved: string[]
        }>
      }
      launcher: {
        detect: () => Promise<Array<{ id: string; displayName: string; installPath: string }>>
        listProfiles: (params: { launcherId: string; customPath?: string }) => Promise<Array<{
          id: string; name: string; instancePath: string; gameVersion: string; loaderVersion: string
        }>>
        createOrUpdateProfile: (params: {
          launcherId: string
          customPath?: string
          profile: { id: string; name: string; instancePath: string; gameVersion: string; loaderVersion: string }
        }) => Promise<void>
        launch: (params: { launcherId: string; profileId: string; customPath?: string }) => Promise<void>
      }
      system: {
        selectFolder: () => Promise<string | null>
        selectFile: (filters: Array<{ name: string; extensions: string[] }>) => Promise<string | null>
        getFileHash: (filePath: string) => Promise<string>
        getAppVersion: () => Promise<string>
        exportDiagnostics: () => Promise<boolean>
        detectJava: () => Promise<{ version: number | null; fullVersion: string | null; valid: boolean }>
        createBackup: (instancePath: string) => Promise<string | null>
        openExternal: (url: string) => Promise<void>
        openFolder: (folderPath: string) => Promise<void>
      }
      versions: VersionsApi
      account: AccountApi
      game: GameApi
      appUpdate: {
        check: () => Promise<{ version: string; releaseDate: string; releaseNotes?: string } | null>
        download: () => Promise<void>
        install: () => Promise<void>
      }
      admin: {
        publishRelease: (params: { 
          owner: string; 
          repo: string; 
          tag: string;
          name: string;
          body: string;
          manifest: ManifestVersion;
          curseForgeApiKey?: string;
        }) => Promise<void>
        generateServerMods: (params: { manifest: ManifestVersion; curseForgeApiKey?: string }) => Promise<string>
        syncToServer: (params: { 
          zipPath: string; 
          serverUrl: string; 
          apiKey: string;
          serverId: string;
        }) => Promise<void>
      }
    }
  }
}
