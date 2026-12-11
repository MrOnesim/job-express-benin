'use client'

import * as React from 'react'
import { DayPicker } from 'react-day-picker'
import { cn } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface CalendarProps extends React.ComponentPropsWithoutRef<typeof DayPicker> {
  mode?: 'single' | 'multiple' | 'range'
  selected?: Date | Date[] | { from: Date; to: Date } | undefined
  onSelect?: (date: Date | Date[] | { from: Date; to: Date } | undefined) => void
  disabled?: boolean
  className?: string
}

export function Calendar({
  mode = 'single',
  selected,
  onSelect,
  disabled,
  className,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      mode={mode}
      selected={selected}
      onSelect={onSelect}
      disabled={disabled}
      locale={fr}
      className={cn('rounded-md border', className)}
      components={{
        Root: ({ className: rootClassName, children, ...rest }) => (
          <div className={cn('flex flex-col', rootClassName)} {...rest}>{children}</div>
        ),
        Caption: ({ children, ...rest }) => (
          <div className="flex items-center justify-between p-2" {...rest}>{children}</div>
        ),
        CaptionLabel: ({ children, ...rest }) => (
          <span className="font-medium" {...rest}>{children}</span>
        ),
        NavButton: ({ children, ...rest }) => (
          <button
            className={cn(
              'p-1 rounded-md hover:bg-muted transition-colors',
              rest.disabled && 'opacity-50 cursor-not-allowed'
            )}
            {...rest}
          >
            {children}
          </button>
        ),
        NavButtonPrevious: ({ ...rest }) => (
          <button
            className={cn(
              'p-1 rounded-md hover:bg-muted transition-colors',
              rest.disabled && 'opacity-50 cursor-not-allowed'
            )}
            {...rest}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        ),
        NavButtonNext: ({ ...rest }) => (
          <button
            className={cn(
              'p-1 rounded-md hover:bg-muted transition-colors',
              rest.disabled && 'opacity-50 cursor-not-allowed'
            )}
            {...rest}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        ),
        Weekday: ({ children, ...rest }) => (
          <div className="flex h-8 w-8 items-center justify-center text-xs font-medium text-muted-foreground" {...rest}>
            {children}
          </div>
        ),
        Day: ({ children, ...rest }) => (
          <button
            className={cn(
              'h-8 w-8 rounded-md text-sm font-medium transition-colors',
              rest.selected && 'bg-primary text-primary-foreground',
              rest.today && !rest.selected && 'bg-accent text-accent-foreground',
              rest.disabled && 'opacity-50 cursor-not-allowed',
              rest.outside && 'text-muted-foreground/50',
              'hover:bg-muted'
            )}
            {...rest}
          >
            {children}
          </button>
        ),
        WeekNumber: ({ children, ...rest }) => (
          <div className="flex h-8 w-8 items-center justify-center text-xs text-muted-foreground" {...rest}>
            {children}
          </div>
        ),
      }}
      formatters={{
        formatCaption: (date) => format(date, 'LLLL yyyy', { locale: fr }),
      }}
      {...props}
    />
  )
}