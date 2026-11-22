"use client"

import * as React from "react"
import { Columns2, Sliders, ArrowLeftRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DamagePhoto } from "@/components/PhotoGallery"

interface ImageComparisonSliderProps {
  beforePhoto?: DamagePhoto | null
  afterPhoto?: DamagePhoto | null
  reportTicketNo: string
}

export function ImageComparisonSlider({
  beforePhoto,
  afterPhoto,
  reportTicketNo,
}: ImageComparisonSliderProps) {
  const [sliderPosition, setSliderPosition] = React.useState(50)
  const [isSideBySide, setIsSideBySide] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = React.useState(false)

  const handleSliderMove = React.useCallback((clientX: number) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = clientX - rect.left
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100))
    setSliderPosition(percent)
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      setSliderPosition((prev) => Math.max(0, prev - 5))
    } else if (e.key === "ArrowRight") {
      setSliderPosition((prev) => Math.min(100, prev + 5))
    }
  }

  // If no after photo, show standard before view with notification
  if (!afterPhoto) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Repair Verification
          </span>
          <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
            Pending maintenance completion photo
          </span>
        </div>
        {beforePhoto ? (
          <div className="overflow-hidden rounded-xl border border-border bg-muted aspect-16/9 relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={beforePhoto.url}
              alt={`Initial damage photo for ${reportTicketNo}`}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-2 left-2 rounded bg-black/75 px-2 py-1 text-xs font-semibold text-white">
              Initial Damage (Before)
            </span>
          </div>
        ) : (
          <div className="flex aspect-16/9 items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 text-xs text-muted-foreground">
            No photographs attached yet.
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Before & After Resolution Evidence
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsSideBySide(!isSideBySide)}
          className="h-7 gap-1.5 text-xs"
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

      {isSideBySide ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {beforePhoto && (
            <div className="overflow-hidden rounded-xl border border-border bg-muted relative aspect-4/3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={beforePhoto.url}
                alt={`Initial damage for ${reportTicketNo}`}
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-2 left-2 rounded bg-black/75 px-2 py-0.5 text-xs font-bold text-white">
                BEFORE
              </span>
            </div>
          )}
          <div className="overflow-hidden rounded-xl border border-border bg-muted relative aspect-4/3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={afterPhoto.url}
              alt={`Completed repair for ${reportTicketNo}`}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-2 left-2 rounded bg-emerald-700 px-2 py-0.5 text-xs font-bold text-white">
              AFTER (RESOLVED)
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
          onMouseDown={() => setIsDragging(true)}
          onMouseUp={() => setIsDragging(false)}
          onMouseLeave={() => setIsDragging(false)}
          onMouseMove={(e) => {
            if (isDragging) handleSliderMove(e.clientX)
          }}
          onTouchMove={(e) => {
            if (e.touches[0]) handleSliderMove(e.touches[0].clientX)
          }}
          className="relative aspect-16/9 select-none overflow-hidden rounded-xl border border-border bg-muted cursor-ew-resize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* After image (base layer) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={afterPhoto.url}
            alt={`After repair for ${reportTicketNo}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span className="absolute bottom-2 right-2 z-10 rounded bg-emerald-700/90 px-2 py-0.5 text-[11px] font-bold text-white">
            AFTER
          </span>

          {/* Before image (clipped overlay using CSS clip-path) */}
          {beforePhoto && (
            <div
              className="absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={beforePhoto.url}
                alt={`Initial damage for ${reportTicketNo}`}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <span className="absolute bottom-2 left-2 z-10 rounded bg-black/80 px-2 py-0.5 text-[11px] font-bold text-white">
                BEFORE
              </span>
            </div>
          )}

          {/* Split divider bar */}
          <div
            className="absolute bottom-0 top-0 w-0.5 bg-white shadow-[0_0_10px_rgba(0,0,0,0.5)] z-20"
            style={{ left: `${sliderPosition}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-md text-foreground">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
          </div>
        </div>
      )}
      <p className="text-[11px] text-muted-foreground text-center">
        Drag slider or use Left / Right arrow keys to compare damage vs. completed repair.
      </p>
    </div>
  )
}
