import { useState } from 'react'
import type { NetlabelData } from '@/lib/import-netlabel'

interface ImportResult {
  success: boolean
  results?: {
    artists: { created: number; skipped: number }
    releases: { created: number; skipped: number }
    tracks: { created: number; skipped: number }
    errors: string[]
  }
  message?: string
  error?: string
}

export default function NetlabelImporter() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<NetlabelData | null>(null)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    setError(null)
    setResult(null)
    setPreview(null)

    if (!selectedFile.name.endsWith('.json')) {
      setError('El archivo debe ser un JSON (.json)')
      return
    }

    try {
      const text = await selectedFile.text()
      const data = JSON.parse(text) as NetlabelData

      // Validate structure
      if (!data.items || !Array.isArray(data.items)) {
        setError('El JSON debe tener un array "items"')
        return
      }

      if (data.items.length === 0) {
        setError('El JSON no contiene items para importar')
        return
      }

      // Check first item has required fields
      const firstItem = data.items[0]
      const requiredFields = ['identifier', 'title', 'creator', 'date']
      const missingFields = requiredFields.filter(field => !(field in firstItem))

      if (missingFields.length > 0) {
        setError(`Faltan campos requeridos: ${missingFields.join(', ')}`)
        return
      }

      setFile(selectedFile)
      setPreview(data)
    } catch (err) {
      setError(`Error al leer el archivo: ${err instanceof Error ? err.message : 'Error desconocido'}`)
    }
  }

  const handleImport = async () => {
    if (!preview) return

    setImporting(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch('/api/admin/import/netlabel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preview),
      })

      const data = await response.json()
      setResult(data)

      if (!data.success) {
        setError(data.message || data.error || 'Error desconocido')
      }
    } catch (err) {
      setError(`Error al importar: ${err instanceof Error ? err.message : 'Error desconocido'}`)
    } finally {
      setImporting(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setPreview(null)
    setResult(null)
    setError(null)
  }

  const handleImportPuebloNuevo = async () => {
    setImporting(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch('/api/admin/import/pueblo-nuevo', {
        method: 'POST',
      })

      const data = await response.json()
      setResult(data)

      if (!data.success) {
        setError(data.message || data.error || 'Error desconocido')
      }
    } catch (err) {
      setError(`Error al importar: ${err instanceof Error ? err.message : 'Error desconocido'}`)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-display text-2xl mb-2">Importar Netlabel</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Importa datos de netlabels desde archive.org en formato JSON
        </p>
      </div>

      {/* Quick Import: Pueblo Nuevo */}
      <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-900">
        <h3 className="font-display text-lg mb-2">Importación Rápida</h3>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
          Importar datos de Pueblo Nuevo (incluidos en el código)
        </p>
        <button
          onClick={handleImportPuebloNuevo}
          disabled={importing}
          className="btn-brutalist"
        >
          {importing ? 'Importando...' : 'Importar Pueblo Nuevo'}
        </button>
      </div>

      {/* File Upload */}
      {!preview && !result && (
        <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6">
          <h3 className="font-display text-lg mb-4">Importación Personalizada</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Seleccionar archivo JSON
              </label>
              <input
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="w-full px-4 py-2 border-2 border-neutral-300 dark:border-neutral-700
                         bg-white dark:bg-neutral-950
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
              <p className="text-xs text-neutral-500 mt-2">
                Formato: JSON generado desde archive.org (ver documentación)
              </p>
            </div>

            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-950/30 border-2 border-red-500 text-red-700 dark:text-red-400">
                <p className="text-sm font-medium">❌ Error</p>
                <p className="text-sm mt-1">{error}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Preview */}
      {preview && !result && (
        <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
          <h3 className="font-display text-lg">Vista Previa</h3>

          <div className="grid grid-cols-3 gap-4">
            <div className="stat-card">
              <div className="text-3xl font-display">{preview.totalItems}</div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">Releases</div>
            </div>
            <div className="stat-card">
              <div className="text-3xl font-display">{preview.totalAudioFiles}</div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">Tracks</div>
            </div>
            <div className="stat-card">
              <div className="text-3xl font-display">
                {new Set(preview.items.map(i => i.creator)).size}
              </div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">Artistas</div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-medium mb-2">Primeros Releases:</h4>
            <div className="space-y-2">
              {preview.items.slice(0, 5).map((item) => (
                <div
                  key={item.identifier}
                  className="p-3 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"
                >
                  <div className="font-medium text-sm">{item.title}</div>
                  <div className="text-xs text-neutral-600 dark:text-neutral-400">
                    {item.creator} • {new Date(item.date).getFullYear()}
                  </div>
                </div>
              ))}
              {preview.items.length > 5 && (
                <p className="text-xs text-neutral-500">
                  ... y {preview.items.length - 5} más
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleImport}
              disabled={importing}
              className="btn-brutalist flex-1"
            >
              {importing ? 'Importando...' : 'Confirmar Importación'}
            </button>
            <button
              onClick={handleReset}
              disabled={importing}
              className="px-6 py-2 border-2 border-neutral-300 dark:border-neutral-700
                       hover:bg-neutral-100 dark:hover:bg-neutral-900"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6 space-y-4">
          <div className={`p-4 border-2 ${
            result.success
              ? 'bg-green-50 dark:bg-green-950/30 border-green-500 text-green-700 dark:text-green-400'
              : 'bg-red-50 dark:bg-red-950/30 border-red-500 text-red-700 dark:text-red-400'
          }`}>
            <p className="font-medium">
              {result.success ? '✅ Importación Completada' : '❌ Error en la Importación'}
            </p>
            {result.message && <p className="text-sm mt-1">{result.message}</p>}
          </div>

          {result.results && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium mb-2">Creados</h4>
                  <ul className="space-y-1 text-sm">
                    <li>Artistas: {result.results.artists.created}</li>
                    <li>Releases: {result.results.releases.created}</li>
                    <li>Tracks: {result.results.tracks.created}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-medium mb-2">Omitidos</h4>
                  <ul className="space-y-1 text-sm">
                    <li>Artistas: {result.results.artists.skipped}</li>
                    <li>Releases: {result.results.releases.skipped}</li>
                    <li>Tracks: {result.results.tracks.skipped}</li>
                  </ul>
                </div>
              </div>

              {result.results.errors.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2 text-red-700 dark:text-red-400">
                    Errores ({result.results.errors.length}):
                  </h4>
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {result.results.errors.map((err, i) => (
                      <p key={i} className="text-xs text-red-600 dark:text-red-500">
                        {err}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-4">
            <a href="/releases" className="btn-brutalist flex-1 text-center">
              Ver Releases
            </a>
            <button
              onClick={handleReset}
              className="px-6 py-2 border-2 border-neutral-300 dark:border-neutral-700
                       hover:bg-neutral-100 dark:hover:bg-neutral-900"
            >
              Importar Otro
            </button>
          </div>
        </div>
      )}

      {/* Documentation */}
      <div className="border-2 border-neutral-200 dark:border-neutral-800 p-6 bg-neutral-50 dark:bg-neutral-900">
        <h3 className="font-display text-lg mb-2">📚 Documentación</h3>
        <div className="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
          <p>
            <strong>Formato del JSON:</strong> Ver <code className="text-xs">IMPORT_NETLABELS.md</code>
          </p>
          <p>
            <strong>Generar desde archive.org:</strong>
          </p>
          <pre className="text-xs bg-white dark:bg-neutral-950 p-2 border border-neutral-200 dark:border-neutral-800 overflow-x-auto">
python scripts/scrape-netlabel.py mi-netlabel-collection
          </pre>
          <p className="text-xs">
            El script generará un archivo JSON listo para importar
          </p>
        </div>
      </div>
    </div>
  )
}
