import { useState, useCallback } from 'react'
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
  }
}

export function FileUpload({
  type,
  onUploadComplete,
  currentUrl,
  accept,
  className,
  labels = {
    uploading: 'Uploading...',
    clickToUpload: 'Click to upload',
    change: 'Change',
    remove: 'Remove',
    audioFiles: 'Audio files (MP3, WAV, FLAC)',
    imageFiles: 'Images (JPG, PNG, WebP)',
    errorTooLarge: 'File too large. Max:',
    errorTypeAudio: 'Please select an audio file',
    errorTypeImage: 'Please select an image file',
    errorFailed: 'Upload failed'
  }
}: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const uploadFile = useCallback(async (file: File) => {
    setIsUploading(true)
    setProgress(0)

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
        const error = JSON.parse(xhr.responseText)
        alert(`${labels.errorFailed}: ${error.message || 'Unknown error'}`)
      }
      setIsUploading(false)
    }

    xhr.onerror = () => {
      alert(`${labels.errorFailed}. Please try again.`)
      setIsUploading(false)
    }

    xhr.open('POST', '/api/admin/upload')
    xhr.send(formData)
  }, [type, onUploadComplete, labels])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      const isAudio = file.type.startsWith('audio/')
      const isImage = file.type.startsWith('image/')

      if (type === 'track' && !isAudio) {
        alert(labels.errorTypeAudio)
        return
      }

      if ((type === 'cover' || type === 'image') && !isImage) {
        alert(labels.errorTypeImage)
        return
      }

      // Validate file size (max 50MB for audio, 10MB for images)
      const maxSize = type === 'track' ? 50 * 1024 * 1024 : 10 * 1024 * 1024
      if (file.size > maxSize) {
        alert(`${labels.errorTooLarge} ${maxSize / (1024 * 1024)}MB`)
        return
      }

      uploadFile(file)
    }
  }

  const handleRemove = () => {
    onUploadComplete('', '')
  }

  return (
    <div className={cn('border-2 border-dashed border-black p-6 text-center bg-white', className)}>
      {currentUrl ? (
        <div className="space-y-3">
          {type === 'cover' || type === 'image' ? (
            <img
              src={currentUrl}
              alt="Uploaded file preview"
              width="64"
              height="64"
              className="w-16 h-16 object-contain mx-auto border border-black rounded"
            />
          ) : (
            <div className="flex items-center justify-center w-32 h-32 mx-auto bg-gray-100 border border-black">
              <Music className="w-8 h-8" />
            </div>
          )}
          <p className="text-xs font-mono truncate">{currentUrl.split('/').pop()}</p>
          <div className="flex items-center justify-center gap-3">
            <label className="cursor-pointer">
              <input
                type="file"
                accept={accept || (type === 'cover' || type === 'image' ? 'image/*' : 'audio/*')}
                onChange={handleFileChange}
                className="hidden"
                disabled={isUploading}
              />
              <span className="text-black text-sm flex items-center gap-1 hover:underline font-bold focus-visible:ring-2 focus-visible:ring-black rounded">
                <Upload size={14} /> {labels.change}
              </span>
            </label>
            <button
              type="button"
              onClick={handleRemove}
              className="text-red-600 text-sm flex items-center gap-1 hover:underline font-bold focus-visible:ring-2 focus-visible:ring-black rounded"
            >
              <X size={14} /> {labels.remove}
            </button>
          </div>
        </div>
      ) : (
        <label className="cursor-pointer block focus-within:ring-2 focus-within:ring-black focus-within:ring-offset-2 rounded">
          <input
            type="file"
            accept={accept || (type === 'cover' || type === 'image' ? 'image/*' : 'audio/*')}
            onChange={handleFileChange}
            className="hidden"
            disabled={isUploading}
          />
          {isUploading ? (
            <div className="flex flex-col items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mb-2"></div>
              <p className="font-bold">{labels.uploading} {progress}%</p>
              <div className="w-full bg-gray-200 h-2 mt-3 max-w-xs mx-auto">
                <div
                  className="bg-black h-2 transition-all"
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
              <p className="text-xs text-gray-500 mt-1">
                {type === 'track' ? labels.audioFiles : labels.imageFiles}
              </p>
            </div>
          )}
        </label>
      )}
    </div>
  )
}
