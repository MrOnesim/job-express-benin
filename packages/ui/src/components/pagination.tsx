'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
  showFirstLast?: boolean
  showPrevNext?: boolean
  maxVisiblePages?: number
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className,
  showFirstLast = true,
  showPrevNext = true,
  maxVisiblePages = 5,
}: PaginationProps) {
  if (totalPages <= 1) return null

  const pages = React.useMemo(() => {
    const pages: (number | 'ellipsis')[] = []
    const half = Math.floor(maxVisiblePages / 2)

    let start = Math.max(1, currentPage - half)
    let end = Math.min(totalPages, start + maxVisiblePages - 1)

    if (end - start + 1 < maxVisiblePages) {
      start = Math.max(1, end - maxVisiblePages + 1)
    }

    if (start > 1) {
      pages.push(1)
      if (start > 2) pages.push('ellipsis')
    }

    for (let i = start; i <= end; i++) {
      pages.push(i)
    }

    if (end < totalPages) {
      if (end < totalPages - 1) pages.push('ellipsis')
      pages.push(totalPages)
    }

    return pages
  }, [currentPage, totalPages, maxVisiblePages])

  return (
    <nav
      role="navigation"
      aria-label="Pagination"
      className={cn('flex items-center justify-center gap-1', className)}
    >
      {showPrevNext && (
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={cn(
            'h-10 w-10 rounded-md border bg-background text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50 disabled:pointer-events-none',
            currentPage === 1 && 'opacity-50 pointer-events-none'
          )}
          aria-label="Previous page"
          aria-disabled={currentPage === 1}
        >
          <ChevronLeft className="h-4 w-4 mx-auto" />
        </button>
      )}

      {pages.map((page, index) =>
        page === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="h-10 px-2 flex items-center text-muted-foreground">
            ...
          </span>
        ) : (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={cn(
              'h-10 min-w-10 rounded-md border bg-background text-sm font-medium transition-colors hover:bg-muted',
              page === currentPage && 'bg-primary text-primary-foreground border-primary hover:bg-primary/90'
            )}
            aria-label={`Page ${page}`}
            aria-current={page === currentPage ? 'page' : undefined}
          >
            {page}
          </button>
        )
      )}

      {showPrevNext && (
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={cn(
            'h-10 w-10 rounded-md border bg-background text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50 disabled:pointer-events-none',
            currentPage === totalPages && 'opacity-50 pointer-events-none'
          )}
          aria-label="Next page"
          aria-disabled={currentPage === totalPages}
        >
          <ChevronRight className="h-4 w-4 mx-auto" />
        </button>
      )}
    </nav>
  )
}