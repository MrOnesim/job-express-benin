'use client'

import * as React from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RatingProps {
  value?: number
  max?: number
  onChange?: (value: number) => void
  disabled?: boolean
  readOnly?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
  showValue?: boolean
  precision?: 'full' | 'half'
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
}

export function Rating({
  value = 0,
  max = 5,
  onChange,
  disabled,
  readOnly,
  size = 'md',
  className,
  showValue = false,
  precision = 'full',
}: RatingProps) {
  const [hoverValue, setHoverValue] = React.useState(0)
  const displayValue = hoverValue || value

  const handleClick = (val: number) => {
    if (disabled || readOnly) return
    onChange?.(val)
  }

  const handleKeyDown = (e: React.KeyboardEvent, val: number) => {
    if (disabled || readOnly) return

    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault()
        onChange?.(Math.min(max, val + (precision === 'half' ? 0.5 : 1)))
        break
      case 'ArrowLeft':
        e.preventDefault()
        onChange?.(Math.max(0, val - (precision === 'half' ? 0.5 : 1)))
        break
      case 'Home':
        e.preventDefault()
        onChange?.(0)
        break
      case 'End':
        e.preventDefault()
        onChange?.(max)
        break
    }
  }

  return (
    <div
      className={cn('flex items-center gap-1', className)}
      role="slider"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-readonly={readOnly || disabled}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => handleKeyDown(e, value)}
    >
      {Array.from({ length: max }, (_, i) => {
        const starValue = i + 1
        const isFilled = displayValue >= starValue
        const isHalf = precision === 'half' && displayValue >= starValue - 0.5 && displayValue < starValue

        return (
          <button
            key={i}
            type="button"
            onClick={() => handleClick(starValue)}
            onMouseEnter={() => setHoverValue(starValue)}
            onMouseLeave={() => setHoverValue(0)}
            disabled={disabled || readOnly}
            className={cn(
              'p-0.5 transition-colors',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
            aria-label={`${starValue} étoiles`}
            tabIndex={-1}
          >
            <Star
              className={cn(
                sizeClasses[size],
                isFilled ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
              )}
            />
            {isHalf && (
              <Star
                className={cn(sizeClasses[size], 'absolute fill-yellow-400 text-yellow-400')}
                style={{ clipPath: 'polygon(0 0, 50% 0, 50% 100%, 0 100%)' }}
              />
            )}
          </button>
        )
      })}

      {showValue && (
        <span className="ml-2 text-sm font-medium text-muted-foreground">
          {value.toFixed(precision === 'half' ? 1 : 0)} / {max}
        </span>
      )}
    </div>
  )
}

interface RatingDisplayProps {
  value: number
  max?: number
  size?: 'sm' | 'md' | 'lg'
  className?: string
  showValue?: boolean
  precision?: 'full' | 'half'
}

export function RatingDisplay({
  value = 0,
  max = 5,
  size = 'md',
  className,
  showValue = true,
  precision = 'full',
}: RatingDisplayProps) {
  return (
    <div
      className={cn('flex items-center gap-1', className)}
      role="img"
      aria-label={`${value} sur ${max} étoiles`}
    >
      {Array.from({ length: max }, (_, i) => {
        const starValue = i + 1
        const isFilled = value >= starValue
        const isHalf = precision === 'half' && value >= starValue - 0.5 && value < starValue

        return (
          <span key={i} className={cn(sizeClasses[size])}>
            <Star
              className={cn(isFilled ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground')}
            />
            {isHalf && (
              <Star
                className={cn(sizeClasses[size], 'absolute fill-yellow-400 text-yellow-400')}
                style={{ clipPath: 'polygon(0 0, 50% 0, 50% 100%, 0 100%)' }}
              />
            )}
          </span>
        )
      })}

      {showValue && (
        <span className="ml-2 text-sm font-medium text-muted-foreground">
          {value.toFixed(precision === 'half' ? 1 : 0)}
        </span>
      )}
    </div>
  )
}