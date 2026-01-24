import { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface CardProps {
  children: ReactNode
  className?: string
  onClick?: () => void
}

export function Card({ children, className, onClick }: CardProps) {
  return (
    <article
      className={cn(
        'relative group transition-transform duration-200 hover:-translate-y-1',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      {children}
    </article>
  )
}

interface CardImageProps {
  src: string
  alt: string
  aspectRatio?: 'square' | 'portrait' | 'landscape'
  overlay?: ReactNode
}

export function CardImage({
  src,
  alt,
  aspectRatio = 'square',
  overlay
}: CardImageProps) {
  const aspectRatios = {
    square: 'aspect-square',
    portrait: 'aspect-[3/4]',
    landscape: 'aspect-video'
  }

  return (
    <div className={cn('relative overflow-hidden border border-black', aspectRatios[aspectRatio])}>
      <img
        src={src}
        alt={alt}
        width="400"
        height={aspectRatio === 'portrait' ? '533' : aspectRatio === 'landscape' ? '225' : '400'}
        className="w-full h-full object-cover"
        loading="lazy"
      />
      {overlay && (
        <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          {overlay}
        </div>
      )}
    </div>
  )
}

interface CardContentProps {
  title: string
  subtitle?: string
  meta?: string
  className?: string
}

export function CardContent({ title, subtitle, meta, className }: CardContentProps) {
  return (
    <div className={cn('p-3', className)}>
      <h3 className="font-bold text-sm leading-tight">{title}</h3>
      {subtitle && (
        <p className="text-sm text-gray-600 mt-0.5">{subtitle}</p>
      )}
      {meta && (
        <p className="text-xs text-gray-500 mt-1 font-mono">{meta}</p>
      )}
    </div>
  )
}
