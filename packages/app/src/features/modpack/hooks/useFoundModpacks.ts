import { useEffect, useState } from 'react'

export interface FoundModpack {
  owner: string
  repo: string
  htmlUrl: string
  private: boolean
  /** null: el pack existe pero aún no tiene versiones publicadas */
  latestVersion: string | null
}

export type FoundModpacksState =
  | { state: 'idle' }
  | { state: 'searching' }
  | { state: 'done'; packs: FoundModpack[] }
  | { state: 'error'; message: string }

/** Busca en GitHub los packs que el usuario ya administra en cuanto hay una sesión de GitHub. */
export function useFoundModpacks(githubPat: string | null, enabled: boolean): FoundModpacksState {
  const [result, setResult] = useState<FoundModpacksState>({ state: 'idle' })

  useEffect(() => {
    if (!githubPat || !enabled) return
    let cancelled = false
    setResult({ state: 'searching' })
    window.api.modpack
      .findRepos(githubPat)
      .then(packs => { if (!cancelled) setResult({ state: 'done', packs }) })
      .catch((error: unknown) => {
        if (!cancelled) setResult({ state: 'error', message: error instanceof Error ? error.message : String(error) })
      })
    return () => { cancelled = true }
  }, [githubPat, enabled])

  return result
}
