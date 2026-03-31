// Sistema de localización — implementado en feat/app-shell
// Idioma base: español (es.json)
export function useI18n() {
  const t = (key: string): string => key
  return { t }
}
