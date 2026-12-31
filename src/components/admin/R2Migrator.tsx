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
        <h2 class="font-display text-2xl mb-2">{labels.title}</h2>
        <p class="text-sm text-neutral-600 dark:text-neutral-400">
          {labels.description}
        </p>
      </div>

      {/* Status */}
      {loading ? (
        <div class="border-2 border-neutral-200 dark:border-neutral-800 p-6">
          <p class="text-neutral-500">{labels.loadingStatus}</p>
        </div>
      ) : status && (
        <div class="border-2 border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
          <h3 class="font-display text-lg">{labels.generalStatus}</h3>

          <div class="grid grid-cols-3 gap-4">
            <div class="stat-card">
              <div class="text-3xl font-display">{status.total}</div>
              <div class="text-sm text-neutral-600 dark:text-neutral-400">{labels.totalTracks}</div>
            </div>
            <div class="stat-card bg-green-50 dark:bg-green-950/30">
              <div class="text-3xl font-display text-green-700 dark:text-green-400">
                {status.migrated}
              </div>
              <div class="text-sm text-neutral-600 dark:text-neutral-400">{labels.inR2}</div>
            </div>
            <div class="stat-card bg-orange-50 dark:bg-orange-950/30">
              <div class="text-3xl font-display text-orange-700 dark:text-orange-400">
                {status.pending}
              </div>
              <div class="text-sm text-neutral-600 dark:text-neutral-400">{labels.pending}</div>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div class="flex justify-between text-sm mb-2">
              <span>{labels.progress}</span>
              <span class="font-mono">{status.progress}%</span>
            </div>
            <div class="h-4 bg-neutral-200 dark:bg-neutral-800 border-2 border-neutral-300 dark:border-neutral-700">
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
        <div class="border-2 border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
          <h3 class="font-display text-lg">{labels.migrationOptions}</h3>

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
                class="w-full px-4 py-2 border-2 border-neutral-300 dark:border-neutral-700
                         bg-white dark:bg-neutral-950
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent
                         disabled:opacity-50"
              >
                <option value={1}>1 {labels.track}</option>
                <option value={5}>5 {labels.tracks}</option>
                <option value={10}>10 {labels.tracks}</option>
              </select>
              <p class="text-xs text-neutral-500 mt-1">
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
                  class="w-full px-4 py-2 border-2 border-neutral-300 dark:border-neutral-700
                           bg-white dark:bg-neutral-950
                           focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent
                           disabled:opacity-50"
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
                class="btn-brutalist flex-1"
              >
                {migrating ? labels.migrating : `${labels.migrate} ${batchSize} ${batchSize === 1 ? labels.track : labels.tracks}`}
              </button>
              <button
                onClick={handleMigrateAll}
                disabled={migrating}
                class="px-6 py-2 border-2 border-accent text-accent
                         hover:bg-accent hover:text-white
                         disabled:opacity-50"
              >
                {labels.migrateAll.replace('{count}', String(status.pending))}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {result && (
        <div class="border-2 border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
          <div role={result.success ? 'status' : 'alert'} class={`p-4 border-2 ${
            result.success
              ? 'bg-green-50 dark:bg-green-950/30 border-green-500 text-green-700 dark:text-green-400'
              : 'bg-red-50 dark:bg-red-950/30 border-red-500 text-red-700 dark:text-red-400'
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
                        ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30'
                        : 'border-green-300 dark:border-green-800 bg-green-50 dark:bg-green-950/30'
                    }`}
                  >
                    <div class="flex justify-between items-start">
                      <div class="flex-1">
                        <p class="text-sm font-medium">{item.title || `Track #${item.id}`}</p>
                        {item.r2Key && (
                          <p class="text-xs text-neutral-600 dark:text-neutral-400 font-mono">
                            {item.r2Key}
                          </p>
                        )}
                        {item.error && (
                          <p class="text-xs text-red-600 dark:text-red-400 mt-1">
                            Error: {item.error}
                          </p>
                        )}
                      </div>
                      {item.size && (
                        <span class="text-xs text-neutral-500">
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
            class="px-6 py-2 border-2 border-neutral-300 dark:border-neutral-700
                     hover:bg-neutral-100 dark:hover:bg-neutral-900"
          >
            {labels.close}
          </button>
        </div>
      )}

      {/* Info */}
      <div class="border-2 border-neutral-200 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-900">
        <h3 class="font-display text-lg mb-2">ℹ️ {labels.info}</h3>
        <div class="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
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
        <div class="border-2 border-green-500 p-6 bg-green-50 dark:bg-green-950/30">
          <p class="text-green-700 dark:text-green-400 font-medium">
            🎉 {labels.allMigrated}
          </p>
          <p class="text-sm text-neutral-600 dark:text-neutral-400 mt-2">
            {labels.allMigratedDesc}
          </p>
        </div>
      )}
    </div>
  )
}
