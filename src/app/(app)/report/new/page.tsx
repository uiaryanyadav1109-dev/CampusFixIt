"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Zap,
  Droplet,
  Armchair,
  Hammer,
  FlaskConical,
  Wifi,
  Trash2,
  HelpCircle,
  UploadCloud,
  X,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  ShieldAlert,
  Camera,
  FolderOpen,
  Loader2,
  RotateCw,
  MapPin,
  QrCode,
  Pencil,
  Save,
  RefreshCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { PageHeader } from "@/components/PageHeader"
import { PriorityBadge, type PriorityType } from "@/components/PriorityBadge"
import { CameraCaptureModal } from "@/components/CameraCaptureModal"
import { DuplicateWarningPanel } from "@/components/DuplicateWarningPanel"
import {
  AREA_TYPES,
  buildSmartTitle,
  deriveSuggestedPriority,
  getCategoryMeta,
  type ImpactAnswers,
} from "@/lib/reporting-config"
import { SLA_DEFAULTS, type Priority } from "@/lib/sla"
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES, MAX_REPORT_IMAGES } from "@/lib/file-validation"
import type { DuplicateMatch } from "@/server/duplicate-detection"

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Electrical: Zap,
  Plumbing: Droplet,
  Furniture: Armchair,
  Civil: Hammer,
  "Lab Equipment": FlaskConical,
  "IT and Network": Wifi,
  Sanitation: Trash2,
  Other: HelpCircle,
}

interface DbCategory {
  id: string
  name: string
  defaultPriority: PriorityType
}

interface DbLocation {
  id: string
  building: string
  floor: string
  room: string
}

export interface PersistedPhotoItem {
  id: string
  key: string
  filename: string
  mimeType: string
  sizeBytes: number
  previewUrl: string
  caption?: string
  uploading?: boolean
  failed?: boolean
}

type SaveState = "idle" | "unsaved" | "saving" | "saved" | "error"

const MAX_PHOTOS = MAX_REPORT_IMAGES

function NewReportWizardInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialDraftId = searchParams.get("draftId")
  const qrTokenParam = searchParams.get("qrToken") || searchParams.get("qr")
  const locationIdParam = searchParams.get("locationId")
  const buildingParam = searchParams.get("building")

  // Master data from PostgreSQL
  const [categories, setCategories] = React.useState<DbCategory[]>([])
  const [locations, setLocations] = React.useState<DbLocation[]>([])
  const [loadingMasterData, setLoadingMasterData] = React.useState(true)
  const [masterDataError, setMasterDataError] = React.useState<string | null>(null)

  // Draft & Autosave State
  const [draftId, setDraftId] = React.useState<string | null>(initialDraftId)
  const [draftVersion, setDraftVersion] = React.useState<number>(1)
  const [saveState, setSaveState] = React.useState<SaveState>("idle")
  const [lastSavedAt, setLastSavedAt] = React.useState<string | null>(null)
  const [loadingDraft, setLoadingDraft] = React.useState<boolean>(Boolean(initialDraftId))

  // Wizard Steps
  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(1)
  const stepHeadingRef = React.useRef<HTMLHeadingElement>(null)

  // Step 1: Problem
  const [selectedCategory, setSelectedCategory] = React.useState<DbCategory | null>(null)
  const [subcategory, setSubcategory] = React.useState<string>("")
  const [title, setTitle] = React.useState<string>("")
  const [titleManuallyEdited, setTitleManuallyEdited] = React.useState(false)

  // Step 2: Location
  const [areaType, setAreaType] = React.useState<string>("Classroom")
  const [building, setBuilding] = React.useState<string>("")
  const [customBuilding, setCustomBuilding] = React.useState("")
  const [floor, setFloor] = React.useState<string>("")
  const [customFloor, setCustomFloor] = React.useState("")
  const [room, setRoom] = React.useState<string>("")
  const [customRoom, setCustomRoom] = React.useState("")
  const [facilityDetails, setFacilityDetails] = React.useState("")
  const [locationDirections, setLocationDirections] = React.useState("")
  const [qrPrefilled, setQrPrefilled] = React.useState(false)

  // Step 3: Details, Impact & Evidence
  const [description, setDescription] = React.useState("")
  const [impact, setImpact] = React.useState<ImpactAnswers>({
    atRisk: false,
    completelyUnusable: false,
    affectsMultiple: false,
    gettingWorse: false,
    categoryFlags: [],
  })
  const [photos, setPhotos] = React.useState<PersistedPhotoItem[]>([])
  const [uploadError, setUploadError] = React.useState<string | null>(null)

  // Step 4: Duplicate Detection & Submission
  const [duplicateMatches, setDuplicateMatches] = React.useState<DuplicateMatch[]>([])
  const [duplicateReviewed, setDuplicateReviewed] = React.useState(false)
  const [sameIssueMatch, setSameIssueMatch] = React.useState<DuplicateMatch | null>(null)

  const [isDragging, setIsDragging] = React.useState(false)
  const dragCounterRef = React.useRef(0)
  const [isCameraModalOpen, setIsCameraModalOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [submittedResult, setSubmittedResult] = React.useState<{
    id: string
    ticketNo: string
    status: string
    priority: Priority
    submittedAt: string
  } | null>(null)
  const [formError, setFormError] = React.useState<string | null>(null)

  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const mobileCameraInputRef = React.useRef<HTMLInputElement>(null)
  const replaceInputRef = React.useRef<HTMLInputElement>(null)
  const [replacingPhotoId, setReplacingPhotoId] = React.useState<string | null>(null)
  const hasInteractedRef = React.useRef(false)
  const isResumingRef = React.useRef(Boolean(initialDraftId))

  const displayBuilding = building === "OTHER" ? customBuilding.trim() : building
  const displayFloor = floor === "OTHER" ? customFloor.trim() : floor
  const displayRoom =
    room === "OTHER"
      ? customRoom.trim()
      : room || (!["Classroom", "Laboratory", "Office", "Hostel"].includes(areaType) ? areaType : "")

  const { suggestedPriority, showSafetyNotice } = deriveSuggestedPriority(impact)
  const categoryMeta = getCategoryMeta(selectedCategory?.name)

  // Cascading Location Options from real PostgreSQL master data
  const buildingOptions = React.useMemo(
    () => Array.from(new Set(locations.map((l) => l.building))).sort(),
    [locations]
  )
  const floorOptions = React.useMemo(() => {
    if (!building || building === "OTHER") return []
    return Array.from(
      new Set(locations.filter((l) => l.building === building).map((l) => l.floor))
    )
  }, [locations, building])

  const roomOptions = React.useMemo(() => {
    if (!building || !floor || building === "OTHER" || floor === "OTHER") return []
    return Array.from(
      new Set(
        locations
          .filter((l) => l.building === building && l.floor === floor)
          .map((l) => l.room)
      )
    )
  }, [locations, building, floor])

  // Load real Categories & Locations from PostgreSQL
  const loadMasterData = React.useCallback(async () => {
    setLoadingMasterData(true)
    setMasterDataError(null)
    try {
      const [catRes, locRes] = await Promise.all([
        fetch("/api/v1/categories"),
        fetch("/api/v1/locations"),
      ])
      if (!catRes.ok || !locRes.ok) {
        throw new Error("Unable to load campus categories and locations.")
      }
      const catData = await catRes.json()
      const locData = await locRes.json()
      setCategories(catData.items || [])
      setLocations(locData.items || [])
    } catch (err) {
      setMasterDataError(err instanceof Error ? err.message : "Failed to load master data.")
    } finally {
      setLoadingMasterData(false)
    }
  }, [])

  React.useEffect(() => {
    void loadMasterData()
  }, [loadMasterData])

  // QR-assisted location prefill
  React.useEffect(() => {
    if (!qrTokenParam || initialDraftId) return
    let active = true
    fetch(`/api/v1/locations?qrToken=${encodeURIComponent(qrTokenParam)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const loc = data?.items?.[0] as DbLocation | undefined
        if (active && loc) {
          setBuilding(loc.building)
          setFloor(loc.floor)
          setRoom(loc.room)
          setQrPrefilled(true)
          hasInteractedRef.current = true
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [qrTokenParam, initialDraftId])

  // Campus Map location prefill (?locationId=... or ?building=...)
  React.useEffect(() => {
    if (initialDraftId || qrTokenParam || locations.length === 0) return
    if (locationIdParam) {
      const matched = locations.find((l) => l.id === locationIdParam)
      if (matched) {
        setBuilding(matched.building)
        setFloor(matched.floor)
        setRoom(matched.room)
        hasInteractedRef.current = true
      }
      return
    }
    if (buildingParam && locations.some((l) => l.building === buildingParam)) {
      setBuilding(buildingParam)
      hasInteractedRef.current = true
    }
  }, [locationIdParam, buildingParam, locations, initialDraftId, qrTokenParam])

  // Resume saved draft if ?draftId=... is present
  React.useEffect(() => {
    if (!initialDraftId) return
    let active = true
    fetch(`/api/v1/drafts/${initialDraftId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Unable to load saved draft.")
        return res.json()
      })
      .then((d) => {
        if (!active) return
        setDraftId(d.id)
        setDraftVersion(d.version || 1)
        if (d.lastAutosavedAt) setLastSavedAt(d.lastAutosavedAt)
        setSaveState("saved")

        if (d.categoryId || d.categoryName) {
          setSelectedCategory({
            id: d.categoryId || d.categoryName,
            name: d.categoryName || "Other",
            defaultPriority: d.priority || "NORMAL",
          })
        }
        if (d.building) {
          setBuilding(d.building)
        }
        if (d.floor) {
          setFloor(d.floor)
        }
        if (d.room) {
          setRoom(d.room)
        }
        if (d.locationDirections) setLocationDirections(d.locationDirections)
        if (d.title) {
          setTitle(d.title)
          setTitleManuallyEdited(true)
        }
        if (d.facilityDetails) setFacilityDetails(d.facilityDetails)
        if (d.description) setDescription(d.description)
        if (d.currentStep && [1, 2, 3, 4].includes(d.currentStep)) setStep(d.currentStep)
        if (d.duplicateWarningReviewed) setDuplicateReviewed(true)
        if (Array.isArray(d.attachments)) {
          setPhotos(
            d.attachments.map((att: { id: string; key: string; filename: string; mimeType: string; sizeBytes: number; url: string }) => ({
              id: att.id,
              key: att.key,
              filename: att.filename,
              mimeType: att.mimeType,
              sizeBytes: att.sizeBytes,
              previewUrl: att.url,
            }))
          )
        }
      })
      .catch((err: Error) => {
        if (active) setFormError(err.message)
      })
      .finally(() => {
        isResumingRef.current = false
        if (active) setLoadingDraft(false)
      })
    return () => {
      active = false
    }
  }, [initialDraftId])

  // Auto-generate intelligent title when category/subcategory/location change (unless manually edited)
  React.useEffect(() => {
    if (titleManuallyEdited) return
    const smart = buildSmartTitle(
      selectedCategory?.name,
      subcategory,
      displayBuilding,
      displayRoom
    )
    if (smart) setTitle(smart)
  }, [selectedCategory, subcategory, displayBuilding, displayRoom, titleManuallyEdited])

  // Focus step heading on step change for screen-reader & keyboard users
  React.useEffect(() => {
    stepHeadingRef.current?.focus()
  }, [step])

  // Persist draft to PostgreSQL
  const persistDraft = React.useCallback(async (): Promise<string | null> => {
    if (isResumingRef.current || submittedResult) return draftId

    const uploadedAttachments = photos
      .filter((p) => !p.uploading && !p.failed && p.key)
      .map((p) => ({
        key: p.key,
        filename: p.filename,
        mimeType: p.mimeType,
        sizeBytes: p.sizeBytes,
      }))

    const impactSummary = [
      impact.atRisk ? "Safety risk reported" : "",
      impact.completelyUnusable ? "Facility completely unusable" : "",
      impact.affectsMultiple ? "Affects multiple people" : "",
      impact.gettingWorse ? "Issue getting worse" : "",
      ...impact.categoryFlags,
    ]
      .filter(Boolean)
      .join(", ")

    const combinedDescription = [
      subcategory ? `[Issue: ${subcategory}]` : "",
      description.trim(),
      impactSummary ? `[Observed Impact: ${impactSummary}]` : "",
    ]
      .filter(Boolean)
      .join("\n\n")

    const payload = {
      title: title || null,
      description: combinedDescription || description || null,
      categoryId: selectedCategory?.id || null,
      categoryName: selectedCategory?.name || null,
      building: displayBuilding || null,
      floor: displayFloor || null,
      room: displayRoom || null,
      locationDirections: locationDirections || null,
      facilityDetails: facilityDetails || null,
      priority: suggestedPriority,
      currentStep: step,
      duplicateWarningReviewed: duplicateReviewed,
      attachments: uploadedAttachments,
      ...(draftId ? { expectedVersion: draftVersion } : {}),
    }

    setSaveState("saving")
    try {
      const res = await fetch(draftId ? `/api/v1/drafts/${draftId}` : "/api/v1/drafts", {
        method: draftId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        setSaveState("error")
        return null
      }

      const saved = await res.json()
      setDraftId(saved.id)
      setDraftVersion(saved.version || 1)
      setLastSavedAt(saved.lastAutosavedAt || new Date().toISOString())
      setSaveState("saved")
      return saved.id as string
    } catch {
      setSaveState("error")
      return null
    }
  }, [
    draftId,
    draftVersion,
    title,
    description,
    subcategory,
    impact,
    selectedCategory,
    displayBuilding,
    displayFloor,
    displayRoom,
    locationDirections,
    facilityDetails,
    suggestedPriority,
    step,
    duplicateReviewed,
    photos,
    submittedResult,
  ])

  // Debounced autosave on changes
  React.useEffect(() => {
    if (!hasInteractedRef.current || isResumingRef.current || submittedResult) return
    setSaveState((prev) => (prev === "saving" ? prev : "unsaved"))
    const timer = setTimeout(() => {
      void persistDraft()
    }, 900)
    return () => clearTimeout(timer)
  }, [
    title,
    description,
    subcategory,
    impact,
    selectedCategory,
    displayBuilding,
    displayFloor,
    displayRoom,
    locationDirections,
    facilityDetails,
    step,
    duplicateReviewed,
    photos,
    persistDraft,
    submittedResult,
  ])

  // Debounced Duplicate Detection Check
  React.useEffect(() => {
    if (!displayBuilding && !selectedCategory && description.trim().length < 8) {
      setDuplicateMatches([])
      return
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/v1/reports/duplicates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            categoryId: selectedCategory?.id,
            categoryName: selectedCategory?.name,
            building: displayBuilding || null,
            floor: displayFloor || null,
            room: displayRoom || null,
            title: title || null,
            description: description || null,
          }),
        })
        if (res.ok) {
          const data = await res.json()
          setDuplicateMatches(data.matches || [])
        }
      } catch {
        // Non-blocking
      }
    }, 600)

    return () => clearTimeout(timer)
  }, [selectedCategory, displayBuilding, displayFloor, displayRoom, title, description])

  const markInteracted = () => {
    hasInteractedRef.current = true
  }

  const uploadSingleFile = async (file: File, targetId: string) => {
    try {
      const signRes = await fetch("/api/v1/uploads/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      })
      if (!signRes.ok) throw new Error("Failed to sign upload")
      const { key, uploadUrl } = await signRes.json()

      const putRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      })
      if (!putRes.ok) throw new Error("Upload failed")

      setPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? {
                ...p,
                key,
                uploading: false,
                failed: false,
                previewUrl: `/api/v1/uploads/file?key=${encodeURIComponent(key)}`,
              }
            : p
        )
      )
    } catch {
      setUploadError(`Failed to upload "${file.name}". Use Retry or Remove.`)
      setPhotos((prev) =>
        prev.map((p) => (p.id === targetId ? { ...p, uploading: false, failed: true } : p))
      )
    }
  }

  const processNewFiles = React.useCallback(
    async (incomingFiles: FileList | File[]) => {
      setUploadError(null)
      const fileList = Array.from(incomingFiles)
      if (fileList.length === 0) return

      if (photos.length + fileList.length > MAX_PHOTOS) {
        setUploadError(`Maximum ${MAX_PHOTOS} photographs allowed per report.`)
        return
      }

      for (const file of fileList) {
        if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.type.toLowerCase())) {
          setUploadError(`Unsupported format "${file.name}". Only JPEG, PNG, and WebP are accepted.`)
          return
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
          setUploadError(`"${file.name}" exceeds the 5 MB limit.`)
          return
        }
      }

      markInteracted()

      for (const file of fileList) {
        const tempId = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
        const localUrl = URL.createObjectURL(file)
        setPhotos((prev) => [
          ...prev,
          {
            id: tempId,
            key: "",
            filename: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
            previewUrl: localUrl,
            uploading: true,
          },
        ])
        await uploadSingleFile(file, tempId)
      }
    },
    [photos.length]
  )

  const handleReplacePhoto = async (photoId: string, file: File) => {
    if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.type.toLowerCase()) || file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError("Replacement image must be JPEG, PNG, or WebP and under 5 MB.")
      return
    }
    markInteracted()
    const localUrl = URL.createObjectURL(file)
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photoId
          ? { ...p, filename: file.name, mimeType: file.type, sizeBytes: file.size, previewUrl: localUrl, uploading: true, failed: false }
          : p
      )
    )
    await uploadSingleFile(file, photoId)
  }

  const handleRemovePhoto = (id: string) => {
    markInteracted()
    setPhotos((prev) => prev.filter((p) => p.id !== id))
    setUploadError(null)
  }

  const handleCameraAction = () => {
    const isMobileDevice =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches ||
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent))
    if (isMobileDevice && mobileCameraInputRef.current) {
      mobileCameraInputRef.current.click()
    } else {
      setIsCameraModalOpen(true)
    }
  }

  const handleNextStep = () => {
    setFormError(null)
    markInteracted()
    if (step === 1) {
      if (!selectedCategory) {
        setFormError("Please select a damage category to continue.")
        return
      }
      setStep(2)
    } else if (step === 2) {
      if (!displayBuilding) {
        setFormError("Please select or enter the campus building.")
        return
      }
      if (!displayFloor) {
        setFormError("Please select or enter the floor or level.")
        return
      }
      if (!displayRoom) {
        setFormError("Please select a room or specify the area.")
        return
      }
      setStep(3)
    } else if (step === 3) {
      if (description.trim().length < 10) {
        setFormError("Please describe what happened in at least 10 characters.")
        return
      }
      if (photos.some((p) => p.uploading)) {
        setFormError("Please wait for photo uploads to finish.")
        return
      }
      setStep(4)
    }
  }

  const handleSaveAndExit = async () => {
    hasInteractedRef.current = true
    const savedId = await persistDraft()
    if (savedId) {
      router.push("/drafts")
    }
  }

  const handleSubmit = async () => {
    if (isSubmitting) return
    setIsSubmitting(true)
    setFormError(null)

    try {
      if (!duplicateReviewed) {
        const dupRes = await fetch("/api/v1/reports/duplicates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            categoryId: selectedCategory?.id,
            categoryName: selectedCategory?.name,
            building: displayBuilding,
            floor: displayFloor,
            room: displayRoom,
            title: title || null,
            description,
          }),
        })
        if (dupRes.ok) {
          const dupData = await dupRes.json()
          const likely = (dupData.matches || []).filter(
            (m: DuplicateMatch) => m.strength === "LIKELY_DUPLICATE"
          )
          if (likely.length > 0) {
            setDuplicateMatches(dupData.matches)
            setFormError(
              "A likely duplicate active report was found. Review the match below or confirm you are reporting a different issue."
            )
            setIsSubmitting(false)
            return
          }
        }
      }

      hasInteractedRef.current = true
      const activeDraftId = await persistDraft()
      if (!activeDraftId) {
        setFormError("Failed to persist draft before submission. Please check your connection and retry.")
        return
      }

      const submitRes = await fetch(`/api/v1/drafts/${activeDraftId}/submit`, {
        method: "POST",
      })
      const submitData = await submitRes.json()

      if (!submitRes.ok) {
        setFormError(submitData?.error?.message || "Submission failed. Your draft and photos remain saved.")
        return
      }

      setSubmittedResult({
        id: submitData.id,
        ticketNo: submitData.ticketNo,
        status: submitData.status,
        priority: (submitData.priority as Priority) || (suggestedPriority as Priority),
        submittedAt: new Date().toLocaleString(),
      })
    } catch {
      setFormError("Network error during submission. Your draft and photos remain safely saved.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (sameIssueMatch) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h1 className="font-heading text-2xl font-bold text-foreground">
          Linked to Existing Ticket {sameIssueMatch.ticketNo}
        </h1>
        <p className="text-sm text-muted-foreground">
          You can view the existing report for live status updates without creating a duplicate work order.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Button asChild className="min-h-[44px]">
            <Link href={`/reports/${sameIssueMatch.id}`}>View {sameIssueMatch.ticketNo}</Link>
          </Button>
          <Button asChild variant="outline" className="min-h-[44px]">
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (submittedResult) {
    const sla = SLA_DEFAULTS[submittedResult.priority] ?? SLA_DEFAULTS.NORMAL
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
            Report Submitted
          </h1>
          <p className="text-sm text-muted-foreground">
            Your report is now in the official maintenance triage queue with status <strong>{submittedResult.status}</strong>.
          </p>
        </div>

        <Card className="border-border bg-card text-left">
          <CardContent className="p-6 space-y-4">
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-center">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                Official Ticket ID
              </span>
              <div className="font-mono text-2xl font-extrabold text-primary mt-1">
                {submittedResult.ticketNo}
              </div>
            </div>

            <div className="space-y-2.5 text-xs border-t border-border pt-4">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Issue Title:</span>
                <span className="font-semibold text-foreground text-right">{title || selectedCategory?.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Location:</span>
                <span className="font-semibold text-foreground text-right">
                  {displayBuilding} · {displayFloor} · {displayRoom}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Submitted:</span>
                <span className="font-semibold text-foreground">{submittedResult.submittedAt}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">SLA First Response Target:</span>
                <span className="font-semibold text-foreground">
                  Within {sla.firstResponseHours} hours (once triaged & assigned)
                </span>
              </div>
            </div>

            {photos.filter((p) => p.key).length > 0 && (
              <div className="border-t border-border pt-3">
                <span className="text-xs text-muted-foreground block mb-2">Uploaded Evidence</span>
                <div className="grid grid-cols-3 gap-2">
                  {photos
                    .filter((p) => p.key)
                    .map((p) => (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={p.id}
                        src={p.previewUrl}
                        alt={p.caption || p.filename}
                        className="aspect-video w-full rounded object-cover border border-border"
                      />
                    ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <Button asChild className="min-h-[44px] gap-2">
            <Link href={`/reports/${submittedResult.id}`}>
              <span>Track Report</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-[44px]">
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSubmittedResult(null)
              setDraftId(null)
              setStep(1)
              setSelectedCategory(null)
              setSubcategory("")
              setTitle("")
              setTitleManuallyEdited(false)
              setDescription("")
              setPhotos([])
              setSaveState("idle")
            }}
            className="min-h-[44px]"
          >
            Create Another Report
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-2 sm:px-4 py-4 space-y-6">
      <PageHeader
        title="Report Campus Damage"
        description="Identify the issue, confirm the location, and attach photo evidence in under a minute."
      >
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSaveAndExit}
            className="min-h-[40px] gap-1.5 text-xs"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save & Exit</span>
          </Button>
        </div>
      </PageHeader>

      {/* Accessible Live Autosave Status */}
      <div
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs"
      >
        <div className="flex items-center gap-2 text-muted-foreground">
          {saveState === "saving" && (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              <span className="font-medium text-foreground">Saving…</span>
            </>
          )}
          {saveState === "saved" && (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span className="font-medium text-foreground">Saved</span>
              {lastSavedAt && (
                <span className="text-[11px] text-muted-foreground">
                  at {new Date(lastSavedAt).toLocaleTimeString()}
                </span>
              )}
            </>
          )}
          {saveState === "unsaved" && <span className="text-amber-600 font-medium">Unsaved changes</span>}
          {saveState === "idle" && <span>Autosave enabled</span>}
          {saveState === "error" && (
            <span className="text-rose-600 font-medium flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              Save failed
            </span>
          )}
        </div>
        {saveState === "error" && (
          <Button type="button" variant="outline" size="sm" onClick={() => void persistDraft()} className="h-7 text-xs gap-1">
            <RotateCw className="h-3 w-3" />
            Retry
          </Button>
        )}
      </div>

      {/* Progress Stepper */}
      <nav aria-label="Report Submission Steps">
        <ol className="grid grid-cols-4 gap-2">
          {[
            { num: 1, label: "Problem" },
            { num: 2, label: "Location" },
            { num: 3, label: "Evidence" },
            { num: 4, label: "Review" },
          ].map((s) => {
            const isCurrent = step === s.num
            const isCompleted = step > s.num
            return (
              <li key={s.num} className="flex flex-col items-center gap-1.5" aria-current={isCurrent ? "step" : undefined}>
                <div
                  className={`h-1.5 w-full rounded-full transition-colors ${
                    isCurrent ? "bg-primary" : isCompleted ? "bg-primary/60" : "bg-muted"
                  }`}
                />
                <span className={`text-[11px] font-semibold ${isCurrent ? "text-primary" : "text-muted-foreground"}`}>
                  {s.num}. {s.label}
                </span>
              </li>
            )
          })}
        </ol>
      </nav>

      {formError && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      {masterDataError && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-700">
          <span>{masterDataError}</span>
          <Button type="button" size="sm" variant="outline" onClick={() => void loadMasterData()}>
            Retry
          </Button>
        </div>
      )}

      {loadingDraft || loadingMasterData ? (
        <div className="h-64 rounded-xl bg-muted animate-pulse" />
      ) : (
        <>
          {/* STEP 1: WHAT IS THE PROBLEM? */}
          {step === 1 && (
            <section className="space-y-5" aria-labelledby="step-1-heading">
              <h2 id="step-1-heading" ref={stepHeadingRef} tabIndex={-1} className="font-heading text-lg font-bold text-foreground focus:outline-none">
                1. What is the problem?
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {categories.map((cat) => {
                  const Icon = ICON_MAP[cat.name] || HelpCircle
                  const meta = getCategoryMeta(cat.name)
                  const isSelected = selectedCategory?.id === cat.id || selectedCategory?.name === cat.name
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        markInteracted()
                        setSelectedCategory(cat)
                        setSubcategory("")
                        setFormError(null)
                      }}
                      className={`flex min-h-[72px] items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/10 ring-2 ring-primary/25"
                          : "border-border bg-card hover:bg-muted/50"
                      }`}
                    >
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-foreground">{cat.name}</div>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{meta.description}</p>
                      </div>
                    </button>
                  )
                })}
              </div>

              {selectedCategory && (
                <div className="space-y-4 rounded-xl border border-border bg-card p-4">
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-foreground block">
                      Specific issue <span className="text-muted-foreground font-normal">(Optional)</span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {categoryMeta.subcategories.map((sub) => {
                        const active = subcategory === sub
                        return (
                          <button
                            key={sub}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              markInteracted()
                              setSubcategory(active ? "" : sub)
                            }}
                            className={`min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background text-foreground hover:bg-muted"
                            }`}
                          >
                            {sub}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-title" className="text-xs font-semibold text-foreground block">
                      Issue Title
                    </label>
                    <Input
                      id="wizard-title"
                      value={title}
                      onChange={(e) => {
                        markInteracted()
                        setTitleManuallyEdited(true)
                        setTitle(e.target.value)
                      }}
                      maxLength={120}
                      placeholder="e.g., Fan not working in Academic Block A"
                      className="h-11"
                    />
                  </div>
                </div>
              )}
            </section>
          )}

          {/* STEP 2: WHERE IS THE PROBLEM? */}
          {step === 2 && (
            <section className="space-y-5" aria-labelledby="step-2-heading">
              <h2 id="step-2-heading" ref={stepHeadingRef} tabIndex={-1} className="font-heading text-lg font-bold text-foreground focus:outline-none">
                2. Where is the problem?
              </h2>

              {qrPrefilled && (
                <div className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/10 p-3.5 text-xs">
                  <QrCode className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-foreground">Location prefilled from facility QR code.</strong>
                    <span className="text-muted-foreground block mt-0.5">
                      Please confirm the details below or adjust them if needed.
                    </span>
                  </div>
                </div>
              )}

              <Card className="border-border bg-card">
                <CardContent className="p-5 space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="area-type" className="text-xs font-semibold">Area Type</label>
                    <Select
                      id="area-type"
                      value={areaType}
                      onChange={(e) => {
                        markInteracted()
                        setAreaType(e.target.value)
                      }}
                      className="h-11"
                    >
                      {AREA_TYPES.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="building-select" className="text-xs font-semibold">Building / Facility</label>
                    <Select
                      id="building-select"
                      value={building}
                      onChange={(e) => {
                        markInteracted()
                        setBuilding(e.target.value)
                        setFloor("")
                        setRoom("")
                      }}
                      className="h-11"
                    >
                      <option value="">Select building</option>
                      {buildingOptions.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                      <option value="OTHER">Other / Outdoor Location</option>
                    </Select>
                    {building === "OTHER" && (
                      <Input
                        value={customBuilding}
                        onChange={(e) => {
                          markInteracted()
                          setCustomBuilding(e.target.value)
                        }}
                        placeholder="Enter building or outdoor area name"
                        className="mt-2 h-11"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="floor-select" className="text-xs font-semibold">Floor / Level</label>
                      <Select
                        id="floor-select"
                        value={floor}
                        onChange={(e) => {
                          markInteracted()
                          setFloor(e.target.value)
                          setRoom("")
                        }}
                        disabled={!building}
                        className="h-11"
                      >
                        <option value="">Select floor</option>
                        {floorOptions.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                        <option value="OTHER">Other / Ground Level</option>
                      </Select>
                      {floor === "OTHER" && (
                        <Input
                          value={customFloor}
                          onChange={(e) => {
                            markInteracted()
                            setCustomFloor(e.target.value)
                          }}
                          placeholder="e.g., Ground Level, Outdoor"
                          className="mt-2 h-11"
                        />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="room-select" className="text-xs font-semibold">
                        Room / Area {["Classroom", "Laboratory", "Office", "Hostel"].includes(areaType) ? "" : "(Optional)"}
                      </label>
                      <Select
                        id="room-select"
                        value={room}
                        onChange={(e) => {
                          markInteracted()
                          setRoom(e.target.value)
                        }}
                        disabled={!floor}
                        className="h-11"
                      >
                        <option value="">Select room or area</option>
                        {roomOptions.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                        <option value="OTHER">Other / Specific Spot</option>
                      </Select>
                      {room === "OTHER" && (
                        <Input
                          value={customRoom}
                          onChange={(e) => {
                            markInteracted()
                            setCustomRoom(e.target.value)
                          }}
                          placeholder="e.g., North Staircase, Main Gate"
                          className="mt-2 h-11"
                        />
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="facility-details" className="text-xs font-semibold">
                        Specific Facility / Asset <span className="text-muted-foreground font-normal">(Optional)</span>
                      </label>
                      <Input
                        id="facility-details"
                        value={facilityDetails}
                        onChange={(e) => {
                          markInteracted()
                          setFacilityDetails(e.target.value)
                        }}
                        placeholder="e.g., Ceiling Fan #2, Left Tap"
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="location-directions" className="text-xs font-semibold">
                        Landmark / Directions <span className="text-muted-foreground font-normal">(Optional)</span>
                      </label>
                      <Input
                        id="location-directions"
                        value={locationDirections}
                        onChange={(e) => {
                          markInteracted()
                          setLocationDirections(e.target.value)
                        }}
                        placeholder="e.g., Near west entrance"
                        className="h-11"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Location Confirmation Summary */}
              {displayBuilding && (
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-bold text-foreground">Location Summary</div>
                    <p className="text-muted-foreground">
                      Building: <strong className="text-foreground">{displayBuilding}</strong> · Floor:{" "}
                      <strong className="text-foreground">{displayFloor || "Not selected"}</strong> · Room/Area:{" "}
                      <strong className="text-foreground">{displayRoom || areaType}</strong>
                      {facilityDetails ? ` · Facility: ${facilityDetails}` : ""}
                    </p>
                  </div>
                </div>
              )}

              <DuplicateWarningPanel
                matches={duplicateMatches}
                reviewed={duplicateReviewed}
                onConfirmSameIssue={(match) => setSameIssueMatch(match)}
                onContinueDifferent={() => {
                  markInteracted()
                  setDuplicateReviewed(true)
                }}
              />
            </section>
          )}

          {/* STEP 3: DETAILS, IMPACT & EVIDENCE */}
          {step === 3 && (
            <section className="space-y-5" aria-labelledby="step-3-heading">
              <h2 id="step-3-heading" ref={stepHeadingRef} tabIndex={-1} className="font-heading text-lg font-bold text-foreground focus:outline-none">
                3. Details, Impact & Photo Evidence
              </h2>

              <Card className="border-border bg-card">
                <CardContent className="p-5 space-y-5">
                  <div className="space-y-1.5">
                    <label htmlFor="issue-desc" className="text-xs font-semibold text-foreground block">
                      What happened? <span className="text-rose-600">*</span>
                    </label>
                    <Textarea
                      id="issue-desc"
                      value={description}
                      onChange={(e) => {
                        markInteracted()
                        setDescription(e.target.value)
                      }}
                      rows={4}
                      placeholder={categoryMeta.placeholder}
                      aria-describedby="desc-helper"
                    />
                    <p id="desc-helper" className="text-[11px] text-muted-foreground">
                      Helpful details: when you noticed it, whether it happens continuously, and if anything blocks access.
                    </p>
                  </div>

                  {/* Context-Aware Impact Questions */}
                  <div className="space-y-3 border-t border-border pt-4">
                    <span className="text-xs font-bold text-foreground block">Impact & Safety Check</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {categoryMeta.impactQuestions.map((q) => {
                        const checked = impact.categoryFlags.includes(q.id)
                        return (
                          <label key={q.id} className="flex items-start gap-2.5 rounded-lg border border-border p-3 text-xs cursor-pointer hover:bg-muted/40 min-h-[44px]">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                markInteracted()
                                setImpact((prev) => ({
                                  ...prev,
                                  categoryFlags: e.target.checked
                                    ? [...prev.categoryFlags, q.id]
                                    : prev.categoryFlags.filter((f) => f !== q.id),
                                }))
                              }}
                              className="mt-0.5 h-4 w-4 accent-primary"
                            />
                            <span className="text-foreground">{q.label}</span>
                          </label>
                        )
                      })}

                      {[
                        { key: "atRisk" as const, label: "Is anyone currently at risk?" },
                        { key: "completelyUnusable" as const, label: "Is the facility completely unusable?" },
                        { key: "affectsMultiple" as const, label: "Is this affecting multiple people?" },
                        { key: "gettingWorse" as const, label: "Is the issue getting worse?" },
                      ].map((item) => (
                        <label key={item.key} className="flex items-start gap-2.5 rounded-lg border border-border p-3 text-xs cursor-pointer hover:bg-muted/40 min-h-[44px]">
                          <input
                            type="checkbox"
                            checked={impact[item.key]}
                            onChange={(e) => {
                              markInteracted()
                              setImpact((prev) => ({ ...prev, [item.key]: e.target.checked }))
                            }}
                            className="mt-0.5 h-4 w-4 accent-primary"
                          />
                          <span className="text-foreground">{item.label}</span>
                        </label>
                      ))}
                    </div>

                    {showSafetyNotice && (
                      <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                        <p className="font-medium leading-relaxed">
                          If there is an immediate danger, stay away from the affected area and notify campus security or the appropriate emergency authority immediately. Do not wait for this report to be processed.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Evidence Upload */}
                  <div className="space-y-3 border-t border-border pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">Photo Evidence (Up to 5)</span>
                      <span className="text-[11px] text-muted-foreground">JPEG, PNG, WebP · Max 5 MB each</span>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                      Tip: Capture the damaged item clearly with surrounding context, and avoid including faces or personal items.
                    </p>

                    <div
                      onDragEnter={(e) => {
                        e.preventDefault()
                        dragCounterRef.current += 1
                        setIsDragging(true)
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault()
                        dragCounterRef.current -= 1
                        if (dragCounterRef.current <= 0) setIsDragging(false)
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault()
                        setIsDragging(false)
                        dragCounterRef.current = 0
                        if (e.dataTransfer.files?.length) void processNewFiles(e.dataTransfer.files)
                      }}
                      className={`rounded-xl border-2 border-dashed p-5 text-center space-y-3 transition-colors ${
                        isDragging ? "border-primary bg-primary/5" : "border-border bg-muted/20"
                      }`}
                    >
                      <UploadCloud className="h-7 w-7 text-muted-foreground mx-auto" />
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="min-h-[44px] gap-1.5 text-xs">
                          <FolderOpen className="h-4 w-4" />
                          <span>Upload Photos</span>
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={handleCameraAction} className="min-h-[44px] gap-1.5 text-xs">
                          <Camera className="h-4 w-4" />
                          <span>Take Photo</span>
                        </Button>
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.length) void processNewFiles(e.target.files)
                          e.target.value = ""
                        }}
                      />
                      <input
                        ref={mobileCameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.length) void processNewFiles(e.target.files)
                          e.target.value = ""
                        }}
                      />
                      <input
                        ref={replaceInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file && replacingPhotoId) {
                            void handleReplacePhoto(replacingPhotoId, file)
                          }
                          e.target.value = ""
                        }}
                      />
                    </div>

                    {uploadError && <p role="alert" className="text-xs text-rose-600">{uploadError}</p>}

                    {photos.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        {photos.map((p) => (
                          <div key={p.id} className="rounded-lg border border-border bg-card p-2.5 space-y-2">
                            <div className="relative aspect-video rounded overflow-hidden bg-muted">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={p.previewUrl} alt={p.caption || p.filename} className="h-full w-full object-cover" />
                              {p.uploading && (
                                <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white text-xs">
                                  Uploading…
                                </div>
                              )}
                              {p.failed && (
                                <div className="absolute inset-0 bg-rose-900/75 flex items-center justify-center text-white text-xs">
                                  Upload Failed
                                </div>
                              )}
                            </div>

                            <Input
                              value={p.caption || ""}
                              onChange={(e) => {
                                markInteracted()
                                const val = e.target.value
                                setPhotos((prev) => prev.map((x) => (x.id === p.id ? { ...x, caption: val } : x)))
                              }}
                              placeholder="Optional photo caption..."
                              className="h-8 text-xs"
                              aria-label={`Caption for ${p.filename}`}
                            />

                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplacingPhotoId(p.id)
                                  replaceInputRef.current?.click()
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground min-h-[32px]"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>Replace</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(p.id)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700 min-h-[32px]"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          {/* STEP 4: REVIEW BEFORE SUBMISSION */}
          {step === 4 && (
            <section className="space-y-4" aria-labelledby="step-4-heading">
              <h2 id="step-4-heading" ref={stepHeadingRef} tabIndex={-1} className="font-heading text-lg font-bold text-foreground focus:outline-none">
                4. Review Before Submission
              </h2>

              <div className="space-y-3">
                {/* Problem Section */}
                <Card className="border-border bg-card">
                  <CardContent className="p-4 flex items-start justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Problem</div>
                      <div className="font-bold text-foreground text-sm">{title || selectedCategory?.name}</div>
                      <div className="text-muted-foreground">
                        {selectedCategory?.name}
                        {subcategory ? ` · ${subcategory}` : ""}
                      </div>
                      <p className="text-foreground pt-1 whitespace-pre-line">{description}</p>
                    </div>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setStep(1)} className="gap-1 text-xs shrink-0">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </CardContent>
                </Card>

                {/* Location Section */}
                <Card className="border-border bg-card">
                  <CardContent className="p-4 flex items-start justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Location</div>
                      <div className="font-semibold text-foreground">
                        {displayBuilding} · {displayFloor} · {displayRoom}
                      </div>
                      {facilityDetails && <div className="text-muted-foreground">Facility: {facilityDetails}</div>}
                      {locationDirections && <div className="text-muted-foreground">Directions: {locationDirections}</div>}
                    </div>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setStep(2)} className="gap-1 text-xs shrink-0">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </CardContent>
                </Card>

                {/* Impact & Evidence Section */}
                <Card className="border-border bg-card">
                  <CardContent className="p-4 flex items-start justify-between gap-4 text-xs">
                    <div className="space-y-2 flex-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Impact & Evidence
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">Suggested Priority:</span>
                        <PriorityBadge priority={suggestedPriority} />
                      </div>
                      <div className="text-muted-foreground">
                        Attached Photos: <strong className="text-foreground">{photos.filter((p) => p.key).length}</strong>
                      </div>
                      {photos.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                          {photos.map((p) => (
                            <div key={p.id} className="rounded border border-border p-1 bg-muted/20">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={p.previewUrl} alt={p.caption || p.filename} className="aspect-video w-full object-cover rounded" />
                              {p.caption && <p className="text-[10px] text-muted-foreground truncate mt-1">{p.caption}</p>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setStep(3)} className="gap-1 text-xs shrink-0">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <DuplicateWarningPanel
                matches={duplicateMatches}
                reviewed={duplicateReviewed}
                onConfirmSameIssue={(match) => setSameIssueMatch(match)}
                onContinueDifferent={() => {
                  markInteracted()
                  setDuplicateReviewed(true)
                  setFormError(null)
                }}
              />
            </section>
          )}

          {/* Sticky Mobile / Desktop Wizard Footer */}
          <div className="sticky bottom-0 z-10 bg-background/95 backdrop-blur-xs border-t border-border py-3 flex items-center justify-between gap-3">
            {step > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFormError(null)
                  setStep((s) => (s - 1) as 1 | 2 | 3 | 4)
                }}
                className="min-h-[44px] gap-1.5 text-xs font-semibold"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </Button>
            ) : (
              <Button asChild variant="ghost" className="min-h-[44px] text-xs">
                <Link href="/dashboard">Cancel</Link>
              </Button>
            )}

            {step < 4 ? (
              <Button type="button" onClick={handleNextStep} className="min-h-[44px] px-5 gap-1.5 text-xs font-semibold">
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                disabled={isSubmitting}
                onClick={handleSubmit}
                className="min-h-[44px] px-5 gap-1.5 text-xs font-semibold"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Submitting Report…</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Submit Report</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </>
      )}

      <CameraCaptureModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onCapture={(file) => void processNewFiles([file])}
      />
    </div>
  )
}

export default function NewReportPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted-foreground">
          Loading report wizard...
        </div>
      }
    >
      <NewReportWizardInner />
    </React.Suspense>
  )
}
