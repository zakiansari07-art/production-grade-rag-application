import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { Button } from './Button'
import { CheckIcon, CopyIcon } from './icons'

async function copyText(value: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value)
    return
  }

  const textarea = document.createElement('textarea')
  textarea.value = value
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  const succeeded = document.execCommand('copy')
  document.body.removeChild(textarea)
  if (!succeeded) throw new Error('Copy failed')
}

interface CopyButtonProps {
  value: string
  label?: string
  copiedLabel?: string
  className?: string
  ariaLabel?: string
}

export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  className,
  ariaLabel,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  const handleCopy = async (): Promise<void> => {
    try {
      await copyText(value)
      setCopied(true)
      if (timer.current !== null) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => {
        void handleCopy()
      }}
      className={cn('text-muted', className)}
      aria-label={ariaLabel ?? label}
      leftIcon={
        copied ? (
          <CheckIcon className="size-3.5 text-emerald-600" />
        ) : (
          <CopyIcon className="size-3.5" />
        )
      }
    >
      {copied ? copiedLabel : label}
    </Button>
  )
}
