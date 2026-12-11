'use client'

import * as React from 'react'
import * as ResizablePrimitive from 'react-resizable-panels'
import { cn } from '@/lib/utils'
import { GripVertical, GripHorizontal } from 'lucide-react'

const ResizablePanelGroup = React.forwardRef<
  React.ElementRef<typeof ResizablePrimitive.PanelGroup>,
  React.ComponentPropsWithoutRef<typeof ResizablePrimitive.PanelGroup>
>(({ className, ...props }, ref) => (
  <ResizablePrimitive.PanelGroup
    ref={ref}
    className={cn('flex', className)}
    {...props}
  />
))
ResizablePanelGroup.displayName = ResizablePrimitive.PanelGroup.displayName

const ResizablePanel = React.forwardRef<
  React.ElementRef<typeof ResizablePrimitive.Panel>,
  React.ComponentPropsWithoutRef<typeof ResizablePrimitive.Panel>
>(({ className, ...props }, ref) => (
  <ResizablePrimitive.Panel
    ref={ref}
    className={cn('flex-1 overflow-auto', className)}
    {...props}
  />
))
ResizablePanel.displayName = ResizablePrimitive.Panel.displayName

const ResizableHandle = React.forwardRef<
  React.ElementRef<typeof ResizablePrimitive.PanelResizeHandle>,
  React.ComponentPropsWithoutRef<typeof ResizablePrimitive.PanelResizeHandle> & { orientation?: 'vertical' | 'horizontal' }
>(({ className, orientation = 'vertical', ...props }, ref) => (
  <ResizablePrimitive.PanelResizeHandle
    ref={ref}
    className={cn(
      'relative flex w-px items-center justify-center bg-border after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[panel-group-direction=vertical]:h-3 data-[panel-group-direction=horizontal]:w-3 [&[data-dragging]]:bg-ring',
      orientation === 'vertical' && 'cursor-row-resize',
      orientation === 'horizontal' && 'cursor-col-resize',
      className
    )}
    {...props}
  >
    {orientation === 'vertical' ? <GripVertical className="h-4 w-4" /> : <GripHorizontal className="h-4 w-4" />}
  </ResizablePrimitive.PanelResizeHandle>
))
ResizableHandle.displayName = ResizablePrimitive.PanelResizeHandle.displayName

export { ResizablePanelGroup, ResizablePanel, ResizableHandle }