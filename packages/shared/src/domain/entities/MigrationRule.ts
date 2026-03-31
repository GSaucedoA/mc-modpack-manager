export interface MigrationRule {
  type: string
  params: Record<string, string>
  description: string
}
