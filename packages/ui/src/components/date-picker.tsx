'use client'

import * as React from 'react'
import { Calendar } from '@/components/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/popover'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Calendar as CalendarIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface DatePickerProps extends React.ComponentPropsWithoutRef<typeof Input> {
  value?: Date
  onChange?: (date: Date | undefined) => void
  placeholder?: string
}

export function DatePicker({
  value,
  onChange,
  placeholder = 'Sélectionner une date',
  disabled,
  className,
  ...props
}: DatePickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn('w-full justify-between text-left pl-3', className)}
          disabled={disabled}
        >
          {value ? format(value, 'PP', { locale: fr }) : placeholder}
          <CalendarIcon className="h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={onChange}
          disabled={disabled}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  )
}

interface DateRangePickerProps {
  from?: Date
  to?: Date
  onChange?: (range: { from: Date; to: Date } | undefined) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function DateRangePicker({
  from,
  to,
  onChange,
  placeholder = 'Sélectionner une période',
  disabled,
  className,
}: DateRangePickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn('w-full justify-between text-left pl-3', className)}
          disabled={disabled}
        >
          {from && to
            ? `${format(from, 'PP', { locale: fr })} - ${format(to, 'PP', { locale: fr })}`
            : placeholder}
          <CalendarIcon className="h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="range"
          selected={from && to ? { from, to } : undefined}
          onSelect={(range) => onChange?.(range as { from: Date; to: Date } | undefined)}
          disabled={disabled}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  )
}