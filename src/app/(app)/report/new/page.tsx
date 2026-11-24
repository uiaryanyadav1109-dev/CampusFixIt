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
  UploadCloud,
  X, 
  CheckCircle2, 
  ArrowLeft, 
  ArrowRight,
  AlertTriangle,
  ShieldAlert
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
  const [isDragging, setIsDragging] = React.useState(false)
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
        setFormError("Please select a damage category to proceed.")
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
        setFormError("Please provide a description of at least 10 characters.")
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
    }, 800)
  }

  if (submittedTicket) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center animate-in fade-in zoom-in-95 duration-200">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 shadow-xs">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="font-heading mt-6 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Report Submitted Successfully
        </h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
          Your report has been logged and assigned an institutional reference ticket for real-time tracking.
        </p>

        <Card className="my-8 border border-border bg-card shadow-card">
          <CardContent className="pt-6 pb-6">
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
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
          <Button asChild size="lg" className="w-full sm:w-auto font-semibold">
            <Link href="/my-reports">
              <span>View In My Reports</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              setSubmittedTicket(null)
              setStep(1)
              setSelectedCategory(null)
              setDescription("")
              setPhotos([])
            }}
            className="w-full sm:w-auto"
          >
            Submit Another Report
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <PageHeader
        title="Report Campus Damage"
        description="Submit property damage in under a minute so facilities and maintenance can dispatch repairs."
      />

      {/* 4-Step Progress Indicator */}
      <nav aria-label="Submission Progress" className="my-8">
        <ol className="grid grid-cols-4 gap-2">
          {[
            { num: 1, label: "Category" },
            { num: 2, label: "Location" },
            { num: 3, label: "Details" },
            { num: 4, label: "Review" },
          ].map((s) => {
            const isCurrent = step === s.num
            const isCompleted = step > s.num
            return (
              <li
                key={s.num}
                className="flex flex-col items-center gap-1.5"
                aria-current={isCurrent ? "step" : undefined}
              >
                <div
                  className={`h-1.5 w-full rounded-full transition-colors ${
                    isCurrent
                      ? "bg-primary"
                      : isCompleted
                      ? "bg-primary/50"
                      : "bg-muted"
                  }`}
                />
                <span
                  className={`text-[11px] font-semibold transition-colors ${
                    isCurrent
                      ? "text-primary"
                      : isCompleted
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {s.num}. {s.label}
                </span>
              </li>
            )
          })}
        </ol>
      </nav>

      {formError && (
        <div className="mb-6 flex items-center gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive animate-in fade-in" role="alert">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* STEP 1: Damage Category */}
      {step === 1 && (
        <section aria-labelledby="step-1-heading" className="space-y-4 animate-in fade-in duration-150">
          <div>
            <h2 id="step-1-heading" className="font-heading text-lg font-bold text-foreground">
              Step 1: Select Damage Category
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Select the primary classification that matches the infrastructure issue.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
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
                  className={`group relative flex flex-col items-center justify-between overflow-hidden rounded-xl border text-center transition-all duration-150 select-none ${
                    isSelected
                      ? "border-primary bg-primary/5 text-primary ring-2 ring-primary ring-offset-2 ring-offset-background shadow-xs"
                      : "border-border bg-card text-card-foreground hover:border-primary/40 hover:bg-muted/30 shadow-2xs"
                  }`}
                  aria-pressed={isSelected}
                >
                  {cat.imageSrc ? (
                    <div className="relative h-20 w-full overflow-hidden bg-muted">
                      <Image
                        src={cat.imageSrc}
                        alt={`${cat.name} category`}
                        fill
                        sizes="(max-width: 640px) 50vw, 25vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                      <div className="absolute top-2 right-2 rounded-md bg-black/60 p-1 text-white shadow-xs backdrop-blur-2xs">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-20 w-full items-center justify-center bg-muted/40 text-muted-foreground">
                      <Icon className="h-6 w-6" />
                    </div>
                  )}
                  <div className="p-2.5 w-full flex items-center justify-center gap-1.5">
                    {isSelected && <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />}
                    <span className="text-xs font-semibold text-foreground line-clamp-1">{cat.name}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* STEP 2: Location */}
      {step === 2 && (
        <section aria-labelledby="step-2-heading" className="space-y-4 animate-in fade-in duration-150">
          <div>
            <h2 id="step-2-heading" className="font-heading text-lg font-bold text-foreground">
              Step 2: Location of Damage
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Specify the campus facility, floor level, and room where repairs are needed.
            </p>
          </div>

          <div className="space-y-4 pt-1">
            <div>
              <label htmlFor="building-select" className="text-xs font-semibold text-foreground block mb-1">
                Campus Facility / Building <span className="text-destructive">*</span>
              </label>
              <Select
                id="building-select"
                value={building}
                onChange={(e) => handleBuildingChange(e.target.value)}
                className="w-full"
              >
                <option value="">-- Choose Campus Facility --</option>
                {MOCK_LOCATIONS.map((loc) => (
                  <option key={loc.building} value={loc.building}>
                    {loc.building}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label htmlFor="floor-select" className="text-xs font-semibold text-foreground block mb-1">
                Floor Level <span className="text-destructive">*</span>
              </label>
              <Select
                id="floor-select"
                value={floor}
                onChange={(e) => {
                  setFloor(e.target.value)
                  setRoom("")
                }}
                disabled={!building}
                className="w-full"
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
              <label htmlFor="room-select" className="text-xs font-semibold text-foreground block mb-1">
                Room / Area Identifier <span className="text-destructive">*</span>
              </label>
              <Select
                id="room-select"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                disabled={!floor}
                className="w-full"
              >
                <option value="">-- Select Specific Room / Corridor --</option>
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

      {/* STEP 3: Details & Photos */}
      {step === 3 && (
        <section aria-labelledby="step-3-heading" className="space-y-5 animate-in fade-in duration-150">
          <div>
            <h2 id="step-3-heading" className="font-heading text-lg font-bold text-foreground">
              Step 3: Details & Photographs
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Describe the problem and attach supporting damage evidence.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="desc-input" className="text-xs font-semibold text-foreground">
                Damage Description <span className="text-destructive">*</span>
              </label>
              <span className="text-[11px] text-muted-foreground font-mono">
                {description.length}/1000 chars (min 10)
              </span>
            </div>
            <Textarea
              id="desc-input"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide exact details: e.g. broken latch on south window, tap leaking near washbasin 2, faulty projector HDMI connector..."
              className="resize-none"
              maxLength={1000}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1.5">
              Urgency Priority
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["NORMAL", "HIGH", "CRITICAL"] as PriorityType[]).map((p) => {
                const isSelected = urgency === p
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setUrgency(p)}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold uppercase transition-all duration-150 flex items-center justify-center gap-1.5 ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    <span>{p}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Section 7 File Upload Area */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-foreground">
                Damage Evidence Photos ({photos.length}/5)
              </label>
              <span className="text-[11px] text-muted-foreground">
                Max 5 MB each • JPEG, PNG, WebP
              </span>
            </div>

            {/* Drag & Drop Box */}
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setIsDragging(false)
                handlePhotoUploadSim()
              }}
              onClick={handlePhotoUploadSim}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-150 ${
                isDragging
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/50 hover:bg-muted/40 bg-muted/10"
              }`}
            >
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary mb-2 shadow-2xs">
                <UploadCloud className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-foreground">
                Click to attach photo or drag & drop
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Up to 5 images • EXIF data stripped automatically
              </p>
            </div>

            {/* Privacy notice banner */}
            <div className="mt-2 flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground border border-border/50">
              <ShieldAlert className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Privacy rule: Do not photograph identifiable faces or personal belongings.</span>
            </div>

            {/* Thumbnail Preview Grid with Remove Action */}
            {photos.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {photos.map((src, i) => (
                  <div key={i} className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted shadow-2xs group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Damage preview ${i + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRemovePhoto(i)
                      }}
                      className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-destructive transition-colors shadow-xs"
                      aria-label={`Remove photo ${i + 1}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                    <div className="absolute bottom-1 left-1.5 rounded bg-black/60 px-1 py-0.5 text-[9px] font-mono text-white">
                      #{i + 1}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* STEP 4: Review */}
      {step === 4 && (
        <section aria-labelledby="step-4-heading" className="space-y-4 animate-in fade-in duration-150">
          <div>
            <h2 id="step-4-heading" className="font-heading text-lg font-bold text-foreground">
              Step 4: Review Your Report
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Review all submitted details before dispatching to maintenance.
            </p>
          </div>

          <Card className="border border-border bg-card shadow-card">
            <CardContent className="space-y-3 pt-5 text-xs">
              <div className="flex justify-between items-center border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground">Category:</span>
                <span className="font-semibold text-foreground">{selectedCategory?.name}</span>
              </div>
              <div className="flex justify-between items-center border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground">Urgency Priority:</span>
                <PriorityBadge priority={urgency} />
              </div>
              <div className="flex justify-between items-start border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground">Location:</span>
                <div className="text-right">
                  <span className="font-semibold text-foreground">{building}</span>
                  <p className="text-muted-foreground">{floor} • {room}</p>
                </div>
              </div>
              <div className="border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground block mb-1">Description:</span>
                <p className="text-foreground leading-relaxed bg-muted/40 p-3 rounded-lg border border-border/50">
                  {description}
                </p>
              </div>
              {photos.length > 0 && (
                <div>
                  <span className="text-muted-foreground block mb-1.5">
                    Attached Photographs ({photos.length}):
                  </span>
                  <div className="flex gap-2">
                    {photos.map((src, i) => (
                      <div key={i} className="h-12 w-12 rounded-lg border border-border overflow-hidden bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="Evidence thumbnail" className="h-full w-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      {/* Stepper Navigation Buttons */}
      <div className="mt-8 flex items-center justify-between border-t border-border pt-4">
        {step > 1 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Button>
        ) : (
          <Button asChild variant="ghost" size="sm">
            <Link href="/" className="gap-1.5 text-muted-foreground">
              <ArrowLeft className="h-4 w-4" />
              <span>Cancel</span>
            </Link>
          </Button>
        )}

        {step < 4 ? (
          <Button
            type="button"
            size="sm"
            onClick={handleNextStep}
            className="gap-1.5 font-semibold"
          >
            <span>Continue</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="gap-1.5 font-semibold shadow-xs"
          >
            {isSubmitting ? (
              <>
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                <span>Dispatching Ticket...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Confirm & Submit Report</span>
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  )
}
