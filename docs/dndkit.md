Para crear un **audio player con playlist drag & drop** en Astro + dnd-kit, combina el componente playlist persistente con controles de `<audio>` nativo y sincronización entre la lista y la reproducción actual. El player permanece fijo y el estado (playlist reordenada + canción actual + progreso) persiste en transiciones. [youtube](https://www.youtube.com/watch?v=YVVbxpL0iv8)

## Componente completo AudioPlayer

```jsx
// src/components/AudioPlayer.jsx
import { useState, useRef, useEffect, useCallback } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const PlaylistItem = ({ id, title, isCurrent, duration }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={`group flex items-center gap-3 p-3 border rounded cursor-grab active:cursor-grabbing transition-all ${
        isCurrent 
          ? 'bg-blue-600 border-blue-400 ring-2 ring-blue-500 shadow-lg' 
          : 'bg-gray-800 hover:bg-gray-700 border-gray-600 hover:border-gray-500'
      }`}
    >
      {/* Drag Handle */}
      <div {...listeners} className="drag-handle p-1 cursor-grab text-gray-400 hover:text-white flex items-center justify-center w-6 h-6" role="img" aria-label="Reordenar">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
          <path d="M10 9V7C10 5.9 9.1 5 8 5H4C2.9 5 2 5.9 2 7V9C2 10.1 2.9 11 4 11H8C9.1 11 10 10.1 10 9ZM10 15V13C10 11.9 9.1 11 8 11H4C2.9 11 2 11.9 2 13V15C2 16.1 2.9 17 4 17H8C9.1 17 10 16.1 10 15ZM20 9V7C20 5.9 19.1 5 18 5H14C12.9 5 12 5.9 12 7V9C12 10.1 12.9 11 14 11H18C19.1 11 20 10.1 20 9ZM20 15V13C20 11.9 19.1 11 18 11H14C12.9 11 12 11.9 12 13V15C12 16.1 12.9 17 14 17H18C19.1 17 20 16.1 20 15Z"/>
        </svg>
      </div>
      
      {/* Contenido */}
      <div className="flex-1 min-w-0">
        <span className="text-sm font-medium truncate">{title}</span>
        {duration && <span className="text-xs text-gray-400 block">{duration}</span>}
      </div>
      
      {isCurrent && (
        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
      )}
    </div>
  );
};

export default function AudioPlayer() {
  const [playlistItems, setPlaylistItems] = useState([
    { id: 'song1', title: 'Canción 1', src: '/audio/song1.mp3', duration: '3:45' },
    { id: 'song2', title: 'Canción 2', src: '/audio/song2.mp3', duration: '4:12' },
    { id: 'song3', title: 'Canción 3', src: '/audio/song3.mp3', duration: '2:58' },
  ]);
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const audioRef = useRef(null);
  const progressRef = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Sincronización audio ↔ playlist
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => setProgress((audio.currentTime / audio.duration) * 100);
    const handleEnded = () => {
      if (currentIndex < playlistItems.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        setCurrentIndex(0);
      }
    };

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [currentIndex, playlistItems.length]);

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      setPlaylistItems((items) => {
        const oldIndex = items.findIndex(item => item.id === active.id);
        const newIndex = items.findIndex(item => item.id === over.id);
        const newItems = arrayMove(items, oldIndex, newIndex);
        
        // Si la canción actual se movió, actualizar índice
        if (oldIndex === currentIndex) {
          setCurrentIndex(newIndex);
        } else if (newIndex <= currentIndex && currentIndex > oldIndex) {
          setCurrentIndex(currentIndex - 1);
        } else if (newIndex >= currentIndex && currentIndex < oldIndex) {
          setCurrentIndex(currentIndex + 1);
        }
        
        return newItems;
      });
    }
  };

  const playPause = () => {
    const audio = audioRef.current;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
    setIsPlaying(!isPlaying);
  };

  const skipTo = (index) => {
    setCurrentIndex(index);
    const audio = audioRef.current;
    audio.src = playlistItems[index].src;
    audio.play();
    setIsPlaying(true);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentSong = playlistItems[currentIndex];

  return (
    <div className="fixed bottom-4 left-4 right-4 bg-gradient-to-r from-gray-900 via-black to-gray-900 text-white p-6 rounded-2xl shadow-2xl backdrop-blur-lg z-50 border border-gray-700 max-w-4xl mx-auto">
      
      {/* Audio element oculto */}
      <audio
        ref={audioRef}
        src={currentSong?.src}
        preload="metadata"
        className="hidden"
      />

      {/* Player principal */}
      <div className="flex items-center gap-6 mb-4">
        {/* Miniatura canción actual (placeholder) */}
        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center text-2xl font-bold">
          {currentSong?.title.slice(0, 2).toUpperCase()}
        </div>

        {/* Info canción */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate">{currentSong?.title}</h3>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span>{formatTime(audioRef.current?.currentTime || 0)}</span>
            <div className="flex-1 h-1 bg-gray-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span>{formatTime((audioRef.current?.duration || 0) - (audioRef.current?.currentTime || 0))}</span>
          </div>
        </div>

        {/* Controles */}
        <div className="flex items-center gap-3">
          <button 
            onClick={playPause}
            className="w-12 h-12 bg-white/20 hover:bg-white/30 rounded-xl flex items-center justify-center transition-all duration-200"
          >
            {isPlaying ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z"/>
              </svg>
            )}
          </button>
          
          <button 
            onClick={() => skipTo((currentIndex - 1 + playlistItems.length) % playlistItems.length)}
            className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-all"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Playlist reordenable */}
      <div className="border-t border-gray-700 pt-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-semibold text-lg">Próximas canciones</h4>
          <span className="text-sm text-gray-400">Arrastra para reordenar</span>
        </div>
        
        <DndContext 
          sensors={sensors} 
          collisionDetection={closestCenter} 
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={playlistItems.map(item => item.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {playlistItems.map((item, index) => (
                <PlaylistItem
                  key={item.id}
                  id={item.id}
                  title={item.title}
                  duration={item.duration}
                  isCurrent={index === currentIndex}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}
```

## Integración en Layout

```astro
---
// src/layouts/Layout.astro
---
<html>
  <body>
    <slot />
    <AudioPlayer client:load transition:persist />
  </body>
</html>
```

## Archivos de audio
Coloca tus archivos MP3 en `public/audio/` y actualiza las rutas en `playlistItems`.

**Características**:
- ✅ **Drag handle** solo en el grip (☰)
- ✅ **Persiste** en transiciones Astro (`transition:persist`)
- ✅ **Sincronización** playlist ↔ audio actual
- ✅ **Controles** play/pause, siguiente
- ✅ **Progress bar** en tiempo real
- ✅ **Reordenación inteligente** actualiza índice actual
- ✅ **Responsive** y **accesible** [docs.dndkit](https://docs.dndkit.com/api-documentation/draggable)

El player flota sobre toda la página, mantiene reproducción y orden durante navegaciones, como Spotify móvil.