'use client'

import * as React from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, File, X, Check, Loader2, AlertCircle } from 'lucide-react'
import { cn, formatFileSize } from '@/lib/utils'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Progress } from '@/components/progress'

export interface FileUploadProps {
  accept?: Record<string, string[]>
  maxSize?: number // in bytes
  maxFiles?: number
  multiple?: boolean
  onFilesChange?: (files: File[]) => void
  onUpload?: (files: File[]) => Promise<void>
  disabled?: boolean
  className?: string
  value?: File[]
  uploadActionLabel?: string
  removeActionLabel?: string
}

interface UploadFile extends File {
  preview?: string
  progress?: number
  error?: string
  uploaded?: boolean
}

export function FileUpload({
  accept,
  maxSize = 10 * 1024 * 1024, // 10MB
  maxFiles = 5,
  multiple = true,
  onFilesChange,
  onUpload,
  disabled,
  className,
  value = [],
  uploadActionLabel = 'Télécharger',
  removeActionLabel = 'Supprimer',
}: FileUploadProps) {
  const [files, setFiles] = React.useState<UploadFile[]>(value as UploadFile[])
  const [isUploading, setIsUploading] = React.useState(false)

  const onDrop = React.useCallback(
    (acceptedFiles: File[]) => {
      const newFiles = acceptedFiles.map((file) => ({
        ...file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
        progress: 0,
        error: undefined,
        uploaded: false,
      }))

      const allFiles = multiple ? [...files, ...newFiles] : newFiles
      const limitedFiles = allFiles.slice(0, maxFiles)
      setFiles(limitedFiles)
      onFilesChange?.(limitedFiles)
    },
    [files, maxFiles, multiple, onFilesChange]
  )

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept,
    maxSize,
    maxFiles,
    multiple,
    disabled,
  })

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index)
    setFiles(newFiles)
    onFilesChange?.(newFiles)
  }

  const handleUpload = async () => {
    const filesToUpload = files.filter((f) => !f.uploaded && !f.error)
    if (filesToUpload.length === 0 || !onUpload) return

    setIsUploading(true)
    try {
      await onUpload(filesToUpload)
      setFiles((prev) =>
        prev.map((f) =>
          filesToUpload.includes(f) ? { ...f, uploaded: true, progress: 100 } : f
        )
      )
    } catch (error) {
      setFiles((prev) =>
        prev.map((f) =>
          filesToUpload.includes(f) ? { ...f, error: 'Erreur lors du téléchargement', progress: 0 } : f
        )
      )
    } finally {
      setIsUploading(false)
    }
  }

  const hasErrors = files.some((f) => f.error)

  return (
    <div className={cn('space-y-4', className)}>
      <div
        {...getRootProps()}
        className={cn(
          'relative flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed p-8 transition-colors',
          isDragActive && 'border-primary bg-primary/5',
          isDragReject && 'border-destructive bg-destructive/5',
          disabled && 'opacity-50 cursor-not-allowed',
          'hover:border-primary/50'
        )}
      >
        <input {...getInputProps()} />
        <Upload className="h-12 w-12 text-muted-foreground" />
        <p className="mt-2 text-center text-sm text-muted-foreground">
          {isDragActive
            ? 'Déposez les fichiers ici...'
            : `Cliquez ou glissez-déposez pour uploader (max ${formatFileSize(maxSize)}${multiple ? `, ${maxFiles} fichiers max` : ''})`}
        </p>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className={cn(
                'flex items-center gap-3 rounded-md border p-3',
                file.error && 'border-destructive/50 bg-destructive/5',
                file.uploaded && 'border-success/50 bg-success/5'
              )}
            >
              {file.preview ? (
                <img
                  src={file.preview}
                  alt={file.name}
                  className="h-12 w-12 rounded-md object-cover"
                />
              ) : (
                <File className="h-12 w-12 text-muted-foreground" />
              )}

              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                {file.error && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {file.error}
                  </p>
                )}
                {!file.uploaded && !file.error && !isUploading && (
                  <Progress value={file.progress || 0} className="mt-1 h-1" />
                )}
              </div>

              {file.uploaded && !file.error && (
                <Check className="h-5 w-5 text-success" />
              )}

              {isUploading && !file.uploaded && (
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              )}

              {!isUploading && !file.uploaded && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFile(index)}
                  disabled={disabled}
                  aria-label={removeActionLabel}
                >
                  <X className="h-4 w-4 text-destructive" />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {files.length > 0 && !isUploading && files.some((f) => !f.uploaded && !f.error) && (
        <Button onClick={handleUpload} disabled={disabled || isUploading} className="w-full">
          {isUploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Téléchargement en cours...
            </>
          ) : (
            uploadActionLabel
          )}
        </Button>
      )}

      {hasErrors && (
        <p className="text-sm text-destructive flex items-center gap-1">
          <AlertCircle className="h-4 w-4" />
          Certains fichiers n'ont pas pu être téléchargés
        </p>
      )}
    </div>
  )
}