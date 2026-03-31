export type Sha256Hash = string

export function isValidSha256(hash: string): boolean {
  return /^[a-f0-9]{64}$/.test(hash)
}

export function hashesMatch(a: Sha256Hash, b: Sha256Hash): boolean {
  return a.toLowerCase() === b.toLowerCase()
}
