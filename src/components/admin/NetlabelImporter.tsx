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

interface ImportLabels {
  title: string
  description: string
  quickImport: string
  quickImportDesc: string
  importPuebloNuevo: string
  customImport: string
  selectJsonFile: string
  jsonFormat: string
  preview: string
  releases: string
  tracks: string
  artists: string
  firstReleases: string
  more: string
  confirmImport: string
  cancel: string
  importing: string
  importCompleted: string
  importError: string
  created: string
  skipped: string
  errors: string
  viewReleases: string
  importAnother: string
  documentation: string
  jsonFormatNote: string
  seeDocs: string
  generateFromArchive: string
  scriptNote: string
  errorNotJson: string
  errorNoItems: string
  errorNoItemsArray: string
  errorMissingFields: string
  errorReadingFile: string
  errorImporting: string
}

interface NetlabelImporterProps {
  labels: ImportLabels
}

export default function NetlabelImporter({ labels }: NetlabelImporterProps) {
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
      setError(labels.errorNotJson)
      return
    }

    try {
      const text = await selectedFile.text()
      const data = JSON.parse(text) as NetlabelData

      // Validate structure
      if (!data.items || !Array.isArray(data.items)) {
        setError(labels.errorNoItemsArray)
        return
      }

      if (data.items.length === 0) {
        setError(labels.errorNoItems)
        return
      }

      // Check first item has required fields
      const firstItem = data.items[0]
      const requiredFields = ['identifier', 'title', 'creator', 'date']
      const missingFields = requiredFields.filter(field => !(field in firstItem))

      if (missingFields.length > 0) {
        setError(labels.errorMissingFields.replace('{fields}', missingFields.join(', ')))
        return
      }

      setFile(selectedFile)
      setPreview(data)
    } catch (err) {
      setError(labels.errorReadingFile.replace('{error}', err instanceof Error ? err.message : 'Unknown error'))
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
        setError(data.message || data.error || 'Unknown error')
      }
    } catch (err) {
      setError(labels.errorImporting.replace('{error}', err instanceof Error ? err.message : 'Unknown error'))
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
        setError(data.message || data.error || 'Unknown error')
      }
    } catch (err) {
      setError(labels.errorImporting.replace('{error}', err instanceof Error ? err.message : 'Unknown error'))
    } finally {
      setImporting(false)
    }
  }

  return (
    <div class="space-y-6">
      {/* Header */}
      <div>
        <p class="text-sm text-(--text-secondary)">
          {labels.description}
        </p>
      </div>

      {/* Quick Import: Pueblo Nuevo */}
      <div class="adm-card p-6 bg-(--bg-secondary)">
        <h2 class="adm-section-title mb-2">{labels.quickImport}</h2>
        <p class="text-sm text-(--text-secondary) mb-4">
          {labels.quickImportDesc}
        </p>
        <button
          onClick={handleImportPuebloNuevo}
          disabled={importing}
          class="adm-btn adm-btn-primary"
        >
          {importing ? labels.importing : labels.importPuebloNuevo}
        </button>
      </div>

      {/* File Upload */}
      {!preview && !result && (
        <div class="adm-card p-6">
          <h2 class="adm-section-title mb-4">{labels.customImport}</h2>

          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium mb-2">
                {labels.selectJsonFile}
              </label>
              <input
                type="file"
                accept=".json"
                onChange={handleFileChange}
                class="adm-input"
              />
              <p class="text-xs text-(--text-secondary) mt-2">
                {labels.jsonFormat}
              </p>
            </div>

            {error && (
              <div role="alert" class="adm-alert adm-alert-error">
                <p class="text-sm font-medium">❌ Error</p>
                <p class="text-sm mt-1">{error}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Preview */}
      {preview && !result && (
        <div class="adm-card p-6 space-y-4">
          <h2 class="adm-section-title">{labels.preview}</h2>

          <div class="grid grid-cols-3 gap-4">
            <div class="stat-card">
              <div class="adm-stat-value">{preview.totalItems}</div>
              <div class="text-sm text-(--text-secondary)">{labels.releases}</div>
            </div>
            <div class="stat-card">
              <div class="adm-stat-value">{preview.totalAudioFiles}</div>
              <div class="text-sm text-(--text-secondary)">{labels.tracks}</div>
            </div>
            <div class="stat-card">
              <div class="adm-stat-value">
                {new Set(preview.items.map(i => i.creator)).size}
              </div>
              <div class="text-sm text-(--text-secondary)">{labels.artists}</div>
            </div>
          </div>

          <div>
            <h4 class="text-sm font-medium mb-2">{labels.firstReleases}</h4>
            <div class="space-y-2">
              {preview.items.slice(0, 5).map((item) => (
                <div
                  key={item.identifier}
                  class="p-3 bg-(--bg-secondary) border border-(--border-color)"
                >
                  <div class="font-medium text-sm">{item.title}</div>
                  <div class="text-xs text-(--text-secondary)">
                    {item.creator} • {new Date(item.date).getFullYear()}
                  </div>
                </div>
              ))}
              {preview.items.length > 5 && (
                <p class="text-xs text-(--text-secondary)">
                  {labels.more.replace('{count}', String(preview.items.length - 5))}
                </p>
              )}
            </div>
          </div>

          <div class="flex gap-4">
            <button
              onClick={handleImport}
              disabled={importing}
              class="adm-btn adm-btn-primary flex-1"
            >
              {importing ? labels.importing : labels.confirmImport}
            </button>
            <button
              onClick={handleReset}
              disabled={importing}
              class="adm-btn"
            >
              {labels.cancel}
            </button>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div class="adm-card p-6 space-y-4">
          <div role={result.success ? 'status' : 'alert'} class={`p-4 border-2 ${
            result.success
              ? 'adm-alert adm-alert-ok'
              : 'adm-alert adm-alert-error'
          }`}>
            <p class="font-medium">
              {result.success ? `✅ ${labels.importCompleted}` : `❌ ${labels.importError}`}
            </p>
            {result.message && <p class="text-sm mt-1">{result.message}</p>}
          </div>

          {result.results && (
            <div class="space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <h4 class="text-sm font-medium mb-2">{labels.created}</h4>
                  <ul class="space-y-1 text-sm">
                    <li>{labels.artists}: {result.results.artists.created}</li>
                    <li>{labels.releases}: {result.results.releases.created}</li>
                    <li>{labels.tracks}: {result.results.tracks.created}</li>
                  </ul>
                </div>
                <div>
                  <h4 class="text-sm font-medium mb-2">{labels.skipped}</h4>
                  <ul class="space-y-1 text-sm">
                    <li>{labels.artists}: {result.results.artists.skipped}</li>
                    <li>{labels.releases}: {result.results.releases.skipped}</li>
                    <li>{labels.tracks}: {result.results.tracks.skipped}</li>
                  </ul>
                </div>
              </div>

              {result.results.errors.length > 0 && (
                <div>
                  <h4 class="text-sm font-medium mb-2 text-(--adm-danger)">
                    {labels.errors.replace('{count}', String(result.results.errors.length))}
                  </h4>
                  <div class="max-h-48 overflow-y-auto space-y-1">
                    {result.results.errors.map((err, i) => (
                      <p key={i} class="text-xs text-(--adm-danger)">
                        {err}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div class="flex gap-4">
            <a href="/releases" class="btn-brutalist flex-1 text-center">
              {labels.viewReleases}
            </a>
            <button
              onClick={handleReset}
              class="adm-btn"
            >
              {labels.importAnother}
            </button>
          </div>
        </div>
      )}

      {/* Documentation */}
      <div class="adm-card p-6 bg-(--bg-secondary)">
        <h2 class="adm-section-title mb-2">{labels.documentation}</h2>
        <div class="space-y-2 text-sm text-(--text-secondary)">
          <p>
            <strong>{labels.jsonFormatNote}</strong> {labels.seeDocs.split('{file}')[0]}<code class="text-xs">docs/importar-netlabels.md</code>{labels.seeDocs.split('{file}')[1]}
          </p>
          <p>
            <strong>{labels.generateFromArchive}</strong>
          </p>
          <pre class="text-xs bg-(--surface) p-2 border border-(--border-color) overflow-x-auto">
python scripts/scrape-netlabel.py mi-netlabel-collection
          </pre>
          <p class="text-xs">
            {labels.scriptNote}
          </p>
        </div>
      </div>
    </div>
  )
}
