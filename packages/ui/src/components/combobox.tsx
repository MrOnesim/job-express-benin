'use client'

import * as React from 'react'
import { Command } from '@/components/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/popover'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ComboboxOption {
  value: string
  label: string
  disabled?: boolean
}

interface ComboboxProps {
  options: ComboboxOption[]
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  searchable?: boolean
  multiple?: boolean
  maxSelected?: number
}

export function Combobox({
  options,
  value,
  onChange,
  placeholder = 'Sélectionner...',
  disabled,
  className,
  searchable = true,
  multiple = false,
  maxSelected,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')
  const [selectedValues, setSelectedValues] = React.useState<string[]>(
    multiple && value ? value.split(',') : []
  )

  const filteredOptions = React.useMemo(
    () =>
      options.filter(
        (opt) =>
          !opt.disabled &&
          (search === '' ||
            opt.label.toLowerCase().includes(search.toLowerCase()) ||
            opt.value.toLowerCase().includes(search.toLowerCase()))
      ),
    [options, search]
  )

  const handleSelect = (optionValue: string) => {
    if (multiple) {
      const newValues = selectedValues.includes(optionValue)
        ? selectedValues.filter((v) => v !== optionValue)
        : [...selectedValues, optionValue]

      if (maxSelected && newValues.length > maxSelected) return

      setSelectedValues(newValues)
      onChange?.(newValues.join(','))
    } else {
      onChange?.(optionValue)
      setOpen(false)
    }
  }

  const displayValue = React.useMemo(() => {
    if (multiple) {
      const selected = options.filter((opt) => selectedValues.includes(opt.value))
      return selected.map((opt) => opt.label).join(', ') || placeholder
    }
    const selected = options.find((opt) => opt.value === value)
    return selected?.label || placeholder
  }, [value, selectedValues, options, placeholder, multiple])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          className={cn('w-full justify-between text-left', className)}
          disabled={disabled}
        >
          {displayValue}
          {open ? <ChevronUp className="h-4 w-4 opacity-50" /> : <ChevronDown className="h-4 w-4 opacity-50" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0 max-h-[400px]" align="start">
        {searchable && (
          <div className="relative p-2 border-b">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              disabled={disabled}
            />
          </div>
        )}
        <Command>
          <CommandList>
            {filteredOptions.length === 0 ? (
              <CommandEmpty>Aucun résultat trouvé</CommandEmpty>
            ) : (
              filteredOptions.map((option) => (
                <CommandItem
                  key={option.value}
                  onSelect={() => handleSelect(option.value)}
                  disabled={option.disabled}
                >
                  {multiple && selectedValues.includes(option.value) && (
                    <span className="mr-2 h-4 w-4 rounded border-2 border-primary bg-primary" />
                  )}
                  {option.label}
                  {!multiple && value === option.value && (
                    <span className="ml-auto h-4 w-4 text-primary">✓</span>
                  )}
                </CommandItem>
              ))
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}