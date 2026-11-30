"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import {
  MapPin,
  Building2,
  PlusCircle,
  Search,
  AlertTriangle,
  Flame,
  CheckCircle2,
  List,
  Map as MapIcon,
  Crosshair,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  RotateCcw,
  Layers,
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/EmptyState"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge } from "@/components/PriorityBadge"
import { AREA_TYPES, type AreaType } from "@/schemas/map"
import type { MapBuildingSummary, MapLocationItem } from "@/components/CampusLeafletMap"

const CampusLeafletMap = dynamic(() => import("@/components/CampusLeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full min-h-[380px] rounded-xl bg-muted animate-pulse flex items-center justify-center text-sm text-muted-foreground">
      Loading interactive campus map...
    </div>
  ),
})

interface MapReportItem {
  id: string
  ticketNo: string
  summary: string
  priority: "CRITICAL" | "HIGH" | "NORMAL" | "LOW"
  status: ReportStatusType
  createdAt: string
  dueAt: string | null
  resolvedAt: string | null
  category: { id: string; name: string }
  location: {
    id: string
    building: string
    floor: string
    room: string
    areaType: string | null
    latitude: number | null
    longitude: number | null
    coordinatesVerified: boolean
  }
  isOwnReport: boolean
  isAssignedToMe: boolean
  canOpenDetail: boolean
}

interface MapApiResponse {
  locations: MapLocationItem[]
  buildings: MapBuildingSummary[]
  reports: MapReportItem[]
  categories: { id: string; name: string }[]
  summary: {
    totalLocations: number
    verifiedLocations: number
    unverifiedLocations: number
    totalBuildings: number
    openReports: number
    criticalReports: number
    resolvedReports: number
    totalMatchingReports: number
  }
  canManageCoordinates: boolean
}

const AREA_TYPE_LABELS: Record<AreaType, string> = {
  BUILDING: "Building",
  FACILITY: "Facility / Utility",
  OUTDOOR: "Outdoor Area",
  PARKING: "Parking Lot",
  PATHWAY: "Pathway / Walkway",
  COMMON_AREA: "Common Area",
  ENTRANCE: "Building Entrance",
}

export default function CampusMapPage() {
  const [data, setData] = React.useState<MapApiResponse | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  // Filters
  const [query, setQuery] = React.useState("")
  const [debouncedQuery, setDebouncedQuery] = React.useState("")
  const [issueType, setIssueType] = React.useState<"ALL" | "OPEN" | "CRITICAL" | "RESOLVED">("ALL")
  const [buildingFilter, setBuildingFilter] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState("")
  const [priorityFilter, setPriorityFilter] = React.useState("")
  const [timeRange, setTimeRange] = React.useState<"all" | "24h" | "7d" | "30d" | "90d">("all")

  // UI view state
  const [mapMode, setMapMode] = React.useState<"pins" | "hotspots">("pins")
  const [mobileView, setMobileView] = React.useState<"map" | "list">("map")
  const [selectedLocationId, setSelectedLocationId] = React.useState<string | null>(null)
  const [selectedBuilding, setSelectedBuilding] = React.useState<string | null>(null)
  const [focusCoordinate, setFocusCoordinate] = React.useState<{
    lat: number
    lng: number
    zoom?: number
  } | null>(null)

  // Super Admin coordinate verification state
  const [showAdminPanel, setShowAdminPanel] = React.useState(false)
  const [editingLocationId, setEditingLocationId] = React.useState<string>("")
  const [coordLat, setCoordLat] = React.useState<string>("")
  const [coordLng, setCoordLng] = React.useState<string>("")
  const [coordAreaType, setCoordAreaType] = React.useState<AreaType>("BUILDING")
  const [placementMode, setPlacementMode] = React.useState(false)
  const [savingCoords, setSavingCoords] = React.useState(false)
  const [coordMessage, setCoordMessage] = React.useState<{ type: "ok" | "err"; text: string } | null>(
    null
  )
  const [geocodeQuery, setGeocodeQuery] = React.useState("")
  const [geocoding, setGeocoding] = React.useState(false)

  // Debounce text search
  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 250)
    return () => clearTimeout(timer)
  }, [query])

  const loadMapData = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (debouncedQuery) params.set("q", debouncedQuery)
      if (issueType !== "ALL") params.set("issueType", issueType)
      if (buildingFilter) params.set("building", buildingFilter)
      if (categoryFilter) params.set("categoryId", categoryFilter)
      if (priorityFilter) params.set("priority", priorityFilter)
      if (timeRange !== "all") params.set("timeRange", timeRange)

      const res = await fetch(`/api/v1/map?${params.toString()}`)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error?.message || "Unable to load campus map data.")
      }
      const json = (await res.json()) as MapApiResponse
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load campus map data.")
    } finally {
      setLoading(false)
    }
  }, [debouncedQuery, issueType, buildingFilter, categoryFilter, priorityFilter, timeRange])

  React.useEffect(() => {
    void loadMapData()
  }, [loadMapData])

  // Keep admin editor fields synced when choosing a location to verify
  const handleSelectAdminLocation = React.useCallback(
    (locId: string) => {
      setEditingLocationId(locId)
      setCoordMessage(null)
      const loc = data?.locations.find((l) => l.id === locId)
      if (loc) {
        setCoordLat(loc.latitude !== null ? String(loc.latitude) : "")
        setCoordLng(loc.longitude !== null ? String(loc.longitude) : "")
        setCoordAreaType((loc.areaType as AreaType) || "BUILDING")
        if (loc.latitude !== null && loc.longitude !== null) {
          setFocusCoordinate({ lat: loc.latitude, lng: loc.longitude, zoom: 18 })
        }
      }
    },
    [data]
  )

  const handlePickCoordinate = React.useCallback((lat: number, lng: number) => {
    setCoordLat(String(lat))
    setCoordLng(String(lng))
    setCoordMessage(null)
  }, [])

  const handleSaveCoordinates = async (verify: boolean) => {
    if (!editingLocationId) return
    const latNum = Number(coordLat)
    const lngNum = Number(coordLng)
    if (!coordLat || !coordLng || Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setCoordMessage({ type: "err", text: "Enter valid numeric latitude and longitude, or click on the map." })
      return
    }
    setSavingCoords(true)
    setCoordMessage(null)
    try {
      const res = await fetch(`/api/v1/locations/${editingLocationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: latNum,
          longitude: lngNum,
          areaType: coordAreaType,
          coordinatesVerified: verify,
        }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(body?.error?.message || "Failed to update coordinates.")
      }
      setPlacementMode(false)
      setCoordMessage({
        type: "ok",
        text: verify ? "Coordinates saved and verified." : "Coordinates saved as unverified draft.",
      })
      setFocusCoordinate({ lat: latNum, lng: lngNum, zoom: 18 })
      await loadMapData()
    } catch (err) {
      setCoordMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save coordinates.",
      })
    } finally {
      setSavingCoords(false)
    }
  }

  const handleClearCoordinates = async () => {
    if (!editingLocationId) return
    setSavingCoords(true)
    setCoordMessage(null)
    try {
      const res = await fetch(`/api/v1/locations/${editingLocationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: null,
          longitude: null,
          coordinatesVerified: false,
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error?.message || "Failed to clear coordinates.")
      }
      setCoordLat("")
      setCoordLng("")
      setPlacementMode(false)
      setCoordMessage({ type: "ok", text: "Coordinates cleared." })
      await loadMapData()
    } catch (err) {
      setCoordMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to clear coordinates.",
      })
    } finally {
      setSavingCoords(false)
    }
  }

  const handleGeocodeSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!geocodeQuery.trim()) return
    setGeocoding(true)
    setCoordMessage(null)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          geocodeQuery.trim()
        )}`
      )
      if (!res.ok) throw new Error("Location lookup failed.")
      const results = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>
      if (!results.length) {
        setCoordMessage({ type: "err", text: "No matching place found. Try a broader campus or city name." })
        return
      }
      const lat = Number(Number(results[0].lat).toFixed(6))
      const lng = Number(Number(results[0].lon).toFixed(6))
      setFocusCoordinate({ lat, lng, zoom: 17 })
      if (placementMode) {
        setCoordLat(String(lat))
        setCoordLng(String(lng))
      }
      setCoordMessage({ type: "ok", text: `Centered map on: ${results[0].display_name}` })
    } catch {
      setCoordMessage({ type: "err", text: "Could not reach OpenStreetMap search service." })
    } finally {
      setGeocoding(false)
    }
  }

  const resetFilters = () => {
    setQuery("")
    setDebouncedQuery("")
    setIssueType("ALL")
    setBuildingFilter("")
    setCategoryFilter("")
    setPriorityFilter("")
    setTimeRange("all")
    setSelectedLocationId(null)
    setSelectedBuilding(null)
  }

  const hasActiveFilters = Boolean(
    query || issueType !== "ALL" || buildingFilter || categoryFilter || priorityFilter || timeRange !== "all"
  )

  const selectedLocationObj = React.useMemo(
    () => data?.locations.find((l) => l.id === selectedLocationId) ?? null,
    [data, selectedLocationId]
  )

  const selectedBuildingObj = React.useMemo(() => {
    const name = selectedBuilding || selectedLocationObj?.building || null
    if (!name || !data) return null
    return data.buildings.find((b) => b.building === name) ?? null
  }, [data, selectedBuilding, selectedLocationObj])

  const detailReports = React.useMemo(() => {
    if (!data) return []
    if (selectedLocationId) {
      return data.reports.filter((r) => r.location.id === selectedLocationId)
    }
    if (selectedBuilding) {
      return data.reports.filter((r) => r.location.building === selectedBuilding)
    }
    return data.reports.slice(0, 12)
  }, [data, selectedLocationId, selectedBuilding])

  const pickedCoordinate = React.useMemo(() => {
    const lat = Number(coordLat)
    const lng = Number(coordLng)
    if (!coordLat || !coordLng || Number.isNaN(lat) || Number.isNaN(lng)) return null
    return { lat, lng }
  }, [coordLat, coordLng])

  const buildingNames = React.useMemo(
    () => Array.from(new Set(data?.locations.map((l) => l.building) ?? [])).sort(),
    [data]
  )

  const hotspotBuildings = React.useMemo(
    () =>
      [...(data?.buildings ?? [])]
        .filter((b) => b.openCount > 0 || b.criticalCount > 0)
        .sort((a, b) => b.criticalCount - a.criticalCount || b.openCount - a.openCount),
    [data]
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Campus Infrastructure & Issue Map"
        description="Explore verified campus facilities, active maintenance issues, and building hotspots in real time."
      >
        <div className="flex flex-wrap items-center gap-2">
          {data?.canManageCoordinates && (
            <Button
              type="button"
              variant={showAdminPanel ? "default" : "outline"}
              size="sm"
              className="gap-1.5"
              onClick={() => {
                setShowAdminPanel((v) => !v)
                if (showAdminPanel) setPlacementMode(false)
              }}
            >
              <Crosshair className="h-4 w-4" />
              <span>{showAdminPanel ? "Close Coordinate Manager" : "Manage Coordinates"}</span>
            </Button>
          )}
          <Button asChild size="sm" className="gap-1.5">
            <Link
              href={
                selectedLocationObj
                  ? `/report/new?locationId=${encodeURIComponent(selectedLocationObj.id)}`
                  : selectedBuilding
                    ? `/report/new?building=${encodeURIComponent(selectedBuilding)}`
                    : "/report/new"
              }
            >
              <PlusCircle className="h-4 w-4" />
              <span>Report Damage</span>
            </Link>
          </Button>
        </div>
      </PageHeader>

      {/* Summary KPI Strip */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Mapped Facilities</span>
              <MapPin className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-1 text-xl font-bold">
              {data.summary.verifiedLocations}
              <span className="text-xs font-normal text-muted-foreground">
                {" "}
                / {data.summary.totalLocations} verified
              </span>
            </div>
          </Card>
          <Card className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Active Issues</span>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-1 text-xl font-bold">{data.summary.openReports}</div>
          </Card>
          <Card className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Critical Hazards</span>
              <Flame className="h-4 w-4 text-rose-600" />
            </div>
            <div className="mt-1 text-xl font-bold text-rose-600">
              {data.summary.criticalReports}
            </div>
          </Card>
          <Card className="p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Resolved Issues</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1 text-xl font-bold text-emerald-700">
              {data.summary.resolvedReports}
            </div>
          </Card>
        </div>
      )}

      {/* Super Admin Coordinate Manager */}
      {data?.canManageCoordinates && showAdminPanel && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Administrator Coordinate Placement & Verification
            </CardTitle>
            <CardDescription>
              Select a campus location, jump to your campus on the map, and click &ldquo;Pick on Map&rdquo; to place and verify exact coordinates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleGeocodeSearch} className="flex flex-col sm:flex-row gap-2">
              <Input
                value={geocodeQuery}
                onChange={(e) => setGeocodeQuery(e.target.value)}
                placeholder="Search campus or city address on OpenStreetMap to center map..."
                aria-label="Search campus address"
                className="bg-background"
              />
              <Button type="submit" variant="outline" disabled={geocoding} className="shrink-0">
                {geocoding ? "Searching..." : "Center Map"}
              </Button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div className="md:col-span-2 space-y-1">
                <label htmlFor="admin-loc-select" className="text-xs font-medium">
                  Location ({data.summary.unverifiedLocations} unverified)
                </label>
                <Select
                  id="admin-loc-select"
                  value={editingLocationId}
                  onChange={(e) => handleSelectAdminLocation(e.target.value)}
                  className="bg-background"
                >
                  <option value="">Select a location...</option>
                  {data.locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.building} · {loc.floor} · {loc.room}{" "}
                      {loc.coordinatesVerified ? "(Verified)" : "(Unverified)"}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label htmlFor="admin-area-type" className="text-xs font-medium">
                  Area Type
                </label>
                <Select
                  id="admin-area-type"
                  value={coordAreaType}
                  onChange={(e) => setCoordAreaType(e.target.value as AreaType)}
                  className="bg-background"
                >
                  {AREA_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {AREA_TYPE_LABELS[t]}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Button
                  type="button"
                  variant={placementMode ? "default" : "outline"}
                  className="w-full gap-1.5"
                  disabled={!editingLocationId}
                  onClick={() => setPlacementMode((v) => !v)}
                >
                  <Crosshair className="h-4 w-4" />
                  <span>{placementMode ? "Clicking Map..." : "Pick on Map"}</span>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div className="space-y-1">
                <label htmlFor="coord-lat" className="text-xs font-medium">
                  Latitude
                </label>
                <Input
                  id="coord-lat"
                  value={coordLat}
                  onChange={(e) => setCoordLat(e.target.value)}
                  placeholder="e.g. 28.613939"
                  className="bg-background"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="coord-lng" className="text-xs font-medium">
                  Longitude
                </label>
                <Input
                  id="coord-lng"
                  value={coordLng}
                  onChange={(e) => setCoordLng(e.target.value)}
                  placeholder="e.g. 77.209021"
                  className="bg-background"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled={!editingLocationId || savingCoords}
                  onClick={() => void handleSaveCoordinates(true)}
                  className="gap-1.5"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{savingCoords ? "Saving..." : "Save & Verify"}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!editingLocationId || savingCoords}
                  onClick={() => void handleSaveCoordinates(false)}
                >
                  Save Draft
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={!editingLocationId || savingCoords}
                  onClick={() => void handleClearCoordinates()}
                >
                  Clear
                </Button>
              </div>
            </div>

            {coordMessage && (
              <p
                className={`text-xs font-medium ${
                  coordMessage.type === "ok" ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {coordMessage.text}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Filter Bar */}
      <Card className="p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search building, room, or ticket..."
              aria-label="Search campus map"
              className="pl-9"
            />
          </div>
          <Select
            value={issueType}
            onChange={(e) => setIssueType(e.target.value as typeof issueType)}
            aria-label="Filter by issue status"
          >
            <option value="ALL">All Issues</option>
            <option value="OPEN">Open / Active</option>
            <option value="CRITICAL">Critical Hazards</option>
            <option value="RESOLVED">Resolved / Closed</option>
          </Select>
          <Select
            value={buildingFilter}
            onChange={(e) => {
              setBuildingFilter(e.target.value)
              setSelectedLocationId(null)
              setSelectedBuilding(e.target.value || null)
            }}
            aria-label="Filter by building"
          >
            <option value="">All Buildings</option>
            {buildingNames.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </Select>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {data?.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <div className="flex gap-2">
            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
              className="flex-1"
            >
              <option value="">Any Priority</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="NORMAL">Normal</option>
              <option value="LOW">Low</option>
            </Select>
            <Select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as typeof timeRange)}
              aria-label="Filter by time range"
              className="flex-1"
            >
              <option value="all">All Time</option>
              <option value="24h">24h</option>
              <option value="7d">7 days</option>
              <option value="30d">30 days</option>
              <option value="90d">90 days</option>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t">
          {/* Legend & Map Layer Mode */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Critical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Active Issues
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" /> Resolved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-700" /> Verified Facility
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="gap-1 h-8">
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </Button>
            )}
            <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setMapMode("pins")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                  mapMode === "pins" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
                }`}
              >
                Facility Pins
              </button>
              <button
                type="button"
                onClick={() => setMapMode("hotspots")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                  mapMode === "hotspots" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Layers className="h-3 w-3" /> Hotspots
                </span>
              </button>
            </div>

            {/* Mobile Map / List Toggle */}
            <div className="inline-flex lg:hidden rounded-lg border bg-muted/40 p-0.5">
              <button
                type="button"
                onClick={() => setMobileView("map")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1 ${
                  mobileView === "map" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
                }`}
              >
                <MapIcon className="h-3 w-3" /> Map
              </button>
              <button
                type="button"
                onClick={() => setMobileView("list")}
                className={`px-2.5 py-1 text-xs font-medium rounded-md flex items-center gap-1 ${
                  mobileView === "list" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
                }`}
              >
                <List className="h-3 w-3" /> List
              </button>
            </div>
          </div>
        </div>
      </Card>

      {error ? (
        <Card className="p-6 border-rose-500/30 bg-rose-500/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-rose-700">{error}</p>
            <Button variant="outline" size="sm" onClick={() => void loadMapData()} className="gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </Button>
          </div>
        </Card>
      ) : loading && !data ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 h-[500px] rounded-xl bg-muted animate-pulse" />
          <div className="h-[500px] rounded-xl bg-muted animate-pulse" />
        </div>
      ) : data ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Interactive Map Canvas */}
          <div
            className={`lg:col-span-8 space-y-3 ${
              mobileView === "list" ? "hidden lg:block" : "block"
            }`}
          >
            {data.summary.verifiedLocations === 0 && !placementMode && (
              <Card className="p-3.5 border-amber-500/30 bg-amber-500/5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">No verified campus coordinates yet.</span>{" "}
                  {data.canManageCoordinates
                    ? "Open Manage Coordinates above to place and verify actual building and facility markers."
                    : "Facility pins will appear on the map once a Super Admin verifies campus building coordinates. You can still browse all buildings and issues in the synchronized directory."}
                </div>
              </Card>
            )}

            <div className="h-[420px] sm:h-[540px] w-full rounded-xl border shadow-sm overflow-hidden">
              <CampusLeafletMap
                locations={data.locations}
                buildings={data.buildings}
                viewMode={mapMode}
                selectedLocationId={selectedLocationId}
                selectedBuilding={selectedBuilding}
                placementMode={placementMode}
                pickedCoordinate={pickedCoordinate}
                focusCoordinate={focusCoordinate}
                onPickCoordinate={handlePickCoordinate}
                onSelectLocation={(locId) => {
                  setSelectedLocationId(locId)
                  setSelectedBuilding(null)
                }}
                onSelectBuilding={(b) => {
                  setSelectedBuilding(b)
                  setSelectedLocationId(null)
                }}
              />
            </div>

            {/* Maintenance Hotspots Bar */}
            {hotspotBuildings.length > 0 && (
              <Card className="p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-rose-600" />
                    Maintenance Hotspots
                  </h2>
                  <span className="text-[11px] text-muted-foreground">
                    Click a building to inspect
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {hotspotBuildings.slice(0, 6).map((b) => (
                    <button
                      key={b.building}
                      type="button"
                      onClick={() => {
                        setSelectedBuilding(b.building)
                        setSelectedLocationId(null)
                        if (b.centerLatitude !== null && b.centerLongitude !== null) {
                          setFocusCoordinate({
                            lat: b.centerLatitude,
                            lng: b.centerLongitude,
                            zoom: 17,
                          })
                        }
                      }}
                      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition hover:border-primary/50 ${
                        selectedBuilding === b.building
                          ? "border-primary bg-primary/10 font-medium"
                          : "bg-background"
                      }`}
                    >
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{b.building}</span>
                      {b.criticalCount > 0 && (
                        <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                          {b.criticalCount} critical
                        </Badge>
                      )}
                      <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                        {b.openCount} open
                      </Badge>
                    </button>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* Synchronized Side Panel / Mobile List & Detail Drawer */}
          <div
            className={`lg:col-span-4 space-y-4 ${
              mobileView === "map" ? "block" : "block"
            }`}
          >
            {/* Selected Location / Building Detail Card */}
            {(selectedLocationObj || selectedBuildingObj) && (
              <Card className="border-primary/30">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        {selectedLocationObj
                          ? `${selectedLocationObj.building} · ${selectedLocationObj.room}`
                          : selectedBuildingObj?.building}
                      </CardTitle>
                      <CardDescription>
                        {selectedLocationObj
                          ? `${selectedLocationObj.floor}${
                              selectedLocationObj.areaType
                                ? ` · ${AREA_TYPE_LABELS[selectedLocationObj.areaType as AreaType] || selectedLocationObj.areaType}`
                                : ""
                            }`
                          : `${selectedBuildingObj?.locationCount ?? 0} registered spaces (${
                              selectedBuildingObj?.verifiedCount ?? 0
                            } verified)`}
                      </CardDescription>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        setSelectedLocationId(null)
                        setSelectedBuilding(null)
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="outline">
                      Open: {selectedLocationObj?.openCount ?? selectedBuildingObj?.openCount ?? 0}
                    </Badge>
                    <Badge variant="outline" className="border-rose-500/40 text-rose-700">
                      Critical:{" "}
                      {selectedLocationObj?.criticalCount ?? selectedBuildingObj?.criticalCount ?? 0}
                    </Badge>
                    <Badge variant="outline" className="border-emerald-500/40 text-emerald-700">
                      Resolved:{" "}
                      {selectedLocationObj?.resolvedCount ?? selectedBuildingObj?.resolvedCount ?? 0}
                    </Badge>
                  </div>

                  <Button asChild size="sm" className="w-full gap-1.5">
                    <Link
                      href={
                        selectedLocationObj
                          ? `/report/new?locationId=${encodeURIComponent(selectedLocationObj.id)}`
                          : `/report/new?building=${encodeURIComponent(
                              selectedBuildingObj?.building || ""
                            )}`
                      }
                    >
                      <PlusCircle className="h-4 w-4" />
                      <span>Report Issue at This Location</span>
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Matching Issues Feed */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  {selectedLocationObj || selectedBuildingObj
                    ? "Issues at Selected Location"
                    : "Matching Campus Issues"}
                </CardTitle>
                <CardDescription className="text-xs">
                  Showing {detailReports.length} of {data.summary.totalMatchingReports} matching report(s)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 max-h-[340px] overflow-y-auto">
                {detailReports.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    No issues match the current filters for this selection.
                  </p>
                ) : (
                  detailReports.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-lg border p-2.5 text-xs space-y-1.5 hover:border-primary/40 transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-foreground">{r.ticketNo}</span>
                        <div className="flex items-center gap-1.5">
                          <PriorityBadge priority={r.priority} />
                          <StatusChip status={r.status} />
                        </div>
                      </div>
                      <p className="text-muted-foreground line-clamp-2">{r.summary}</p>
                      <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
                        <span>
                          {r.location.building} · {r.location.room} ({r.category.name})
                        </span>
                        {r.canOpenDetail ? (
                          <Link
                            href={`/reports/${r.id}`}
                            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                          >
                            <span>View</span>
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">Active campus ticket</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Accessible Synchronized Facility Directory */}
            <Card className={mobileView === "map" ? "hidden lg:block" : "block"}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Facility Directory</CardTitle>
                <CardDescription className="text-xs">
                  Accessible list of all {data.locations.length} active locations matching your filters.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[320px] overflow-y-auto">
                {data.locations.length === 0 ? (
                  <EmptyState
                    icon={MapPin}
                    title="No matching locations"
                    description="Adjust your search or filters to view campus facilities."
                  />
                ) : (
                  data.locations.map((loc) => (
                    <div
                      key={loc.id}
                      className={`rounded-lg border p-2.5 text-xs flex items-center justify-between gap-2 transition ${
                        selectedLocationId === loc.id ? "border-primary bg-primary/5" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLocationId(loc.id)
                          setSelectedBuilding(null)
                          if (loc.coordinatesVerified && loc.latitude !== null && loc.longitude !== null) {
                            setFocusCoordinate({ lat: loc.latitude, lng: loc.longitude, zoom: 18 })
                            setMobileView("map")
                          }
                        }}
                        className="text-left flex-1 min-w-0"
                      >
                        <div className="font-medium truncate">
                          {loc.building} · {loc.room}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {loc.floor} ·{" "}
                          {loc.coordinatesVerified ? "Verified coordinates" : "Coordinates pending"}
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {loc.openCount > 0 && (
                          <Badge variant="secondary" className="text-[10px]">
                            {loc.openCount} open
                          </Badge>
                        )}
                        <Link
                          href={`/report/new?locationId=${encodeURIComponent(loc.id)}`}
                          className="text-primary hover:underline font-medium"
                        >
                          Report
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  )
}
