"use client"

import * as React from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

export interface MapLocationItem {
  id: string
  building: string
  floor: string
  room: string
  areaType: string | null
  latitude: number | null
  longitude: number | null
  coordinatesVerified: boolean
  verifiedAt: string | null
  openCount: number
  criticalCount: number
  resolvedCount: number
  totalCount: number
}

export interface MapBuildingSummary {
  building: string
  locationCount: number
  verifiedCount: number
  unverifiedCount: number
  centerLatitude: number | null
  centerLongitude: number | null
  openCount: number
  criticalCount: number
  resolvedCount: number
  totalCount: number
}

interface CampusLeafletMapProps {
  locations: MapLocationItem[]
  buildings: MapBuildingSummary[]
  viewMode: "pins" | "hotspots"
  selectedLocationId: string | null
  selectedBuilding: string | null
  placementMode: boolean
  pickedCoordinate: { lat: number; lng: number } | null
  onSelectLocation: (locationId: string) => void
  onSelectBuilding: (building: string) => void
  onPickCoordinate: (lat: number, lng: number) => void
  focusCoordinate?: { lat: number; lng: number; zoom?: number } | null
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function createPinIcon(options: {
  bg: string
  border: string
  label: string
  selected: boolean
  critical: boolean
}): L.DivIcon {
  const size = options.selected ? 40 : 34
  const ring = options.selected
    ? "box-shadow: 0 0 0 4px rgba(21,128,61,0.35), 0 6px 14px rgba(0,0,0,0.28);"
    : "box-shadow: 0 3px 8px rgba(0,0,0,0.24);"
  const pulse = options.critical
    ? "outline: 2px solid rgba(220,38,38,0.45); outline-offset: 2px;"
    : ""

  return L.divIcon({
    className: "campus-map-div-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${options.bg};
      border:2.5px solid ${options.border};
      color:#ffffff;
      font-weight:700;
      font-size:12px;
      display:flex;
      align-items:center;
      justify-content:center;
      cursor:pointer;
      ${ring}
      ${pulse}
    ">${escapeHtml(options.label)}</div>`,
  })
}

export default function CampusLeafletMap({
  locations,
  buildings,
  viewMode,
  selectedLocationId,
  selectedBuilding,
  placementMode,
  pickedCoordinate,
  onSelectLocation,
  onSelectBuilding,
  onPickCoordinate,
  focusCoordinate,
}: CampusLeafletMapProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const mapRef = React.useRef<L.Map | null>(null)
  const layerGroupRef = React.useRef<L.LayerGroup | null>(null)
  const pickerMarkerRef = React.useRef<L.Marker | null>(null)
  const hasAutoFittedRef = React.useRef(false)

  const onSelectLocationRef = React.useRef(onSelectLocation)
  const onSelectBuildingRef = React.useRef(onSelectBuilding)
  const onPickCoordinateRef = React.useRef(onPickCoordinate)
  const placementModeRef = React.useRef(placementMode)

  React.useEffect(() => {
    onSelectLocationRef.current = onSelectLocation
    onSelectBuildingRef.current = onSelectBuilding
    onPickCoordinateRef.current = onPickCoordinate
    placementModeRef.current = placementMode
  }, [onSelectLocation, onSelectBuilding, onPickCoordinate, placementMode])

  // Initialize Leaflet map once on mount
  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [20, 0],
      zoom: 2,
      minZoom: 2,
      maxZoom: 19,
      zoomControl: true,
    })

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map)

    const layerGroup = L.layerGroup().addTo(map)
    mapRef.current = map
    layerGroupRef.current = layerGroup

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (placementModeRef.current) {
        onPickCoordinateRef.current(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        )
      }
    })

    return () => {
      map.remove()
      mapRef.current = null
      layerGroupRef.current = null
      pickerMarkerRef.current = null
      hasAutoFittedRef.current = false
    }
  }, [])

  // Update cursor style during admin coordinate placement
  React.useEffect(() => {
    if (!containerRef.current) return
    containerRef.current.style.cursor = placementMode ? "crosshair" : ""
  }, [placementMode])

  // Pan/zoom when focusCoordinate changes (e.g. from geocoder search or selecting a building)
  React.useEffect(() => {
    const map = mapRef.current
    if (!map || !focusCoordinate) return
    map.setView([focusCoordinate.lat, focusCoordinate.lng], focusCoordinate.zoom ?? 17, {
      animate: true,
    })
  }, [focusCoordinate])

  // Render picked coordinate marker for admin placement mode
  React.useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove()
      pickerMarkerRef.current = null
    }

    if (placementMode && pickedCoordinate) {
      const icon = createPinIcon({
        bg: "#2563eb",
        border: "#ffffff",
        label: "+",
        selected: true,
        critical: false,
      })
      pickerMarkerRef.current = L.marker([pickedCoordinate.lat, pickedCoordinate.lng], {
        icon,
        zIndexOffset: 1000,
      })
        .bindTooltip(
          `Selected point: ${pickedCoordinate.lat.toFixed(5)}, ${pickedCoordinate.lng.toFixed(5)}`,
          { direction: "top" }
        )
        .addTo(map)
    }
  }, [placementMode, pickedCoordinate])

  // Render verified location pins or building hotspot circles
  React.useEffect(() => {
    const map = mapRef.current
    const layerGroup = layerGroupRef.current
    if (!map || !layerGroup) return

    layerGroup.clearLayers()

    const bounds: L.LatLngExpression[] = []

    if (viewMode === "hotspots") {
      for (const b of buildings) {
        if (b.centerLatitude === null || b.centerLongitude === null) continue
        bounds.push([b.centerLatitude, b.centerLongitude])

        const isCritical = b.criticalCount > 0
        const hasOpen = b.openCount > 0
        const color = isCritical ? "#dc2626" : hasOpen ? "#d97706" : "#15803d"
        const radius = Math.min(34, Math.max(14, 12 + b.openCount * 3 + b.criticalCount * 4))
        const isSelected = selectedBuilding === b.building

        const circle = L.circleMarker([b.centerLatitude, b.centerLongitude], {
          radius,
          color: isSelected ? "#0f172a" : color,
          weight: isSelected ? 3 : 2,
          fillColor: color,
          fillOpacity: isCritical ? 0.55 : hasOpen ? 0.42 : 0.28,
        })

        circle.bindTooltip(
          `<div style="font-size:12px;line-height:1.4">
            <strong>${escapeHtml(b.building)}</strong><br/>
            Open: ${b.openCount} &middot; Critical: ${b.criticalCount} &middot; Resolved: ${b.resolvedCount}
          </div>`,
          { direction: "top" }
        )

        circle.on("click", () => {
          if (!placementModeRef.current) {
            onSelectBuildingRef.current(b.building)
          }
        })

        circle.addTo(layerGroup)
      }
    } else {
      // Group verified locations sharing exact coordinates so markers never stack unreadably
      const coordGroups = new Map<string, MapLocationItem[]>()
      for (const loc of locations) {
        if (!loc.coordinatesVerified || loc.latitude === null || loc.longitude === null) continue
        const key = `${loc.latitude.toFixed(6)},${loc.longitude.toFixed(6)}`
        const list = coordGroups.get(key) ?? []
        list.push(loc)
        coordGroups.set(key, list)
      }

      for (const group of coordGroups.values()) {
        const primary = group[0]
        const lat = primary.latitude!
        const lng = primary.longitude!
        bounds.push([lat, lng])

        const totalOpen = group.reduce((acc, l) => acc + l.openCount, 0)
        const totalCritical = group.reduce((acc, l) => acc + l.criticalCount, 0)
        const totalResolved = group.reduce((acc, l) => acc + l.resolvedCount, 0)
        const isSelected = group.some((l) => l.id === selectedLocationId)

        const bg =
          totalCritical > 0
            ? "#dc2626"
            : totalOpen > 0
              ? "#d97706"
              : totalResolved > 0
                ? "#15803d"
                : "#0f766e"

        const label =
          totalOpen > 0
            ? String(totalOpen)
            : group.length > 1
              ? `${group.length}`
              : "✓"

        const marker = L.marker([lat, lng], {
          icon: createPinIcon({
            bg,
            border: "#ffffff",
            label,
            selected: isSelected,
            critical: totalCritical > 0,
          }),
        })

        const tooltipTitle =
          group.length === 1
            ? `${primary.building} · ${primary.floor} · ${primary.room}`
            : `${primary.building} (${group.length} mapped spaces)`

        marker.bindTooltip(
          `<div style="font-size:12px;line-height:1.4">
            <strong>${escapeHtml(tooltipTitle)}</strong><br/>
            ${totalCritical > 0 ? `<span style="color:#dc2626;font-weight:600">${totalCritical} critical</span> &middot; ` : ""}
            Open: ${totalOpen} &middot; Resolved: ${totalResolved}
          </div>`,
          { direction: "top" }
        )

        marker.on("click", () => {
          if (!placementModeRef.current) {
            onSelectLocationRef.current(primary.id)
          }
        })

        marker.addTo(layerGroup)
      }
    }

    if (bounds.length > 0 && !hasAutoFittedRef.current) {
      hasAutoFittedRef.current = true
      if (bounds.length === 1) {
        map.setView(bounds[0], 17)
      } else {
        map.fitBounds(L.latLngBounds(bounds), { padding: [48, 48], maxZoom: 18 })
      }
    }
  }, [locations, buildings, viewMode, selectedLocationId, selectedBuilding])

  return (
    <div
      ref={containerRef}
      className="h-full w-full rounded-xl overflow-hidden bg-muted/40"
      aria-label="Interactive Campus Map"
    />
  )
}
