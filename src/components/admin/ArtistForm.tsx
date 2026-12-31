import { useState } from 'react'
import { useForm, FormProvider } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FormInput } from './FormInput'
import { FileUpload } from './FileUpload'
import { MDXEditorField } from './MDXEditorField'

const buildArtistSchema = (requiredMessage: string) =>
  z.object({
    name: z.string().trim().min(1, requiredMessage),
    bioMarkdown: z.string().optional(),
    imageUrl: z.string().optional(),
    youtubeChannelId: z.string().optional(),
  })

type ArtistFormData = {
  name: string
  bioMarkdown?: string
  imageUrl?: string
  youtubeChannelId?: string
  id?: number
}

interface ArtistFormProps {
  initialData?: Partial<ArtistFormData>
  isEdit?: boolean
  labels: {
    name: string
    image: string
    bioMarkdown: string
    bioPlaceholder: string
    create: string
    update: string
    creating: string
    saving: string
    required: string
    upload?: any
    markdown?: any
  }
}

export function ArtistForm({ initialData, isEdit = false, labels }: ArtistFormProps) {
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [youtubeValid, setYoutubeValid] = useState<boolean | null>(null)
  const [validatingYoutube, setValidatingYoutube] = useState(false)

  const methods = useForm<ArtistFormData>({
    resolver: zodResolver(buildArtistSchema(labels.required)),
    shouldFocusError: true,
    defaultValues: initialData,
  })

  // Destructure what we need directly from methods
  const { handleSubmit, setValue } = methods

  const [imageUrl, setImageUrl] = useState(initialData?.imageUrl || '')

  const onSubmit = async (data: ArtistFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      const method = isEdit ? 'PUT' : 'POST'
      const url = isEdit ? `/api/admin/artists/${initialData?.id}` : '/api/admin/artists'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, imageUrl }),
      })

      if (!response.ok) {
        const json = await response.json()
        throw new Error(json.message || 'Error saving artist')
      }

      const result = await response.json()
      window.location.href = `/artists/${result.slug}`
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }

  const validateYoutubeUrl = async (url: string) => {
    if (!url || url.trim() === '') {
      setYoutubeValid(null)
      setValue('youtubeChannelId', '')
      return
    }

    setValidatingYoutube(true)
    setYoutubeValid(null)

    try {
      const response = await fetch('/api/admin/youtube/extract-channel-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      })

      if (response.ok) {
        const { channelId } = await response.json()
        setValue('youtubeChannelId', channelId)
        setYoutubeValid(true)
      } else {
        setYoutubeValid(false)
        setValue('youtubeChannelId', '')
      }
    } catch {
      setYoutubeValid(false)
      setValue('youtubeChannelId', '')
    } finally {
      setValidatingYoutube(false)
    }
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <FormInput
          name="name"
          label={labels.name}
          required
        />

        <div>
          <label className="block text-sm font-bold mb-1 uppercase">{labels.image}</label>
          <FileUpload
            type="image"
            onUploadComplete={(url, _key) => setImageUrl(url)}
            currentUrl={imageUrl}
            labels={labels.upload}
          />
        </div>

        <div className="space-y-2">
          <FormInput
            name="youtubeUrl"
            label={labels.artistChannel || 'Artist YouTube Channel'}
            type="url"
            placeholder="https://youtube.com/@artistname"
            onBlur={(e) => validateYoutubeUrl(e.target.value)}
          />
          {validatingYoutube && (
            <p role="status" className="text-sm text-gray-600">{labels.validating || 'Validating...'}</p>
          )}
          {youtubeValid === true && (
            <p role="status" className="text-sm text-green-700">✓ {labels.validChannel || 'Valid channel'}</p>
          )}
          {youtubeValid === false && (
            <p role="alert" className="text-sm text-red-700">✗ {labels.invalidChannel || 'Invalid channel or URL'}</p>
          )}
        </div>

        <MDXEditorField
          name="bioMarkdown"
          label={labels.bioMarkdown}
          placeholder={labels.bioPlaceholder}
          labels={{
            write: labels.markdown?.write || 'Write in Markdown...',
            preview: labels.markdown?.preview || 'Preview',
            loading: labels.markdown?.loading || 'Loading editor...',
            empty: labels.markdown?.empty || 'Start typing...',
            error: labels.markdown?.error || 'Preview error',
            reference: labels.markdown?.reference || 'Markdown Quick Reference'
          }}
        />

        {error && (
          <div role="alert" className="bg-red-50 border border-red-600 text-red-700 p-3 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-black text-white font-bold py-3 px-6 uppercase disabled:opacity-50"
        >
          {isLoading ? (isEdit ? labels.saving : labels.creating) : (isEdit ? labels.update : labels.create)}
        </button>
      </form>
    </FormProvider>
  )
}
