import { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, SkipForward, SkipBack, X, ListMusic, GripVertical, Volume2, VolumeX, Loader2, ArrowDownToLine } from 'lucide-react'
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

export interface PlayerLabels {
  region: string
  nowPlaying: string
  toggleList: string
  closePlayer: string
  showPlayer: string
  seek: string
  volume: string
  mute: string
  unmute: string
  play: string
  pause: string
  next: string
  previous: string
  remove: string
  clearList: string
  moveHandle: string
  dock: string
}

const DEFAULT_LABELS: PlayerLabels = {
  region: 'Audio player',
  nowPlaying: 'Now playing',
  toggleList: 'Show or hide the playlist',
  closePlayer: 'Close the player',
  showPlayer: 'Show the player',
  seek: 'Track position',
  volume: 'Volume',
  mute: 'Mute',
  unmute: 'Unmute',
  play: 'Play',
  pause: 'Pause',
  next: 'Next track',
  previous: 'Previous track',
  remove: 'Remove from playlist',
  clearList: 'Clear playlist',
  moveHandle: 'Move the player (arrow keys)',
  dock: 'Dock at bottom',
}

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
  // Áreas seguras (notch, indicador de inicio de iOS): el player nunca queda debajo
  const inset = safeInsets()
  const minX = Math.max(EDGE_MARGIN, inset.left)
  const minY = Math.max(EDGE_MARGIN, inset.top)
  const maxX = Math.max(minX, vw - w - Math.max(EDGE_MARGIN, inset.right))
  const maxY = Math.max(minY, vh - h - Math.max(EDGE_MARGIN, inset.bottom))
  return {
    x: Math.round(Math.min(maxX, Math.max(minX, pos.x))),
    y: Math.round(Math.min(maxY, Math.max(minY, pos.y))),
  }
}

let insetProbe: HTMLElement | null = null

/** Lee env(safe-area-inset-*) en px mediante un elemento sonda (env() no se puede leer desde JS). */
function safeInsets() {
  if (!insetProbe) {
    insetProbe = document.createElement('div')
    insetProbe.setAttribute('aria-hidden', 'true')
    insetProbe.style.cssText =
      'position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;width:0;height:0;' +
      'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
    document.body.appendChild(insetProbe)
  }
  const cs = getComputedStyle(insetProbe)
  return {
    top: parseFloat(cs.paddingTop) || 0,
    right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0,
    left: parseFloat(cs.paddingLeft) || 0,
  }
}

const KEY_STEP = 16

interface AudioPlayerProps {
  locale?: string
  labels?: Partial<PlayerLabels>
}

export default function AudioPlayer({ labels: labelsProp }: AudioPlayerProps) {
  const labels: PlayerLabels = { ...DEFAULT_LABELS, ...labelsProp }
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
  const [announcement, setAnnouncement] = useState('')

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

  // Anuncia en una región aria-live el cambio de pista cuando empieza a sonar
  const currentId = currentTrack?.id
  const currentTitle = currentTrack?.title
  const currentArtist = currentTrack?.artist
  useEffect(() => {
    if (isPlaying && currentId) {
      setAnnouncement(`${labels.nowPlaying}: ${currentTitle} — ${currentArtist}`)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, currentId])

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
    const btn = target.closest('button')
    if (!target.closest('.drag-handle') || (btn && !btn.classList.contains('drag-grip'))) return
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setIsDragging(true)
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y })
  }, [position])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return
    setPosition(clampPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }, playerRef.current))
  }, [isDragging, dragStart])

  // Alternativa de teclado al arrastre: flechas en el asa (Mayús = paso grande) y Inicio/Fin para acoplar
  const handleGripKey = useCallback((e: React.KeyboardEvent) => {
    const step = e.shiftKey ? KEY_STEP * 4 : KEY_STEP
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const d = delta[e.key]
    if (!d) return
    e.preventDefault()
    setPosition((p) => clampPosition({ x: p.x + d[0], y: p.y + d[1] }, playerRef.current))
  }, [])

  const dockPlayer = useCallback(() => {
    setPosition((p) => clampPosition({ x: p.x, y: Number.MAX_SAFE_INTEGER }, playerRef.current))
  }, [])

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

  // Región aria-live siempre presente (también con el player oculto)
  const liveRegion = (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {announcement}
    </div>
  )

  // Don't render if no tracks
  if (playlist.tracks.length === 0) {
    return (
      <>
        <audio ref={audioRef} preload="none" />
        {liveRegion}
      </>
    )
  }

  // Show mini restore button when hidden
  if (isHidden) {
    return (
      <>
        <audio ref={audioRef} preload="metadata" src={currentTrack ? getStreamUrl(currentTrack.id) : undefined} />
        {liveRegion}
        <button
          onClick={showPlayer}
          style={{
            bottom: 'max(1rem, env(safe-area-inset-bottom))',
            left: 'max(1rem, env(safe-area-inset-left))',
          }}
          className="fixed z-50 bg-black text-white border-2 border-white p-3 shadow-lg hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-white transition-colors"
          title={labels.showPlayer}
          aria-label={labels.showPlayer}
        >
          <Play size={20} aria-hidden="true" />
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

      {liveRegion}

      <div
        ref={playerRef}
        role="region"
        aria-label={labels.region}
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
        <div className="drag-handle touch-none flex justify-between items-center px-3 py-1 sm:py-2 border-b border-gray-800 text-xs uppercase cursor-grab active:cursor-grabbing hover:bg-gray-900 transition-colors select-none">
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="drag-grip touch-none p-2 text-gray-400 hover:text-white focus-visible:ring-2 focus-visible:ring-white cursor-grab"
              aria-label={labels.moveHandle}
              title={labels.moveHandle}
              onKeyDown={handleGripKey}
            >
              <GripVertical size={14} aria-hidden="true" />
            </button>
            <span className="text-gray-400">{labels.region}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                dockPlayer()
              }}
              className="hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-white p-2"
              title={labels.dock}
              aria-label={labels.dock}
            >
              <ArrowDownToLine size={16} aria-hidden="true" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setIsPlaylistOpen(!isPlaylistOpen)
              }}
              className="hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-white p-2"
              title={labels.toggleList}
              aria-label={labels.toggleList}
              aria-expanded={isPlaylistOpen}
            >
              <ListMusic size={16} aria-hidden="true" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                hidePlayer()
              }}
              className="hover:text-red-400 focus-visible:ring-2 focus-visible:ring-white p-2"
              title={labels.closePlayer}
              aria-label={labels.closePlayer}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Current Track */}
        {currentTrack && (
          <>
            <div className="px-4 py-2 sm:py-3">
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
                  className="player-range"
                  style={{ '--fill': `${duration ? (currentTime / duration) * 100 : 0}%` } as React.CSSProperties}
                  aria-label={labels.seek}
                  aria-valuetext={`${formatTime(currentTime)} / ${formatTime(duration)}`}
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
              <div className="flex justify-between text-xs text-gray-400 mt-1 font-mono tabular-nums">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex justify-center items-center gap-4 py-2 sm:py-3 border-t border-gray-800">
              <button onClick={prev} className="hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-white p-2" aria-label={labels.previous}>
                <SkipBack size={20} aria-hidden="true" />
              </button>
              <button
                onClick={togglePlayPause}
                disabled={isLoading}
                className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center hover:bg-gray-200 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:opacity-50"
                aria-label={isPlaying ? labels.pause : labels.play}
              >
                {isLoading ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : isPlaying ? (
                  <Pause size={20} />
                ) : (
                  <Play size={20} className="ml-1" />
                )}
              </button>
              <button onClick={next} className="hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-white p-2" aria-label={labels.next}>
                <SkipForward size={20} aria-hidden="true" />
              </button>
            </div>

            {/* Volume Control (en móvil se omite: el volumen es del dispositivo, y el player ocupa menos) */}
            <div className="hidden sm:flex items-center gap-2 px-4 pb-3">
              <button onClick={toggleMute} className="hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-white p-2" aria-label={isMuted || volume === 0 ? labels.unmute : labels.mute}>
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
                className="player-range flex-1"
                style={{ '--fill': `${(isMuted ? 0 : volume) * 100}%` } as React.CSSProperties}
                aria-label={labels.volume}
              />
              <span className="text-xs text-gray-400 w-8 text-right font-mono tabular-nums">
                {Math.round((isMuted ? 0 : volume) * 100)}
              </span>
            </div>
          </>
        )}

        {/* Playlist Drawer */}
        {isPlaylistOpen && (
          <div className="border-t border-gray-800 max-h-48 overflow-y-auto overscroll-contain">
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
                  className="flex-1 text-left min-w-0 focus-visible:ring-2 focus-visible:ring-white"
                  aria-current={index === playlist.currentIndex ? 'true' : undefined}
                >
                  <p className="text-sm font-medium truncate">{track.title}</p>
                  <p className="text-xs text-gray-400 truncate">{track.artist}</p>
                </button>
                <button
                  onClick={() => removeFromPlaylist(index)}
                  className="text-red-400 hover:text-red-300 focus-visible:ring-2 focus-visible:ring-white ml-2 p-2"
                  aria-label={`${labels.remove}: ${track.title}`}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
            {playlist.tracks.length > 0 && (
              <button
                onClick={clear}
                className="w-full py-3 text-xs text-gray-400 hover:text-white focus-visible:ring-2 focus-visible:ring-white border-t border-gray-800 uppercase font-bold"
              >
                {labels.clearList}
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
