import { useState, useCallback, useId } from 'react'
import { Upload, X, Image, Music } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FileUploadProps {
  type: 'cover' | 'track' | 'image'
  onUploadComplete: (url: string, key: string) => void
  currentUrl?: string
  accept?: string
  className?: string
  labels?: {
    uploading: string
    clickToUpload: string
    change: string
    remove: string
    audioFiles: string
    imageFiles: string
    errorTooLarge: string
    errorTypeAudio: string
    errorTypeImage: string
    errorFailed: string
    errorRetry?: string
    previewAlt?: string
  }
}

export function FileUpload({
  type,
  onUploadComplete,
  currentUrl,
  accept,
  className,
  labels = {
    uploading: 'Uploading…',
    clickToUpload: 'Click to upload',
    change: 'Change',
    remove: 'Remove',
    audioFiles: 'Audio files (MP3, WAV, FLAC)',
    imageFiles: 'Images (JPG, PNG, WebP)',
    errorTooLarge: 'File too large. Max:',
    errorTypeAudio: 'Please select an audio file',
    errorTypeImage: 'Please select an image file',
    errorFailed: 'Upload failed',
    errorRetry: 'Please try again.',
    previewAlt: 'Uploaded file preview'
  }
}: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const errorId = useId()

  const uploadFile = useCallback(async (file: File) => {
    setIsUploading(true)
    setProgress(0)
    setErrorMessage(null)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', type)

    const xhr = new XMLHttpRequest()

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        setProgress(Math.round((e.loaded / e.total) * 100))
      }
    }

    xhr.onload = () => {
      if (xhr.status === 200) {
        const result = JSON.parse(xhr.responseText)
        onUploadComplete(result.url, result.key)
      } else {
        let message = ''
        try {
          message = JSON.parse(xhr.responseText).message || ''
        } catch {}
        setErrorMessage(message ? `${labels.errorFailed}: ${message}` : labels.errorFailed)
      }
      setIsUploading(false)
    }

    xhr.onerror = () => {
      setErrorMessage(`${labels.errorFailed}. ${labels.errorRetry ?? ''}`.trim())
      setIsUploading(false)
    }

    xhr.open('POST', '/api/admin/upload')
    xhr.send(formData)
  }, [type, onUploadComplete, labels])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setErrorMessage(null)
      // Validate file type
      const isAudio = file.type.startsWith('audio/')
      const isImage = file.type.startsWith('image/')

      if (type === 'track' && !isAudio) {
        setErrorMessage(labels.errorTypeAudio)
        return
      }

      if ((type === 'cover' || type === 'image') && !isImage) {
        setErrorMessage(labels.errorTypeImage)
        return
      }

      // Validate file size (max 50MB for audio, 10MB for images)
      const maxSize = type === 'track' ? 50 * 1024 * 1024 : 10 * 1024 * 1024
      if (file.size > maxSize) {
        setErrorMessage(`${labels.errorTooLarge} ${maxSize / (1024 * 1024)} MB`)
        return
      }

      uploadFile(file)
    }
  }

  const handleRemove = () => {
    onUploadComplete('', '')
  }

  return (
    <div className={cn('border-2 border-dashed border-(--border-color) p-6 text-center bg-(--surface)', className)}>
      {currentUrl ? (
        <div className="space-y-3">
          {type === 'cover' || type === 'image' ? (
            <img
              src={currentUrl}
              alt={labels.previewAlt ?? ''}
              width="64"
              height="64"
              className="w-16 h-16 object-contain mx-auto border border-(--border-color) rounded"
            />
          ) : (
            <div className="flex items-center justify-center w-32 h-32 mx-auto bg-gray-100 border border-(--border-color)">
              <Music className="w-8 h-8" />
            </div>
          )}
          <p className="text-xs font-mono truncate">{currentUrl.split('/').pop()}</p>
          <div className="flex items-center justify-center gap-3">
            <label className="cursor-pointer focus-within:ring-2 focus-within:ring-(--accent) rounded">
              <input
                type="file"
                accept={accept || (type === 'cover' || type === 'image' ? 'image/*' : 'audio/*')}
                onChange={handleFileChange}
                className="sr-only"
                disabled={isUploading}
                aria-invalid={errorMessage ? true : undefined}
                aria-describedby={errorMessage ? errorId : undefined}
              />
              <span className="text-(--text-primary) text-sm flex items-center gap-1 hover:underline font-bold focus-visible:ring-2 focus-visible:ring-(--accent) rounded">
                <Upload size={14} /> {labels.change}
              </span>
            </label>
            <button
              type="button"
              onClick={handleRemove}
              className="text-(--adm-danger) text-sm flex items-center gap-1 hover:underline font-bold focus-visible:ring-2 focus-visible:ring-(--accent) rounded"
            >
              <X size={14} /> {labels.remove}
            </button>
          </div>
        </div>
      ) : (
        <label className="cursor-pointer block focus-within:ring-2 focus-within:ring-(--accent) focus-within:ring-offset-2 rounded">
          <input
            type="file"
            accept={accept || (type === 'cover' || type === 'image' ? 'image/*' : 'audio/*')}
            onChange={handleFileChange}
            className="sr-only"
            disabled={isUploading}
            aria-invalid={errorMessage ? true : undefined}
            aria-describedby={errorMessage ? errorId : undefined}
          />
          {isUploading ? (
            <div className="flex flex-col items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-(--border-color) mb-2"></div>
              <p className="font-bold">{labels.uploading} {progress}%</p>
              <div className="w-full bg-(--bg-secondary) h-2 mt-3 max-w-xs mx-auto">
                <div
                  className="bg-black h-2 transition-[width]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center">
              {type === 'cover' || type === 'image' ? (
                <Image className="mb-3" size={32} />
              ) : (
                <Music className="mb-3" size={32} />
              )}
              <p className="font-bold">{labels.clickToUpload}</p>
              <p className="text-xs text-(--text-secondary) mt-1">
                {type === 'track' ? labels.audioFiles : labels.imageFiles}
              </p>
            </div>
          )}
        </label>
      )}
      <p
        id={errorId}
        role="alert"
        className={cn('text-sm font-bold text-(--adm-danger)', errorMessage && 'mt-3')}
      >
        {errorMessage}
      </p>
    </div>
  )
}
