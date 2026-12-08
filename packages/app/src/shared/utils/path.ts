/** `path.join` mínimo para el renderer (no tiene acceso a Node): respeta el separador de la ruta base. */
export function join(base: string, ...segments: string[]): string {
  const separator = base.includes('\\') ? '\\' : '/'
  return [base.replace(/[\\/]+$/, ''), ...segments].join(separator)
}
