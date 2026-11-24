"use client"

import * as React from "react"
import { Camera, X, RefreshCw, Check, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

interface CameraCaptureModalProps {
  isOpen: boolean
  onClose: () => void
  onCapture: (file: File) => void
}

export function CameraCaptureModal({ isOpen, onClose, onCapture }: CameraCaptureModalProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  const [capturedBlob, setCapturedBlob] = React.useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)
  const [cameraError, setCameraError] = React.useState<string | null>(null)
  const [isInitializing, setIsInitializing] = React.useState(false)

  // Stop all media tracks
  const stopStream = React.useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [])

  // Start camera stream
  const startCamera = React.useCallback(async () => {
    setCameraError(null)
    setCapturedBlob(null)
    setPreviewUrl(null)
    setIsInitializing(true)

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError("Camera access is not supported by your browser. Please use the file upload option instead.")
      setIsInitializing(false)
      return
    }

    try {
      stopStream()
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })

      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch (err: unknown) {
      console.warn("[Camera] Camera initialization error:", err)
      const errorObj = err as { name?: string; message?: string }
      if (errorObj?.name === "NotAllowedError" || errorObj?.name === "PermissionDeniedError") {
        setCameraError("Camera permission was denied. Please allow camera permissions in your browser or select 'Upload Photos'.")
      } else if (errorObj?.name === "NotFoundError" || errorObj?.name === "DevicesNotFoundError") {
        setCameraError("No connected camera found on this device. Please use the file upload option.")
      } else {
        setCameraError("Unable to connect to camera. Please use file upload.")
      }
    } finally {
      setIsInitializing(false)
    }
  }, [stopStream])

  React.useEffect(() => {
    if (isOpen) {
      startCamera()
    } else {
      stopStream()
    }

    return () => {
      stopStream()
    }
  }, [isOpen, startCamera, stopStream])

  // Clean up object URLs
  React.useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  // Capture frame from video onto hidden canvas
  const handleSnap = () => {
    const video = videoRef.current
    if (!video) return

    const canvas = document.createElement("canvas")
    canvas.width = video.videoWidth || 1280
    canvas.height = video.videoHeight || 720
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (blob) {
          setCapturedBlob(blob)
          const url = URL.createObjectURL(blob)
          setPreviewUrl(url)
          stopStream()
        }
      },
      "image/jpeg",
      0.9
    )
  }

  // Confirm photo
  const handleConfirm = () => {
    if (!capturedBlob) return
    const file = new File(
      [capturedBlob],
      `evidence-camera-${Date.now()}.jpg`,
      { type: "image/jpeg", lastModified: Date.now() }
    )
    onCapture(file)
    onClose()
  }

  // Retake
  const handleRetake = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
    setCapturedBlob(null)
    startCamera()
  }

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-elevated">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-primary" />
            <h2 id="camera-modal-title" className="font-heading text-sm font-bold text-foreground">
              Capture Damage Photograph
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Close camera modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-4">
          {cameraError ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/20 bg-destructive/10 p-6 text-center text-xs text-destructive space-y-3">
              <AlertCircle className="h-8 w-8 text-destructive" />
              <p className="max-w-xs font-medium leading-relaxed">{cameraError}</p>
              <Button type="button" variant="outline" size="sm" onClick={startCamera} className="mt-2 text-xs">
                Retry Permission
              </Button>
            </div>
          ) : previewUrl ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black border border-border shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="Captured damage preview" className="h-full w-full object-contain" />
            </div>
          ) : (
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black border border-border shadow-xs flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="h-full w-full object-cover"
              />
              {isInitializing && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white text-xs gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Connecting to device camera...</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} className="text-xs">
            Cancel
          </Button>

          {previewUrl ? (
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleRetake} className="gap-1 text-xs">
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retake</span>
              </Button>
              <Button type="button" size="sm" onClick={handleConfirm} className="gap-1 text-xs font-semibold">
                <Check className="h-3.5 w-3.5" />
                <span>Use Photograph</span>
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={handleSnap}
              disabled={isInitializing || !!cameraError}
              className="gap-1.5 text-xs font-semibold px-4"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Capture Photo</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
