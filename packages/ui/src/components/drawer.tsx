'use client'

import * as React from 'react'
import { Sheet, SheetContent, SheetTrigger, SheetClose, SheetHeader, SheetFooter, SheetTitle, SheetDescription } from './sheet'
import { cn } from '@/lib/utils'

const Drawer = Sheet
const DrawerTrigger = SheetTrigger
const DrawerClose = SheetClose
const DrawerHeader = SheetHeader
const DrawerFooter = SheetFooter
const DrawerTitle = SheetTitle
const DrawerDescription = SheetDescription

const DrawerContent = React.forwardRef<
  React.ElementRef<typeof SheetContent>,
  React.ComponentPropsWithoutRef<typeof SheetContent> & { side?: 'left' | 'right' }
>(({ side = 'right', className, children, ...props }, ref) => (
  <SheetContent
    ref={ref}
    side={side}
    className={cn('max-w-sm sm:max-w-md', className)}
    {...props}
  >
    {children}
  </SheetContent>
))
DrawerContent.displayName = 'DrawerContent'

export {
  Drawer,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
}