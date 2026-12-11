/**
 * Aviso de que la app es independiente. Mojang pide que nombre, icono y textos
 * no den a entender una relación oficial con Minecraft, Mojang Studios o Microsoft.
 */
export const THIRD_PARTY_NOTICE =
  'MCModPackManager es una aplicación independiente de terceros. No es un producto oficial de Minecraft ' +
  'y no está aprobada por Mojang Studios ni Microsoft, ni asociada con ellos.'

export default function ThirdPartyNotice({ className = '' }: { className?: string }) {
  return <p className={`text-[11px] leading-relaxed text-muted ${className}`}>{THIRD_PARTY_NOTICE}</p>
}
