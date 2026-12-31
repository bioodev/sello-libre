import { useState, useEffect } from 'react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

interface MigrationStatus {
  total: number
  migrated: number
  pending: number
  progress: number
}

interface MigrationResult {
  success: boolean
  migrated: number
  failed: number
  results: Array<{
    id: number
    title?: string
    r2Key?: string
    size?: number
    error?: string
  }>
  message: string
}

interface Release {
  id: number
  title: string
  catalogNumber: string
  pendingTracks: number
}

interface MigrateLabels {
  title: string
  description: string
  loadingStatus: string
  generalStatus: string
  totalTracks: string
  inR2: string
  pending: string
  progress: string
  migrationOptions: string
  batchSize: string
  batchSizeNote: string
  track: string
  tracks: string
  filterByRelease: string
  allReleases: string
  pendingCount: string
  migrate: string
  migrateAll: string
  migrating: string
  migrationCompleted: string
  migrationError: string
  details: string
  close: string
  info: string
  redundancy: string
  redundancyDesc: string
  streaming: string
  streamingDesc: string
  cost: string
  costDesc: string
  reversible: string
  reversibleDesc: string
  allMigrated: string
  allMigratedDesc: string
  confirmMigrateAll: string
  migratingCount: string
  cancel?: string
}

interface R2MigratorProps {
  labels: MigrateLabels
}

export default function R2Migrator({ labels }: R2MigratorProps) {
  const [status, setStatus] = useState<MigrationStatus | null>(null)
  const [releases, setReleases] = useState<Release[]>([])
  const [loading, setLoading] = useState(false)
  const [migrating, setMigrating] = useState(false)
  const [result, setResult] = useState<MigrationResult | null>(null)
  const [batchSize, setBatchSize] = useState(5)
  const [selectedRelease, setSelectedRelease] = useState<number | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  // Load status on mount
  useEffect(() => {
    loadStatus()
    loadReleases()
  }, [])

  const loadStatus = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/admin/migrate-to-r2')
      const data = await response.json()
      setStatus(data)
    } catch (error) {
      console.error('Error loading status:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadReleases = async () => {
    // TODO: Implement endpoint to list releases with pending tracks
    // For now, this feature is optional
    setReleases([])
  }

  const handleMigrateBatch = async () => {
    setMigrating(true)
    setResult(null)

    try {
      const response = await fetch('/api/admin/migrate-to-r2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          limit: batchSize,
          releaseId: selectedRelease
        })
      })

      const data = await response.json()
      setResult(data)

      // Reload status
      await loadStatus()
      await loadReleases()
    } catch (error) {
      setResult({
        success: false,
        migrated: 0,
        failed: 0,
        results: [],
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    } finally {
      setMigrating(false)
    }
  }

  const handleMigrateAll = () => {
    if (!status || status.pending === 0) return
    setConfirmOpen(true)
  }

  const runMigrateAll = async () => {
    setConfirmOpen(false)
    if (!status || status.pending === 0) return

    setMigrating(true)
    setResult(null)

    try {
      // Migrate in batches of 10
      let totalMigrated = 0
      let totalFailed = 0
      const allResults: any[] = []

      while (totalMigrated < status.pending) {
        const response = await fetch('/api/admin/migrate-to-r2', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ limit: 10 })
        })

        const data = await response.json()
        totalMigrated += data.migrated
        totalFailed += data.failed
        allResults.push(...data.results)

        // Update UI
        setResult({
          success: true,
          migrated: totalMigrated,
          failed: totalFailed,
          results: allResults,
          message: labels.migratingCount.replace('{migrated}', String(totalMigrated)).replace('{total}', String(status.pending))
        })

        if (data.migrated === 0) break // No more to migrate
      }

      // Final reload
      await loadStatus()
      await loadReleases()
    } catch (error) {
      setResult({
        success: false,
        migrated: 0,
        failed: 0,
        results: [],
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    } finally {
      setMigrating(false)
    }
  }

  return (
    <div class="space-y-6">
      <ConfirmDialog
        isOpen={confirmOpen}
        title={labels.migrateAll}
        message={labels.confirmMigrateAll.replace('{count}', String(status?.pending ?? 0))}
        confirmLabel={labels.migrateAll}
        cancelLabel={labels.cancel ?? 'Cancel'}
        closeLabel={labels.close}
        onConfirm={runMigrateAll}
        onCancel={() => setConfirmOpen(false)}
      />
      {/* Header */}
      <div>
        <p class="text-sm text-(--text-secondary)">
          {labels.description}
        </p>
      </div>

      {/* Status */}
      {loading ? (
        <div class="adm-card p-6">
          <p class="text-(--text-secondary)">{labels.loadingStatus}</p>
        </div>
      ) : status && (
        <div class="adm-card p-6 space-y-4">
          <h2 class="adm-section-title">{labels.generalStatus}</h2>

          <div class="grid grid-cols-3 gap-4">
            <div class="stat-card">
              <div class="adm-stat-value">{status.total}</div>
              <div class="text-sm text-(--text-secondary)">{labels.totalTracks}</div>
            </div>
            <div class="stat-card">
              <div class="adm-stat-value text-(--adm-ok)">
                {status.migrated}
              </div>
              <div class="text-sm text-(--text-secondary)">{labels.inR2}</div>
            </div>
            <div class="stat-card bg-orange-50 dark:bg-orange-950/30">
              <div class="adm-stat-value text-(--adm-warn)">
                {status.pending}
              </div>
              <div class="text-sm text-(--text-secondary)">{labels.pending}</div>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div class="flex justify-between text-sm mb-2">
              <span>{labels.progress}</span>
              <span class="font-mono">{status.progress}%</span>
            </div>
            <div class="h-4 bg-(--bg-secondary) border-2 border-(--border-color)">
              <div
                class="h-full bg-accent transition-[width] duration-300"
                style={{ width: `${status.progress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Migration Controls */}
      {status && status.pending > 0 && (
        <div class="adm-card p-6 space-y-4">
          <h2 class="adm-section-title">{labels.migrationOptions}</h2>

          {/* Batch Migration */}
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium mb-2">
                {labels.batchSize}
              </label>
              <select
                value={batchSize}
                onChange={(e) => setBatchSize(Number(e.target.value))}
                disabled={migrating}
                class="adm-input"
              >
                <option value={1}>1 {labels.track}</option>
                <option value={5}>5 {labels.tracks}</option>
                <option value={10}>10 {labels.tracks}</option>
              </select>
              <p class="text-xs text-(--text-secondary) mt-1">
                {labels.batchSizeNote}
              </p>
            </div>

            {releases.length > 0 && (
              <div>
                <label class="block text-sm font-medium mb-2">
                  {labels.filterByRelease}
                </label>
                <select
                  value={selectedRelease || ''}
                  onChange={(e) => setSelectedRelease(e.target.value ? Number(e.target.value) : null)}
                  disabled={migrating}
                  class="adm-input"
                >
                  <option value="">{labels.allReleases}</option>
                  {releases.map(release => (
                    <option key={release.id} value={release.id}>
                      {release.catalogNumber} - {release.title} ({labels.pendingCount.replace('{count}', String(release.pendingTracks))})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div class="flex gap-4">
              <button
                onClick={handleMigrateBatch}
                disabled={migrating}
                class="adm-btn adm-btn-primary flex-1"
              >
                {migrating ? labels.migrating : `${labels.migrate} ${batchSize} ${batchSize === 1 ? labels.track : labels.tracks}`}
              </button>
              <button
                onClick={handleMigrateAll}
                disabled={migrating}
                class="adm-btn"
              >
                {labels.migrateAll.replace('{count}', String(status.pending))}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {result && (
        <div class="adm-card p-6 space-y-4">
          <div role={result.success ? 'status' : 'alert'} class={`p-4 border-2 ${
            result.success
              ? 'adm-alert adm-alert-ok'
              : 'adm-alert adm-alert-error'
          }`}>
            <p class="font-medium">
              {result.success ? `✅ ${labels.migrationCompleted}` : `❌ ${labels.migrationError}`}
            </p>
            <p class="text-sm mt-1">{result.message}</p>
          </div>

          {result.results.length > 0 && (
            <div class="space-y-2">
              <h4 class="text-sm font-medium">{labels.details}</h4>
              <div class="max-h-96 overflow-y-auto space-y-2">
                {result.results.map((item, i) => (
                  <div
                    key={i}
                    class={`p-3 border ${
                      item.error
                        ? 'border-(--adm-danger) bg-(--surface)'
                        : 'border-(--adm-ok) bg-(--surface)'
                    }`}
                  >
                    <div class="flex justify-between items-start">
                      <div class="flex-1">
                        <p class="text-sm font-medium">{item.title || `Track #${item.id}`}</p>
                        {item.r2Key && (
                          <p class="text-xs text-(--text-secondary) font-mono">
                            {item.r2Key}
                          </p>
                        )}
                        {item.error && (
                          <p class="text-xs text-(--adm-danger) mt-1">
                            Error: {item.error}
                          </p>
                        )}
                      </div>
                      {item.size && (
                        <span class="text-xs text-(--text-secondary)">
                          {(item.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => setResult(null)}
            class="adm-btn"
          >
            {labels.close}
          </button>
        </div>
      )}

      {/* Info */}
      <div class="adm-card p-6 bg-(--bg-secondary)">
        <h2 class="adm-section-title mb-2">{labels.info}</h2>
        <div class="space-y-2 text-sm text-(--text-secondary)">
          <p>
            <strong>{labels.redundancy}</strong> {labels.redundancyDesc}
          </p>
          <p>
            <strong>{labels.streaming}</strong> {labels.streamingDesc}
          </p>
          <p>
            <strong>{labels.cost}</strong> {labels.costDesc}
          </p>
          <p>
            <strong>{labels.reversible}</strong> {labels.reversibleDesc}
          </p>
        </div>
      </div>

      {status && status.pending === 0 && (
        <div class="adm-alert adm-alert-ok p-6">
          <p class="text-(--adm-ok) font-medium">
            🎉 {labels.allMigrated}
          </p>
          <p class="text-sm text-(--text-secondary) mt-2">
            {labels.allMigratedDesc}
          </p>
        </div>
      )}
    </div>
  )
}
