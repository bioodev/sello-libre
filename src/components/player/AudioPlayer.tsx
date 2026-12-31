import { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, SkipForward, SkipBack, X, ListMusic, GripVertical, Volume2, VolumeX, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Track {
  id: string
  title: string
  artist: string
  url?: string  // Optional, will be generated from id if not provided
  duration?: number
  releaseId?: string
}

interface PlaylistState {
  tracks: Track[]
  currentIndex: number
}

interface PositionState {
  x: number
  y: number
}

const STORAGE_KEY = 'netlabel_playlist'
const POSITION_KEY = 'netlabel_player_position'
const VOLUME_KEY = 'netlabel_player_volume'
const HIDDEN_KEY = 'netlabel_player_hidden'

const DEFAULT_POSITION: PositionState = { x: 16, y: 400 }
const EDGE_MARGIN = 8

/**
 * Ajusta la posición al área visible real: documentElement.clientWidth/Height excluyen la barra
 * de scroll (equivalen al 100 % del viewport) y el tamaño sale del propio player, que cambia al
 * abrir la lista. Así puede tocar cualquier borde sin quedar debajo del scroll ni flotando.
 */
function clampPosition(pos: PositionState, el: HTMLElement | null): PositionState {
  const vw = document.documentElement.clientWidth
  const vh = document.documentElement.clientHeight
  const w = el?.offsetWidth ?? 320
  const h = el?.offsetHeight ?? 170
  const maxX = Math.max(EDGE_MARGIN, vw - w - EDGE_MARGIN)
  const maxY = Math.max(EDGE_MARGIN, vh - h - EDGE_MARGIN)
  return {
    x: Math.round(Math.min(maxX, Math.max(EDGE_MARGIN, pos.x))),
    y: Math.round(Math.min(maxY, Math.max(EDGE_MARGIN, pos.y))),
  }
}

export default function AudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const playerRef = useRef<HTMLDivElement>(null)
  const [playlist, setPlaylist] = useState<PlaylistState>({
    tracks: [],
    currentIndex: -1
  })
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false)
  const [isHidden, setIsHidden] = useState(false)
  const [position, setPosition] = useState<PositionState>(DEFAULT_POSITION)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [volume, setVolume] = useState(0.8)
  const [isMuted, setIsMuted] = useState(false)
  const [pendingPlay, setPendingPlay] = useState(false)

  // Load playlist, position, volume and hidden state from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        setPlaylist({
          tracks: parsed.tracks || [],
          currentIndex: parsed.currentIndex ?? -1
        })
      } catch {
        // Invalid data, ignore
      }
    }

    const storedPosition = localStorage.getItem(POSITION_KEY)
    if (storedPosition) {
      try {
        const pos = JSON.parse(storedPosition)
        if (typeof pos?.x === 'number' && typeof pos?.y === 'number') setPosition(pos)
        else setPosition({ x: EDGE_MARGIN, y: Number.MAX_SAFE_INTEGER })
      } catch {
        // Posición por defecto: esquina inferior izquierda (se ajusta al montar)
        setPosition({ x: EDGE_MARGIN, y: Number.MAX_SAFE_INTEGER })
      }
    } else {
      setPosition({ x: EDGE_MARGIN, y: Number.MAX_SAFE_INTEGER })
    }

    const storedVolume = localStorage.getItem(VOLUME_KEY)
    if (storedVolume) {
      const vol = parseFloat(storedVolume)
      if (!isNaN(vol)) {
        setVolume(vol)
      }
    }

    const storedHidden = localStorage.getItem(HIDDEN_KEY)
    if (storedHidden === 'true') {
      setIsHidden(true)
    }
  }, [])

  // Save playlist to localStorage when it changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(playlist))
  }, [playlist])

  // Save position to localStorage when it changes
  useEffect(() => {
    localStorage.setItem(POSITION_KEY, JSON.stringify(position))
  }, [position])

  // Save volume to localStorage when it changes
  useEffect(() => {
    localStorage.setItem(VOLUME_KEY, volume.toString())
  }, [volume])

  // Save hidden state to localStorage
  useEffect(() => {
    localStorage.setItem(HIDDEN_KEY, isHidden.toString())
  }, [isHidden])

  // Apply volume to audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume
    }
  }, [volume, isMuted])

  const currentTrack = playlist.tracks[playlist.currentIndex]

  // Generate streaming URL from track ID (supports R2 primary with archive.org fallback)
  const getStreamUrl = useCallback((trackId: string) => {
    return `/api/stream/${trackId}`
  }, [])

  const play = useCallback(() => {
    audioRef.current?.play()
  }, [])

  const pause = useCallback(() => {
    audioRef.current?.pause()
  }, [])

  const next = useCallback(() => {
    setPlaylist(p => {
      if (p.currentIndex < p.tracks.length - 1) {
        return { ...p, currentIndex: p.currentIndex + 1 }
      }
      return p // Loop disabled
    })
    setPendingPlay(true)
  }, [])

  const prev = useCallback(() => {
    setPlaylist(p => {
      if (p.currentIndex > 0) {
        return { ...p, currentIndex: p.currentIndex - 1 }
      }
      return p
    })
    setPendingPlay(true)
  }, [])

  const seek = useCallback((time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time
      setCurrentTime(time)
    }
  }, [])

  const removeFromPlaylist = useCallback((index: number) => {
    setPlaylist(p => {
      const newTracks = p.tracks.filter((_, i) => i !== index)
      const newIndex = index === p.currentIndex
        ? -1
        : index < p.currentIndex
          ? p.currentIndex - 1
          : p.currentIndex
      return { ...p, tracks: newTracks, currentIndex: newIndex }
    })
  }, [])

  const clear = useCallback(() => {
    pause()
    setPlaylist({ tracks: [], currentIndex: -1 })
  }, [pause])

  const togglePlayPause = useCallback(() => {
    if (isPlaying) {
      pause()
    } else {
      play()
    }
  }, [isPlaying, play, pause])

  const toggleMute = useCallback(() => {
    setIsMuted(m => !m)
  }, [])

  const handleVolumeChange = useCallback((newVolume: number) => {
    setVolume(newVolume)
    if (newVolume > 0 && isMuted) {
      setIsMuted(false)
    }
  }, [isMuted])

  const hidePlayer = useCallback(() => {
    setIsHidden(true)
    pause()
  }, [pause])

  const showPlayer = useCallback(() => {
    setIsHidden(false)
  }, [])

  // Global function to add tracks
  useEffect(() => {
    const addToPlaylist = (track: Track, autoPlay: boolean = true) => {
      // Show player when adding track
      setIsHidden(false)

      setPlaylist(p => {
        const existingIndex = p.tracks.findIndex(t => t.id === track.id)
        if (existingIndex >= 0) {
          // Track already exists, just select it
          if (autoPlay) setPendingPlay(true)
          return { ...p, currentIndex: existingIndex }
        }
        // Add new track
        if (autoPlay) setPendingPlay(true)
        return {
          tracks: [...p.tracks, track],
          currentIndex: p.tracks.length
        }
      })
    }

    ;(window as any).netlabel = { ...(window as any).netlabel, addToPlaylist, showPlayer }
  }, [])

  // Play when pendingPlay is set and track is ready
  useEffect(() => {
    if (pendingPlay && currentTrack && !isLoading) {
      play()
      setPendingPlay(false)
    }
  }, [pendingPlay, currentTrack, isLoading, play])

  // Handle audio events
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime)
    const handleLoadedMetadata = () => {
      setDuration(audio.duration)
      setIsLoading(false)
    }
    const handleEnded = () => next()
    const handlePlay = () => setIsPlaying(true)
    const handlePause = () => setIsPlaying(false)
    const handleWaiting = () => setIsLoading(true)
    const handleCanPlay = () => setIsLoading(false)
    const handleLoadStart = () => setIsLoading(true)
    const handleError = () => setIsLoading(false)

    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('play', handlePlay)
    audio.addEventListener('pause', handlePause)
    audio.addEventListener('waiting', handleWaiting)
    audio.addEventListener('canplay', handleCanPlay)
    audio.addEventListener('loadstart', handleLoadStart)
    audio.addEventListener('error', handleError)

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('play', handlePlay)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('waiting', handleWaiting)
      audio.removeEventListener('canplay', handleCanPlay)
      audio.removeEventListener('loadstart', handleLoadStart)
      audio.removeEventListener('error', handleError)
    }
  }, [next])

  // Arrastre con pointer events (mouse, táctil y lápiz). Se mide el player real en cada
  // movimiento y se usa el área visible sin la barra de scroll.
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return
    const target = e.target as HTMLElement
    if (!target.closest('.drag-handle') || target.closest('button')) return
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setIsDragging(true)
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y })
  }, [position])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return
    setPosition(clampPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }, playerRef.current))
  }, [isDragging, dragStart])

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return
    setIsDragging(false)
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId) } catch {}
  }, [isDragging])

  // Reajusta al cambiar el tamaño de la ventana o del player (abrir/cerrar la lista)
  useEffect(() => {
    const el = playerRef.current
    if (!el) return
    const fit = () => setPosition((p) => {
      const next = clampPosition(p, el)
      return next.x === p.x && next.y === p.y ? p : next
    })
    fit()
    window.addEventListener('resize', fit)
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => {
      window.removeEventListener('resize', fit)
      ro.disconnect()
    }
  }, [isHidden, playlist.tracks.length, isPlaylistOpen])

  // Don't render if no tracks
  if (playlist.tracks.length === 0) {
    return <audio ref={audioRef} preload="none" />
  }

  // Show mini restore button when hidden
  if (isHidden) {
    return (
      <>
        <audio ref={audioRef} preload="metadata" src={currentTrack ? getStreamUrl(currentTrack.id) : undefined} />
        <button
          onClick={showPlayer}
          className="fixed bottom-4 left-4 z-50 bg-black text-white p-3 shadow-lg hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-white transition-colors"
          title="Show player"
          aria-label="Show audio player"
        >
          <Play size={20} />
        </button>
      </>
    )
  }

  return (
    <>
      <audio
        ref={audioRef}
        preload="metadata"
        src={currentTrack ? getStreamUrl(currentTrack.id) : undefined}
      />

      <div
        ref={playerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          position: 'fixed',
          left: `${position.x}px`,
          top: `${position.y}px`,
          // Ancho fijo de 20rem salvo en pantallas angostas (100 % menos los márgenes)
          width: `min(20rem, calc(100% - ${EDGE_MARGIN * 2}px))`,
          zIndex: isDragging ? 100 : 50,
        }}
        className={cn(
          // Borde blanco externo para separar el player del fondo (claro u oscuro)
          'bg-black text-white border-2 border-white outline outline-1 outline-black/40 shadow-2xl transition-shadow',
          isDragging && 'cursor-grabbing shadow-[0_20px_50px_rgba(0,0,0,0.45)]'
        )}
      >
        {/* Drag Handle - Header */}
        <div className="drag-handle touch-none flex justify-between items-center px-3 py-2 border-b border-gray-800 text-xs uppercase cursor-grab active:cursor-grabbing hover:bg-gray-900 transition-colors select-none">
          <div className="flex items-center gap-2">
            <GripVertical size={14} className="text-gray-500" />
            <span className="text-gray-400">Player</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setIsPlaylistOpen(!isPlaylistOpen)
              }}
              className="hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-white p-1"
              title="Toggle playlist"
              aria-label="Toggle playlist"
            >
              <ListMusic size={16} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                hidePlayer()
              }}
              className="hover:text-red-400 focus-visible:ring-2 focus-visible:ring-white p-1"
              title="Close player"
              aria-label="Close audio player"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Current Track */}
        {currentTrack && (
          <>
            <div className="px-4 py-3">
              <p className="font-bold truncate">{currentTrack.title}</p>
              <p className="text-sm text-gray-400 truncate">{currentTrack.artist}</p>
            </div>

            {/* Timeline */}
            <div className="px-4 pb-2">
              <div className="relative">
                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  value={currentTime}
                  onChange={(e) => seek(Number(e.target.value))}
                  className="w-full h-1 bg-gray-700 appearance-none cursor-pointer accent-white touch-action-manipulation [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-white"
                  aria-label="Seek track position"
                />
                {/* Loading indicator on timeline */}
                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-full h-1 bg-gray-700 overflow-hidden">
                      <div className="h-full bg-gray-500 animate-pulse" style={{ width: '100%' }} />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1 font-mono">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex justify-center items-center gap-4 py-3 border-t border-gray-800">
              <button onClick={prev} className="hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-white p-1" aria-label="Previous track">
                <SkipBack size={20} />
              </button>
              <button
                onClick={togglePlayPause}
                disabled={isLoading}
                className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:opacity-50"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isLoading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : isPlaying ? (
                  <Pause size={20} />
                ) : (
                  <Play size={20} className="ml-1" />
                )}
              </button>
              <button onClick={next} className="hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-white p-1" aria-label="Next track">
                <SkipForward size={20} />
              </button>
            </div>

            {/* Volume Control */}
            <div className="flex items-center gap-2 px-4 pb-3">
              <button onClick={toggleMute} className="hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-white p-1" aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}>
                {isMuted || volume === 0 ? (
                  <VolumeX size={16} />
                ) : (
                  <Volume2 size={16} />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="flex-1 h-1 bg-gray-700 appearance-none cursor-pointer accent-white touch-action-manipulation [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2 [&::-webkit-slider-thumb]:h-2 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full"
                aria-label="Volume control"
              />
              <span className="text-xs text-gray-400 w-8 text-right font-mono">
                {Math.round((isMuted ? 0 : volume) * 100)}
              </span>
            </div>
          </>
        )}

        {/* Playlist Drawer */}
        {isPlaylistOpen && (
          <div className="border-t border-gray-800 max-h-48 overflow-y-auto">
            {playlist.tracks.map((track, index) => (
              <div
                key={track.id}
                className={cn(
                  'flex justify-between items-center px-4 py-2 hover:bg-gray-900',
                  index === playlist.currentIndex && 'bg-gray-900'
                )}
              >
                <button
                  onClick={() => {
                    setPlaylist(p => ({ ...p, currentIndex: index }))
                    setPendingPlay(true)
                  }}
                  className="flex-1 text-left"
                >
                  <p className="text-sm font-medium truncate">{track.title}</p>
                  <p className="text-xs text-gray-400 truncate">{track.artist}</p>
                </button>
                <button
                  onClick={() => removeFromPlaylist(index)}
                  className="text-red-500 hover:text-red-400 focus-visible:ring-2 focus-visible:ring-white ml-2 p-1"
                  aria-label={`Remove ${track.title} from playlist`}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
            {playlist.tracks.length > 0 && (
              <button
                onClick={clear}
                className="w-full py-2 text-xs text-gray-400 hover:text-white border-t border-gray-800 uppercase font-bold"
              >
                Clear Playlist
              </button>
            )}
          </div>
        )}
      </div>
    </>
  )
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
