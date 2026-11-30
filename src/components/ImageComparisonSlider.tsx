"use client"

import * as React from "react"
import { Columns2, Sliders, ArrowLeftRight, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { DamagePhoto } from "@/components/PhotoGallery"
import { cn } from "@/lib/utils"

interface ImageComparisonSliderProps {
  beforePhoto?: DamagePhoto | null
  afterPhoto?: DamagePhoto | null
  beforePhotos?: DamagePhoto[]
  afterPhotos?: DamagePhoto[]
  reportTicketNo: string
}

export function ImageComparisonSlider({
  beforePhoto,
  afterPhoto,
  beforePhotos,
  afterPhotos,
  reportTicketNo,
}: ImageComparisonSliderProps) {
  const allBefore = React.useMemo(
    () => (beforePhotos && beforePhotos.length > 0 ? beforePhotos : beforePhoto ? [beforePhoto] : []),
    [beforePhotos, beforePhoto]
  )
  const allAfter = React.useMemo(
    () => (afterPhotos && afterPhotos.length > 0 ? afterPhotos : afterPhoto ? [afterPhoto] : []),
    [afterPhotos, afterPhoto]
  )

  const [selectedBeforeIdx, setSelectedBeforeIdx] = React.useState(0)
  const [selectedAfterIdx, setSelectedAfterIdx] = React.useState(0)
  const [sliderPosition, setSliderPosition] = React.useState(50)
  const [isSideBySide, setIsSideBySide] = React.useState(false)
  const [isDragging, setIsDragging] = React.useState(false)
  const [beforeFailed, setBeforeFailed] = React.useState(false)
  const [afterFailed, setAfterFailed] = React.useState(false)

  const containerRef = React.useRef<HTMLDivElement>(null)

  const activeBefore = allBefore[selectedBeforeIdx] ?? allBefore[0] ?? null
  const activeAfter = allAfter[selectedAfterIdx] ?? allAfter[0] ?? null

  const handleSliderMove = React.useCallback((clientX: number) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    if (rect.width <= 0) return
    const x = clientX - rect.left
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100))
    setSliderPosition(percent)
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault()
      setSliderPosition((prev) => Math.max(0, prev - 5))
    } else if (e.key === "ArrowRight") {
      e.preventDefault()
      setSliderPosition((prev) => Math.min(100, prev + 5))
    } else if (e.key === "Home") {
      e.preventDefault()
      setSliderPosition(0)
    } else if (e.key === "End") {
      e.preventDefault()
      setSliderPosition(100)
    }
  }

  // Only one side exists or neither exists
  if (!activeAfter || !activeBefore) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Before / After Evidence Status
          </span>
          <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
            {!activeBefore && !activeAfter
              ? "No damage or repair photos attached yet"
              : !activeAfter
              ? "Pending staff AFTER repair photo"
              : "Original BEFORE photo not attached"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-border bg-muted aspect-4/3 relative flex items-center justify-center">
            {activeBefore && !beforeFailed ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeBefore.url}
                  alt={`Initial damage photo for ${reportTicketNo}`}
                  onError={() => setBeforeFailed(true)}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded bg-black/80 px-2 py-0.5 text-[11px] font-bold text-white">
                  BEFORE
                </span>
              </>
            ) : (
              <span className="px-4 text-center text-xs text-muted-foreground">
                {beforeFailed ? "BEFORE image unavailable" : "No BEFORE damage photo provided"}
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-dashed border-border bg-muted/40 aspect-4/3 relative flex items-center justify-center">
            {activeAfter && !afterFailed ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeAfter.url}
                  alt={`Completed repair photo for ${reportTicketNo}`}
                  onError={() => setAfterFailed(true)}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded bg-emerald-700 px-2 py-0.5 text-[11px] font-bold text-white">
                  AFTER
                </span>
              </>
            ) : (
              <span className="px-4 text-center text-xs text-muted-foreground">
                {afterFailed
                  ? "AFTER image unavailable"
                  : "AFTER repair photo will appear here once maintenance completes the repair."}
              </span>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Before & After Comparison
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsSideBySide((prev) => !prev)}
          className="h-9 gap-1.5 text-xs"
        >
          {isSideBySide ? (
            <>
              <Sliders className="h-3.5 w-3.5" />
              <span>Slider View</span>
            </>
          ) : (
            <>
              <Columns2 className="h-3.5 w-3.5" />
              <span>Side-by-Side</span>
            </>
          )}
        </Button>
      </div>

      {/* Multi-image pair selectors when multiple photos exist */}
      {(allBefore.length > 1 || allAfter.length > 1) && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-border bg-muted/20 p-3">
          <div>
            <div className="text-[11px] font-semibold text-muted-foreground mb-1.5">
              Select BEFORE photo ({allBefore.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {allBefore.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setSelectedBeforeIdx(idx)
                    setBeforeFailed(false)
                  }}
                  aria-label={`Select BEFORE photo ${idx + 1}`}
                  className={cn(
                    "h-11 w-11 rounded-md overflow-hidden border-2 transition-all",
                    idx === selectedBeforeIdx ? "border-primary ring-2 ring-primary/30" : "border-border opacity-70 hover:opacity-100"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-muted-foreground mb-1.5">
              Select AFTER photo ({allAfter.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {allAfter.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setSelectedAfterIdx(idx)
                    setAfterFailed(false)
                  }}
                  aria-label={`Select AFTER photo ${idx + 1}`}
                  className={cn(
                    "h-11 w-11 rounded-md overflow-hidden border-2 transition-all",
                    idx === selectedAfterIdx ? "border-primary ring-2 ring-primary/30" : "border-border opacity-70 hover:opacity-100"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {beforeFailed || afterFailed ? (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>One of the comparison photos could not be loaded (expired or missing). Refresh the page to request a fresh signed URL.</span>
        </div>
      ) : isSideBySide ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-border bg-muted relative aspect-4/3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeBefore.url}
              alt={`Initial damage for ${reportTicketNo}`}
              onError={() => setBeforeFailed(true)}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-2 left-2 rounded bg-black/80 px-2 py-0.5 text-xs font-bold text-white">
              BEFORE
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-muted relative aspect-4/3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeAfter.url}
              alt={`Completed repair for ${reportTicketNo}`}
              onError={() => setAfterFailed(true)}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-2 left-2 rounded bg-emerald-700 px-2 py-0.5 text-xs font-bold text-white">
              AFTER
            </span>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          tabIndex={0}
          role="slider"
          aria-label="Before and after repair comparison slider"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(sliderPosition)}
          onKeyDown={handleKeyDown}
          onMouseDown={(e) => {
            setIsDragging(true)
            handleSliderMove(e.clientX)
          }}
          onMouseUp={() => setIsDragging(false)}
          onMouseLeave={() => setIsDragging(false)}
          onMouseMove={(e) => {
            if (isDragging) handleSliderMove(e.clientX)
          }}
          className="relative aspect-16/9 select-none overflow-hidden rounded-xl border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* After image (base layer) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeAfter.url}
            alt={`After repair for ${reportTicketNo}`}
            onError={() => setAfterFailed(true)}
            className="absolute inset-0 h-full w-full object-cover pointer-events-none"
          />
          <span className="absolute bottom-2 right-2 z-10 rounded bg-emerald-700/90 px-2 py-0.5 text-[11px] font-bold text-white">
            AFTER
          </span>

          {/* Before image (clipped overlay) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeBefore.url}
              alt={`Initial damage for ${reportTicketNo}`}
              onError={() => setBeforeFailed(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="absolute bottom-2 left-2 z-10 rounded bg-black/80 px-2 py-0.5 text-[11px] font-bold text-white">
              BEFORE
            </span>
          </div>

          {/* Interactive divider handle with touch-action: none so mobile page scrolling stays smooth */}
          <div
            className="absolute bottom-0 top-0 w-1 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-20 cursor-ew-resize touch-none"
            style={{ left: `${sliderPosition}%` }}
            onTouchStart={(e) => {
              if (e.touches[0]) handleSliderMove(e.touches[0].clientX)
            }}
            onTouchMove={(e) => {
              if (e.touches[0]) handleSliderMove(e.touches[0].clientX)
            }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md text-foreground border border-border">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
          </div>
        </div>
      )}

      <p className="text-[11px] text-muted-foreground text-center">
        Drag the handle or use Left / Right arrow keys to compare BEFORE and AFTER evidence.
      </p>
    </div>
  )
}
