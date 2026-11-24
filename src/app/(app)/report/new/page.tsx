"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { 
  Zap, 
  Droplet, 
  Armchair, 
  Hammer, 
  FlaskConical, 
  Wifi, 
  Trash2, 
  HelpCircle,
  Camera, 
  X, 
  CheckCircle2, 
  ArrowLeft, 
  ArrowRight,
  AlertTriangle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { PageHeader } from "@/components/PageHeader"
import { StatusChip } from "@/components/StatusChip"
import { PriorityBadge, type PriorityType } from "@/components/PriorityBadge"
import { MOCK_CATEGORIES, MOCK_LOCATIONS, type MockCategory } from "@/lib/mock-data"

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Zap,
  Droplet,
  Armchair,
  Hammer,
  FlaskConical,
  Wifi,
  Trash2,
  HelpCircle,
}

export default function NewReportPage() {
  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(1)

  // Form state
  const [selectedCategory, setSelectedCategory] = React.useState<MockCategory | null>(null)
  const [building, setBuilding] = React.useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("campusfixit-last-building") || ""
    }
    return ""
  })
  const [floor, setFloor] = React.useState<string>("")
  const [room, setRoom] = React.useState<string>("")
  const [description, setDescription] = React.useState<string>("")
  const [urgency, setUrgency] = React.useState<PriorityType>("NORMAL")
  const [photos, setPhotos] = React.useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [submittedTicket, setSubmittedTicket] = React.useState<string | null>(null)
  const [formError, setFormError] = React.useState<string | null>(null)

  // Update floors when building changes
  const activeLocation = MOCK_LOCATIONS.find((b) => b.building === building)
  const availableFloors = activeLocation ? activeLocation.floors : []
  const activeFloor = availableFloors.find((f) => f.floor === floor)
  const availableRooms = activeFloor ? activeFloor.rooms : []

  const handleBuildingChange = (val: string) => {
    setBuilding(val)
    setFloor("")
    setRoom("")
    if (val) {
      localStorage.setItem("campusfixit-last-building", val)
    }
  }

  const handlePhotoUploadSim = () => {
    if (photos.length >= 5) return
    const samplePhotos = [
      "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=600&q=80",
    ]
    const nextPhoto = samplePhotos[photos.length % samplePhotos.length]
    setPhotos([...photos, nextPhoto])
  }

  const handleRemovePhoto = (idx: number) => {
    setPhotos(photos.filter((_, i) => i !== idx))
  }

  const handleNextStep = () => {
    setFormError(null)
    if (step === 1) {
      if (!selectedCategory) {
        setFormError("Please select an issue category.")
        return
      }
      setStep(2)
    } else if (step === 2) {
      if (!building || !floor || !room) {
        setFormError("Please select the building, floor, and room.")
        return
      }
      setStep(3)
    } else if (step === 3) {
      if (description.trim().length < 10) {
        setFormError("Description must be at least 10 characters long.")
        return
      }
      setStep(4)
    }
  }

  const handleSubmit = () => {
    setIsSubmitting(true)
    setTimeout(() => {
      const generatedTicket = `CPD-2026-${Math.floor(10000 + Math.random() * 90000)}`
      setSubmittedTicket(generatedTicket)
      setIsSubmitting(false)
    }, 900)
  }

  if (submittedTicket) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Report Submitted Successfully
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your ticket ID has been generated and dispatched to the facilities team.
          </p>

          <Card className="my-6 border-2 border-primary/20 bg-muted/30">
            <CardContent className="pt-6">
              <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                Ticket Reference Number
              </span>
              <p className="mt-1 font-mono text-3xl font-extrabold tracking-tight text-primary">
                {submittedTicket}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <StatusChip status="SUBMITTED" />
                <PriorityBadge priority={urgency} />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button asChild className="w-full sm:w-auto">
              <Link href="/my-reports">View In My Reports</Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setSubmittedTicket(null)
                setStep(1)
                setSelectedCategory(null)
                setDescription("")
                setPhotos([])
              }}
              className="w-full sm:w-auto"
            >
              Report Another Issue
            </Button>
          </div>
        </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <PageHeader
        title="Report Campus Damage"
        description="Submit property damage in under a minute so maintenance staff can resolve it."
      />

        {/* 4-Step Progress Indicator */}
        <nav aria-label="Submission Progress" className="my-6">
          <ol className="flex items-center justify-between border-b border-border pb-4 text-xs font-semibold">
            {[
              { num: 1, label: "Category" },
              { num: 2, label: "Location" },
              { num: 3, label: "Details" },
              { num: 4, label: "Review" },
            ].map((s) => (
              <li
                key={s.num}
                className={`flex items-center gap-1.5 ${
                  step === s.num
                    ? "text-primary font-bold"
                    : step > s.num
                    ? "text-foreground"
                    : "text-muted-foreground"
                }`}
                aria-current={step === s.num ? "step" : undefined}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                    step === s.num
                      ? "bg-primary text-primary-foreground"
                      : step > s.num
                      ? "bg-muted text-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {s.num}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </li>
            ))}
          </ol>
        </nav>

        {formError && (
          <div className="mb-6 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* STEP 1: What is damaged? */}
        {step === 1 && (
          <section aria-labelledby="step-1-heading" className="space-y-4">
            <div>
              <h2 id="step-1-heading" className="text-lg font-semibold text-foreground">
                Step 1: Select Damage Category
              </h2>
              <p className="text-xs text-muted-foreground">
                Choose the primary category that best describes the issue.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {MOCK_CATEGORIES.map((cat) => {
                const Icon = ICON_MAP[cat.iconName] || HelpCircle
                const isSelected = selectedCategory?.id === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat)
                      setUrgency(cat.defaultPriority)
                    }}
                    className={`group relative flex flex-col items-center justify-between overflow-hidden rounded-xl border text-center transition-all ${
                      isSelected
                        ? "border-primary bg-primary/10 text-primary ring-2 ring-primary ring-offset-2"
                        : "border-border bg-card text-card-foreground hover:border-primary/50 hover:bg-muted/30"
                    }`}
                    aria-pressed={isSelected}
                  >
                    {cat.imageSrc ? (
                      <div className="relative h-20 w-full overflow-hidden bg-muted">
                        <Image
                          src={cat.imageSrc}
                          alt={`${cat.name} maintenance category thumbnail`}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          className="object-cover transition-transform group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors" />
                        <div className="absolute top-2 right-2 rounded-md bg-black/60 p-1 text-white shadow-xs">
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    ) : (
                      <div className="flex h-20 w-full items-center justify-center bg-muted/40 text-muted-foreground">
                        <Icon className="h-6 w-6" />
                      </div>
                    )}
                    <div className="p-2 w-full">
                      <span className="text-xs font-semibold text-foreground line-clamp-1">{cat.name}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {/* STEP 2: Where is the damage? */}
        {step === 2 && (
          <section aria-labelledby="step-2-heading" className="space-y-4">
            <div>
              <h2 id="step-2-heading" className="text-lg font-semibold text-foreground">
                Step 2: Where is the damage located?
              </h2>
              <p className="text-xs text-muted-foreground">
                Select the building, floor, and room where maintenance is required.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="building-select" className="text-xs font-semibold text-foreground">
                  Building <span className="text-destructive">*</span>
                </label>
                <Select
                  id="building-select"
                  value={building}
                  onChange={(e) => handleBuildingChange(e.target.value)}
                  className="mt-1"
                >
                  <option value="">-- Select Building --</option>
                  {MOCK_LOCATIONS.map((loc) => (
                    <option key={loc.building} value={loc.building}>
                      {loc.building}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label htmlFor="floor-select" className="text-xs font-semibold text-foreground">
                  Floor <span className="text-destructive">*</span>
                </label>
                <Select
                  id="floor-select"
                  value={floor}
                  onChange={(e) => {
                    setFloor(e.target.value)
                    setRoom("")
                  }}
                  disabled={!building}
                  className="mt-1"
                >
                  <option value="">-- Select Floor --</option>
                  {availableFloors.map((fl) => (
                    <option key={fl.floor} value={fl.floor}>
                      {fl.floor}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label htmlFor="room-select" className="text-xs font-semibold text-foreground">
                  Room / Area <span className="text-destructive">*</span>
                </label>
                <Select
                  id="room-select"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  disabled={!floor}
                  className="mt-1"
                >
                  <option value="">-- Select Room / Specific Location --</option>
                  {availableRooms.map((rm) => (
                    <option key={rm} value={rm}>
                      {rm}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </section>
        )}

        {/* STEP 3: Description & Photos */}
        {step === 3 && (
          <section aria-labelledby="step-3-heading" className="space-y-4">
            <div>
              <h2 id="step-3-heading" className="text-lg font-semibold text-foreground">
                Step 3: Damage Details & Photos
              </h2>
              <p className="text-xs text-muted-foreground">
                Provide a clear description and optional photos (1 to 5 photos recommended).
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="desc-input" className="text-xs font-semibold text-foreground">
                  Description <span className="text-destructive">*</span>
                </label>
                <span className="text-[11px] text-muted-foreground">
                  {description.length} / 1000 chars (min 10)
                </span>
              </div>
              <Textarea
                id="desc-input"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what is damaged, specific fixture, hazard, or details to help staff locate it..."
                className="mt-1"
                maxLength={1000}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground">
                Urgency Level
              </label>
              <div className="mt-1.5 flex gap-2">
                {(["NORMAL", "HIGH", "CRITICAL"] as PriorityType[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setUrgency(p)}
                    className={`flex-1 rounded-lg border py-2 text-xs font-semibold uppercase transition-colors ${
                      urgency === p
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-card-foreground hover:bg-muted"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Photo Attachment Picker */}
            <div>
              <label className="text-xs font-semibold text-foreground">
                Attach Photos ({photos.length} / 5)
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {photos.map((src, i) => (
                  <div key={i} className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Damage preview ${i + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(i)}
                      className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                      aria-label={`Remove photo ${i + 1}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {photos.length < 5 && (
                  <button
                    type="button"
                    onClick={handlePhotoUploadSim}
                    className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary"
                  >
                    <Camera className="h-5 w-5" />
                    <span className="text-[10px] font-medium">+ Add Photo</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* STEP 4: Review and Submit */}
        {step === 4 && (
          <section aria-labelledby="step-4-heading" className="space-y-4">
            <div>
              <h2 id="step-4-heading" className="text-lg font-semibold text-foreground">
                Step 4: Review Your Report
              </h2>
              <p className="text-xs text-muted-foreground">
                Review all submitted details before dispatching to the facilities team.
              </p>
            </div>

            <Card className="border-border bg-card text-card-foreground">
              <CardContent className="space-y-3 pt-4 text-sm">
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-muted-foreground text-xs">Category:</span>
                  <span className="font-semibold text-foreground">{selectedCategory?.name}</span>
                </div>
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-muted-foreground text-xs">Priority:</span>
                  <PriorityBadge priority={urgency} />
                </div>
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-muted-foreground text-xs">Location:</span>
                  <span className="font-medium text-foreground text-right">
                    {building} <br />
                    <span className="text-xs text-muted-foreground">{floor} • {room}</span>
                  </span>
                </div>
                <div className="border-b border-border/50 pb-2">
                  <span className="text-muted-foreground text-xs block mb-1">Description:</span>
                  <p className="text-foreground text-xs leading-relaxed bg-muted/40 p-2.5 rounded-md">
                    {description}
                  </p>
                </div>
                {photos.length > 0 && (
                  <div>
                    <span className="text-muted-foreground text-xs block mb-1">
                      Attached Photos ({photos.length}):
                    </span>
                    <div className="flex gap-2">
                      {photos.map((src, idx) => (
                        <div key={idx} className="h-12 w-12 overflow-hidden rounded border border-border">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={src} alt="Thumbnail" className="h-full w-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        )}

        {/* Step Navigation Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
          {step > 1 ? (
            <Button
              variant="outline"
              onClick={() => setStep((step - 1) as 1 | 2 | 3 | 4)}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <Button onClick={handleNextStep} className="gap-1.5">
              <span>Next</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="gap-2 bg-primary text-primary-foreground font-semibold px-6"
            >
              {isSubmitting ? (
                <>
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  <span>Submitting...</span>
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
    </div>
  )
}
