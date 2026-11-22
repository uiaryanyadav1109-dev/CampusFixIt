"use client"

import * as React from "react"
import { Eye, X } from "lucide-react"
import { Button } from "@/components/ui/button"

export interface DamagePhoto {
  id: string
  url: string
  kind: "BEFORE" | "AFTER"
  caption?: string
}

interface PhotoGalleryProps {
  photos: DamagePhoto[]
  reportTicketNo?: string
}

export function PhotoGallery({ photos, reportTicketNo = "Report" }: PhotoGalleryProps) {
  const [selectedPhoto, setSelectedPhoto] = React.useState<DamagePhoto | null>(null)

  if (!photos || photos.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        No photos attached to this report.
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {photos.map((photo, index) => (
          <div
            key={photo.id || index}
            className="group relative aspect-4/3 overflow-hidden rounded-lg border border-border bg-muted focus-within:ring-2 focus-within:ring-ring"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt={`Photo ${index + 1} of ${photos.length} for ${reportTicketNo} (${photo.kind.toLowerCase()})`}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="h-8 gap-1 text-xs"
                onClick={() => setSelectedPhoto(photo)}
                aria-label={`View larger photo ${index + 1}`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>View</span>
              </Button>
            </div>
            <span
              className={`absolute bottom-1.5 left-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                photo.kind === "AFTER" ? "bg-emerald-600 text-white" : "bg-zinc-800/80 text-white"
              }`}
            >
              {photo.kind}
            </span>
          </div>
        ))}
      </div>

      {/* Lightbox / Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Photo Preview"
        >
          <div className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-xl bg-background p-2 shadow-2xl">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-3 top-3 z-10 h-8 w-8 rounded-full bg-background/80 text-foreground hover:bg-background"
              onClick={() => setSelectedPhoto(null)}
              aria-label="Close photo preview"
            >
              <X className="h-4 w-4" />
            </Button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedPhoto.url}
              alt={`Full view photo for ${reportTicketNo}`}
              className="max-h-[80vh] w-auto rounded-lg object-contain"
            />
            <div className="mt-2 flex items-center justify-between px-2 text-xs text-muted-foreground">
              <span>Type: <strong>{selectedPhoto.kind}</strong></span>
              {selectedPhoto.caption && <span>{selectedPhoto.caption}</span>}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
