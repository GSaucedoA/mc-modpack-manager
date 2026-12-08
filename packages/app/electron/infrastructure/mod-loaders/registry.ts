import type { ModLoader } from '@mc-modpack-manager/shared'
import { NeoForgeModLoader } from './NeoForgeModLoader'

/** Loaders soportados. Para agregar uno (Fabric, Quilt...) basta con implementar ModLoader y sumarlo aquí. */
export const modLoaders: ModLoader[] = [new NeoForgeModLoader()]
