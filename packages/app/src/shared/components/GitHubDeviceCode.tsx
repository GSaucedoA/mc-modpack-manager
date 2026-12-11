import Button from './Button'
import type { GitHubDeviceCodeView } from '../hooks/useGitHubDeviceLogin'

/** Muestra el código que el usuario escribe en github.com/login/device. */
export default function GitHubDeviceCode({ code, onCancel }: { code: GitHubDeviceCodeView; onCancel: () => void }) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface-2 p-4 text-center">
      <p className="text-xs text-muted">
        Escribe este código en la página de GitHub que se abrió en tu navegador ({code.verificationUri}). Ya está copiado.
      </p>
      <div className="font-mono text-2xl font-black tracking-[0.3em] text-default select-all">{code.userCode}</div>
      <p className="text-[11px] text-muted">Esperando a que autorices en GitHub…</p>
      <Button variant="ghost" size="sm" onClick={onCancel} className="text-xs">Cancelar</Button>
    </div>
  )
}
