import { useState, useEffect } from 'react'
import { useStore } from '@nanostores/react'
import { isDark } from '@/stores/theme'

interface YouTubeVideo {
  id: string
  title: string
  url: string
  thumbnail: string
  publishedAt: string
}

interface Props {
  channelId: string
  title?: string
  limit?: number
}

export default function YouTubeVideos({ channelId, title, limit = 5 }: Props) {
  const darkMode = useStore(isDark)
  const [videos, setVideos] = useState<YouTubeVideo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let mounted = true

    async function fetchVideos() {
      setLoading(true)
      setError(false)

      try {
        const response = await fetch(`/api/youtube/videos?channelId=${channelId}&limit=${limit}`)
        const data = await response.json()

        if (mounted) {
          if (data.videos && data.videos.length > 0) {
            setVideos(data.videos)
          } else {
            setError(true)
          }
          setLoading(false)
        }
      } catch {
        if (mounted) {
          setError(true)
          setLoading(false)
        }
      }
    }

    fetchVideos()

    return () => {
      mounted = false
    }
  }, [channelId, limit])

  // Don't render anything if there's an error or no videos
  if (error || (!loading && videos.length === 0)) {
    return null
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <section className={`youtube-section ${darkMode ? 'dark' : ''}`}>
      {title && (
        <div className="section-header">
          <h2 className="section-title">{title}</h2>
          <div className="separator" />
        </div>
      )}

      {loading ? (
        <div className="youtube-grid">
          {Array.from({ length: limit }).map((_, i) => (
            <div key={i} className="youtube-card youtube-skeleton">
              <div className="youtube-thumbnail youtube-skeleton-thumb" />
              <div className="youtube-content">
                <div className="youtube-title youtube-skeleton-text" />
                <div className="youtube-date youtube-skeleton-text short" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="youtube-grid">
          {videos.map((video) => (
            <a
              key={video.id}
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="youtube-card"
            >
              <div className="youtube-thumbnail">
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  width={480}
                  height={270}
                  loading="lazy"
                />
                <div className="youtube-play-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>
              <div className="youtube-content">
                <h3 className="youtube-title">{video.title}</h3>
                <time className="youtube-date">{formatDate(video.publishedAt)}</time>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  )
}
