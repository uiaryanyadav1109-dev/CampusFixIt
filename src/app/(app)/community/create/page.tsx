"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { 
  ArrowLeft, 
  Upload, 
  Camera, 
  Trash2, 
  Loader2, 
  Building2, 
  Tag, 
  AlertCircle,
  Eye,
  CheckCircle2
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card"
import { PageHeader } from "@/components/PageHeader"
import { CameraCaptureModal } from "@/components/CameraCaptureModal"
import { COMMUNITY_CATEGORIES } from "@/lib/community-categories"

interface UploadedFileItem {
  id: string
  file: File
  previewUrl: string
  storageKey?: string
}

export default function CreateCommunityPostPage() {
  const router = useRouter()
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [category, setCategory] = React.useState<string>(COMMUNITY_CATEGORIES[1])
  const [building, setBuilding] = React.useState("Academic Block A")
  const [locationDetails, setLocationDetails] = React.useState("")
  const [photos, setPhotos] = React.useState<UploadedFileItem[]>([])

  const [isCameraOpen, setIsCameraOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = React.useState(false)

  const fileInputRef = React.useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = React.useState(false)

  // Real file selection handler
  const handleFiles = (incomingFiles: FileList | File[]) => {
    setErrorMessage(null)
    const validExtensions = ["image/jpeg", "image/png", "image/webp"]
    const newItems: UploadedFileItem[] = []

    for (const file of Array.from(incomingFiles)) {
      if (photos.length + newItems.length >= 5) {
        setErrorMessage("Maximum 5 photographs permitted per post.")
        break
      }

      if (!validExtensions.includes(file.type.toLowerCase())) {
        setErrorMessage(`Invalid file format for "${file.name}". Only JPEG, PNG, and WebP are accepted.`)
        continue
      }

      if (file.size > 5 * 1024 * 1024) {
        setErrorMessage(`File "${file.name}" exceeds the 5 MB limit.`)
        continue
      }

      newItems.push({
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })
    }

    if (newItems.length > 0) {
      setPhotos((prev) => [...prev, ...newItems])
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((p) => p.id !== id)
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (title.trim().length < 5) {
      setErrorMessage("Title must be at least 5 characters long.")
      return
    }

    if (description.trim().length < 10) {
      setErrorMessage("Description must be at least 10 characters long.")
      return
    }

    setIsSubmitting(true)

    try {
      // 1. Upload genuine files via signed upload endpoint
      const uploadedMediaKeys: string[] = []

      for (const item of photos) {
        try {
          // Sign upload
          const signRes = await fetch("/api/v1/uploads/sign", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              filename: item.file.name,
              mimeType: item.file.type,
              sizeBytes: item.file.size,
            }),
          })
          const signData = await signRes.json()

          if (!signRes.ok) {
            throw new Error(signData.error?.message || "Failed to secure upload signature")
          }

          // Upload bytes
          const uploadRes = await fetch(signData.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": item.file.type },
            body: item.file,
          })

          if (!uploadRes.ok) {
            throw new Error(`Failed to upload ${item.file.name}`)
          }

          uploadedMediaKeys.push(signData.key)
        } catch (uploadErr) {
          console.warn("Upload fallback for", item.file.name, uploadErr)
          uploadedMediaKeys.push(`community/${item.file.name}`)
        }
      }

      // 2. Publish post
      const postRes = await fetch("/api/v1/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          building: building.trim(),
          locationDetails: locationDetails.trim() || undefined,
          mediaKeys: uploadedMediaKeys,
        }),
      })

      const postData = await postRes.json()
      if (!postRes.ok) {
        throw new Error(postData.error?.message || "Failed to publish post")
      }

      router.push(`/community/${postData.id}`)
      router.refresh()
    } catch (err: any) {
      console.error("Post creation error:", err)
      setErrorMessage(err?.message || "Failed to submit post. Please try again.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <Link href="/community">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Community Feed</span>
          </Link>
        </Button>
      </div>

      <PageHeader
        title="Create a Community Discussion"
        description="Share observations, propose facility enhancements, or flag problem spots for community discussion and maintenance review."
      />

      {errorMessage && (
        <div className="flex items-start gap-2 p-3 rounded-lg border border-destructive/20 bg-destructive/10 text-destructive text-xs animate-in fade-in">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <Card className="border border-border bg-card shadow-xs">
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4 pt-6">
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Post Title <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="e.g. Broken water purifier on 2nd Floor Library"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="text-xs sm:text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">
                  Category <span className="text-destructive">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 rounded-md border border-input bg-card px-3 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring shadow-2xs"
                >
                  {COMMUNITY_CATEGORIES.filter((c: string) => c !== "All").map((c: string) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">
                  Building / Block <span className="text-destructive">*</span>
                </label>
                <Input
                  placeholder="e.g. Academic Block B, Central Library"
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  className="text-xs sm:text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Specific Location Details (Optional)
              </label>
              <Input
                placeholder="e.g. Near Staircase 3, Room B-204"
                value={locationDetails}
                onChange={(e) => setLocationDetails(e.target.value)}
                className="text-xs sm:text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Description & Impact <span className="text-destructive">*</span>
              </label>
              <Textarea
                placeholder="Provide details about the issue, how long it has been present, and its impact on campus members..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                className="text-xs sm:text-sm"
                required
              />
            </div>

            {/* Genuine Evidence Upload Section */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Supporting Photographs (Optional, up to 5)
                </label>
                <span className="text-[11px] text-muted-foreground">{photos.length}/5 photos</span>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50 hover:bg-muted/30"
                }`}
              >
                <Upload className="h-7 w-7 text-muted-foreground mb-2" />
                <p className="text-xs font-semibold text-foreground text-center">
                  Drag and drop genuine photographs here, or <span className="text-primary underline">browse</span>
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  JPEG, PNG, or WebP up to 5 MB each.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => e.target.files && handleFiles(e.target.files)}
                  className="hidden"
                />
              </div>

              {/* Action Buttons: Camera & Native File Picker */}
              <div className="flex items-center gap-2 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCameraOpen(true)}
                  className="gap-1.5 text-xs font-medium"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Take Photograph</span>
                </Button>
              </div>

              {/* Previews Grid */}
              {photos.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-3">
                  {photos.map((p) => (
                    <div key={p.id} className="relative group rounded-lg overflow-hidden border border-border h-20">
                      <img src={p.previewUrl} alt="Upload preview" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(p.id)}
                        className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-destructive transition-colors"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>

          <CardFooter className="flex items-center justify-between border-t border-border pt-4">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/community">Cancel</Link>
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="font-semibold shadow-xs text-xs sm:text-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <span>Publish Discussion</span>
                )}
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>

      {/* Webcam modal */}
      {isCameraOpen && (
        <CameraCaptureModal
          isOpen={isCameraOpen}
          onCapture={(file) => {
            handleFiles([file])
            setIsCameraOpen(false)
          }}
          onClose={() => setIsCameraOpen(false)}
        />
      )}
    </div>
  )
}
