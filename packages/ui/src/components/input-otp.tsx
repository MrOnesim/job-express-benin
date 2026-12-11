'use client'

import * as React from 'react'
import * as InputOtpPrimitive from '@radix-ui/react-otp-input'
import { cn } from '@/lib/utils'

const InputOtp = React.forwardRef<
  React.ElementRef<typeof InputOtpPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof InputOtpPrimitive.Root>
>(({ className, containerClassName, ...props }, ref) => (
  <InputOtpPrimitive.Root
    ref={ref}
    className={cn('flex items-center gap-2 has-[:disabled]:opacity-50', className)}
    {...props}
  >
    <InputOtpPrimitive.Group className={cn('flex items-center gap-2', containerClassName)}>
      <InputOtpPrimitive.Slot index={0} />
      <InputOtpPrimitive.Slot index={1} />
      <InputOtpPrimitive.Slot index={2} />
      <InputOtpPrimitive.Slot index={3} />
      <InputOtpPrimitive.Slot index={4} />
      <InputOtpPrimitive.Slot index={5} />
    </InputOtpPrimitive.Group>
    <InputOtpPrimitive.HiddenInput />
  </InputOtpPrimitive.Root>
))
InputOtp.displayName = InputOtpPrimitive.Root.displayName

const InputOtpSlot = React.forwardRef<
  React.ElementRef<typeof InputOtpPrimitive.Slot>,
  React.ComponentPropsWithoutRef<typeof InputOtpPrimitive.Slot>
>(({ className, ...props }, ref) => (
  <InputOtpPrimitive.Slot
    ref={ref}
    className={cn(
      'h-10 w-10 text-center text-lg font-medium border rounded-md bg-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
))
InputOtpSlot.displayName = InputOtpPrimitive.Slot.displayName

export { InputOtp, InputOtpSlot }