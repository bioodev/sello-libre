import { useState, useEffect } from 'react'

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

export default function R2Migrator() {
  const [status, setStatus] = useState<MigrationStatus | null>(null)
  const [releases, setReleases] = useState<Release[]>([])
  const [loading, setLoading] = useState(false)
  const [migrating, setMigrating] = useState(false)
  const [result, setResult] = useState<MigrationResult | null>(null)
  const [batchSize, setBatchSize] = useState(5)
  const [selectedRelease, setSelectedRelease] = useState<number | null>(null)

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

  const handleMigrateAll = async () => {
    if (!status || status.pending === 0) return

    const confirmed = confirm(
      `¿Migrar TODOS los ${status.pending} tracks pendientes? ` +
      `Esto puede tomar varios minutos y consumir ancho de banda.`
    )

    if (!confirmed) return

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
          message: `Migrated ${totalMigrated} of ${status.pending} tracks...`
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
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-display text-2xl mb-2">Migrar a Cloudflare R2</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Migra archivos de audio desde archive.org a R2 para carga rápida.
          Los archivos de archive.org se mantienen como backup.
        </p>
      </div>

      {/* Status */}
      {loading ? (
        <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6">
          <p className="text-neutral-500">Cargando estado...</p>
        </div>
      ) : status && (
        <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
          <h3 className="font-display text-lg">Estado General</h3>

          <div className="grid grid-cols-3 gap-4">
            <div className="stat-card">
              <div className="text-3xl font-display">{status.total}</div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">Total Tracks</div>
            </div>
            <div className="stat-card bg-green-50 dark:bg-green-950/30">
              <div className="text-3xl font-display text-green-700 dark:text-green-400">
                {status.migrated}
              </div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">En R2</div>
            </div>
            <div className="stat-card bg-orange-50 dark:bg-orange-950/30">
              <div className="text-3xl font-display text-orange-700 dark:text-orange-400">
                {status.pending}
              </div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">Pendientes</div>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span>Progreso</span>
              <span className="font-mono">{status.progress}%</span>
            </div>
            <div className="h-4 bg-neutral-200 dark:bg-neutral-800 border-2 border-neutral-300 dark:border-neutral-700">
              <div
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${status.progress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Migration Controls */}
      {status && status.pending > 0 && (
        <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
          <h3 className="font-display text-lg">Opciones de Migración</h3>

          {/* Batch Migration */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Tamaño de Lote
              </label>
              <select
                value={batchSize}
                onChange={(e) => setBatchSize(Number(e.target.value))}
                disabled={migrating}
                className="w-full px-4 py-2 border-2 border-neutral-300 dark:border-neutral-700
                         bg-white dark:bg-neutral-950
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent
                         disabled:opacity-50"
              >
                <option value={1}>1 track</option>
                <option value={5}>5 tracks</option>
                <option value={10}>10 tracks</option>
              </select>
              <p className="text-xs text-neutral-500 mt-1">
                Número de archivos a migrar por lote
              </p>
            </div>

            {releases.length > 0 && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  Filtrar por Release (Opcional)
                </label>
                <select
                  value={selectedRelease || ''}
                  onChange={(e) => setSelectedRelease(e.target.value ? Number(e.target.value) : null)}
                  disabled={migrating}
                  className="w-full px-4 py-2 border-2 border-neutral-300 dark:border-neutral-700
                           bg-white dark:bg-neutral-950
                           focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent
                           disabled:opacity-50"
                >
                  <option value="">Todos los releases</option>
                  {releases.map(release => (
                    <option key={release.id} value={release.id}>
                      {release.catalogNumber} - {release.title} ({release.pendingTracks} pendientes)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex gap-4">
              <button
                onClick={handleMigrateBatch}
                disabled={migrating}
                className="btn-brutalist flex-1"
              >
                {migrating ? 'Migrando...' : `Migrar ${batchSize} Track(s)`}
              </button>
              <button
                onClick={handleMigrateAll}
                disabled={migrating}
                className="px-6 py-2 border-2 border-accent text-accent
                         hover:bg-accent hover:text-white
                         disabled:opacity-50"
              >
                Migrar Todos ({status.pending})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
          <div className={`p-4 border-2 ${
            result.success
              ? 'bg-green-50 dark:bg-green-950/30 border-green-500 text-green-700 dark:text-green-400'
              : 'bg-red-50 dark:bg-red-950/30 border-red-500 text-red-700 dark:text-red-400'
          }`}>
            <p className="font-medium">
              {result.success ? '✅ Migración Completada' : '❌ Error en la Migración'}
            </p>
            <p className="text-sm mt-1">{result.message}</p>
          </div>

          {result.results.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Detalles:</h4>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {result.results.map((item, i) => (
                  <div
                    key={i}
                    className={`p-3 border ${
                      item.error
                        ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30'
                        : 'border-green-300 dark:border-green-800 bg-green-50 dark:bg-green-950/30'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <p className="text-sm font-medium">{item.title || `Track #${item.id}`}</p>
                        {item.r2Key && (
                          <p className="text-xs text-neutral-600 dark:text-neutral-400 font-mono">
                            {item.r2Key}
                          </p>
                        )}
                        {item.error && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                            Error: {item.error}
                          </p>
                        )}
                      </div>
                      {item.size && (
                        <span className="text-xs text-neutral-500">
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
            className="px-6 py-2 border-2 border-neutral-300 dark:border-neutral-700
                     hover:bg-neutral-100 dark:hover:bg-neutral-900"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Info */}
      <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-900">
        <h3 className="font-display text-lg mb-2">ℹ️ Información</h3>
        <div className="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
          <p>
            <strong>Redundancia:</strong> Los archivos se copian a R2 pero se mantiene
            la URL de archive.org como backup.
          </p>
          <p>
            <strong>Streaming:</strong> El reproductor usa primero R2 (rápido) y
            automáticamente recurre a archive.org si falla.
          </p>
          <p>
            <strong>Costo:</strong> R2 cobra por almacenamiento y transferencia.
            Solo migra lo que realmente necesites.
          </p>
          <p>
            <strong>Reversible:</strong> Puedes eliminar archivos de R2 y seguir
            usando archive.org como fallback.
          </p>
        </div>
      </div>

      {status && status.pending === 0 && (
        <div className="border-2 border-green-500 p-6 bg-green-50 dark:bg-green-950/30">
          <p className="text-green-700 dark:text-green-400 font-medium">
            🎉 Todos los tracks están en R2
          </p>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-2">
            No hay tracks pendientes para migrar. Los archivos de archive.org
            se mantienen como backup automático.
          </p>
        </div>
      )}
    </div>
  )
}
