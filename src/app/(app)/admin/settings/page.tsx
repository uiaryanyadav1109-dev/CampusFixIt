"use client"

import * as React from "react"
import {
  Building2,
  Tag,
  MapPin,
  Users,
  Plus,
  Search,
  X,
  RotateCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  UserPlus,
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { PriorityBadge, type PriorityType } from "@/components/PriorityBadge"

type SettingsTab = "departments" | "categories" | "locations" | "users"

interface DepartmentItem {
  id: string
  name: string
  isActive: boolean
  _count?: { users: number; categories: number; reports: number }
}

interface CategoryItem {
  id: string
  name: string
  defaultPriority: PriorityType
  defaultDepartmentId: string | null
  defaultDepartment?: { id: string; name: string } | null
  isActive: boolean
  _count?: { reports: number }
}

interface LocationItem {
  id: string
  building: string
  floor: string
  room: string
  isActive: boolean
  _count?: { reports: number }
}

interface UserItem {
  id: string
  name: string
  email: string
  campusId?: string | null
  role: "REPORTER" | "STAFF" | "ADMIN" | "SUPER_ADMIN"
  isActive: boolean
  department?: { id: string; name: string } | null
}

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = React.useState<SettingsTab>("departments")
  const [searchQuery, setSearchQuery] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [toastMessage, setToastMessage] = React.useState<string | null>(null)

  // Real Database Records
  const [departments, setDepartments] = React.useState<DepartmentItem[]>([])
  const [categories, setCategories] = React.useState<CategoryItem[]>([])
  const [locations, setLocations] = React.useState<LocationItem[]>([])
  const [users, setUsers] = React.useState<UserItem[]>([])

  // Create Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false)
  const [submittingCreate, setSubmittingCreate] = React.useState(false)

  // Form Fields
  const [newDeptName, setNewDeptName] = React.useState("")
  const [newCatName, setNewCatName] = React.useState("")
  const [newCatPriority, setNewCatPriority] = React.useState<PriorityType>("NORMAL")
  const [newCatDeptId, setNewCatDeptId] = React.useState("")

  const [newLocBuilding, setNewLocBuilding] = React.useState("")
  const [newLocFloor, setNewLocFloor] = React.useState("")
  const [newLocRoom, setNewLocRoom] = React.useState("")

  const [newUserName, setNewUserName] = React.useState("")
  const [newUserEmail, setNewUserEmail] = React.useState("")
  const [newUserRole, setNewUserRole] = React.useState<"REPORTER" | "STAFF" | "ADMIN" | "SUPER_ADMIN">("STAFF")
  const [newUserDeptId, setNewUserDeptId] = React.useState("")
  const [newUserCampusId, setNewUserCampusId] = React.useState("")

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 4000)
  }

  // Fetch all master data in parallel
  const fetchAllData = React.useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const [deptRes, catRes, locRes, userRes] = await Promise.all([
        fetch("/api/v1/departments"),
        fetch("/api/v1/categories"),
        fetch("/api/v1/locations"),
        fetch("/api/v1/users?pageSize=100"),
      ])

      if (deptRes.ok) {
        const d = await deptRes.json()
        setDepartments(d.items || [])
      }
      if (catRes.ok) {
        const c = await catRes.json()
        setCategories(c.items || [])
      }
      if (locRes.ok) {
        const l = await locRes.json()
        setLocations(l.items || [])
      }
      if (userRes.ok) {
        const u = await userRes.json()
        setUsers(u.items || [])
      }
    } catch (err: any) {
      console.error("Master data fetch error:", err)
      setError(err.message || "Failed to load master data.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  React.useEffect(() => {
    fetchAllData()
  }, [fetchAllData])

  // Create Form Handler
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittingCreate(true)

    try {
      if (activeTab === "departments") {
        if (!newDeptName.trim()) return
        const res = await fetch("/api/v1/departments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newDeptName.trim() }),
        })
        if (!res.ok) {
          const errJson = await res.json()
          throw new Error(errJson.error?.message || "Failed to create department")
        }
        showToast("Department created successfully.")
        setNewDeptName("")
      } else if (activeTab === "categories") {
        if (!newCatName.trim()) return
        const res = await fetch("/api/v1/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newCatName.trim(),
            defaultPriority: newCatPriority,
            defaultDepartmentId: newCatDeptId || null,
          }),
        })
        if (!res.ok) {
          const errJson = await res.json()
          throw new Error(errJson.error?.message || "Failed to create category")
        }
        showToast("Category created successfully.")
        setNewCatName("")
      } else if (activeTab === "locations") {
        if (!newLocBuilding.trim() || !newLocRoom.trim()) return
        const res = await fetch("/api/v1/locations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            building: newLocBuilding.trim(),
            floor: newLocFloor.trim() || "Ground Floor",
            room: newLocRoom.trim(),
          }),
        })
        if (!res.ok) {
          const errJson = await res.json()
          throw new Error(errJson.error?.message || "Failed to create location")
        }
        showToast("Location created successfully.")
        setNewLocBuilding("")
        setNewLocFloor("")
        setNewLocRoom("")
      } else if (activeTab === "users") {
        if (!newUserName.trim() || !newUserEmail.trim()) return
        const res = await fetch("/api/v1/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newUserName.trim(),
            email: newUserEmail.trim(),
            role: newUserRole,
            departmentId: newUserDeptId || null,
            campusId: newUserCampusId.trim() || null,
          }),
        })
        if (!res.ok) {
          const errJson = await res.json()
          throw new Error(errJson.error?.message || "Failed to create user")
        }
        showToast("User created successfully.")
        setNewUserName("")
        setNewUserEmail("")
        setNewUserCampusId("")
      }

      setIsCreateModalOpen(false)
      fetchAllData()
    } catch (err: any) {
      showToast(err.message || "Failed creating item.")
    } finally {
      setSubmittingCreate(false)
    }
  }

  // Delete Action with Referential Integrity
  const handleDelete = async (type: SettingsTab, id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}? This action cannot be undone.`)) {
      return
    }

    try {
      const res = await fetch(`/api/v1/${type}/${id}`, {
        method: "DELETE",
      })

      if (!res.ok) {
        const errJson = await res.json()
        throw new Error(errJson.error?.message || "Failed to delete item")
      }

      showToast(`${name} deleted successfully.`)
      fetchAllData()
    } catch (err: any) {
      showToast(err.message || "Error deleting record.")
    }
  }

  // Filtered views
  const q = searchQuery.toLowerCase()

  const filteredDepts = departments.filter((d) => d.name.toLowerCase().includes(q))
  const filteredCats = categories.filter((c) => c.name.toLowerCase().includes(q))
  const filteredLocs = locations.filter(
    (l) =>
      l.building.toLowerCase().includes(q) ||
      l.room.toLowerCase().includes(q) ||
      l.floor.toLowerCase().includes(q)
  )
  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.campusId && u.campusId.toLowerCase().includes(q))
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <PageHeader
        title="Master Data & Platform Settings"
        description="Configure campus infrastructure, maintenance categories, physical locations, and user roles."
      >
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setRefreshing(true)
              fetchAllData()
            }}
            disabled={loading || refreshing}
            className="h-9 gap-1.5 text-xs font-medium"
          >
            <RotateCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="h-9 gap-1.5 font-semibold text-xs shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>
              Add{" "}
              {activeTab === "departments"
                ? "Department"
                : activeTab === "categories"
                ? "Category"
                : activeTab === "locations"
                ? "Location"
                : "User / Staff"}
            </span>
          </Button>
        </div>
      </PageHeader>

      {/* Settings Navigation Tabs */}
      <div className="flex border-b border-border text-xs font-medium" role="tablist">
        {[
          { id: "departments", label: "Departments", icon: Building2, count: departments.length },
          { id: "categories", label: "Issue Categories", icon: Tag, count: categories.length },
          { id: "locations", label: "Campus Locations", icon: MapPin, count: locations.length },
          { id: "users", label: "Users & Staff", icon: Users, count: users.length },
        ].map((tab) => {
          const Icon = tab.icon
          const isSelected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveTab(tab.id as SettingsTab)
                setSearchQuery("")
              }}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors select-none ${
                isSelected
                  ? "border-primary text-primary font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                {loading ? "…" : tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder={`Search ${activeTab}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-9 text-xs"
            aria-label={`Search ${activeTab}`}
          />
        </div>
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="rounded-md bg-foreground text-background px-4 py-2.5 text-xs font-medium shadow-md">
          {toastMessage}
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive flex items-center justify-between">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={fetchAllData} className="h-7 text-xs">
            Retry
          </Button>
        </div>
      )}

      {/* Table Content */}
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
        {activeTab === "departments" && (
          <table className="w-full text-left text-sm" aria-label="Departments list">
            <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Department Name</th>
                <th scope="col" className="px-4 py-3">Assigned Staff</th>
                <th scope="col" className="px-4 py-3">Categories</th>
                <th scope="col" className="px-4 py-3">Active Reports</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredDepts.map((d) => (
                <tr key={d.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3.5 font-medium text-foreground text-xs sm:text-sm">
                    {d.name}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {d._count?.users ?? 0} staff members
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {d._count?.categories ?? 0} categories
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {d._count?.reports ?? 0} tickets
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete("departments", d.id, d.name)}
                      className="h-8 text-xs text-destructive hover:bg-destructive/10"
                      title="Delete department"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
              {filteredDepts.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                    No departments found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {activeTab === "categories" && (
          <table className="w-full text-left text-sm" aria-label="Categories list">
            <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Category Name</th>
                <th scope="col" className="px-4 py-3">Default Department</th>
                <th scope="col" className="px-3 py-3">Default Priority</th>
                <th scope="col" className="px-4 py-3">Total Reports</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredCats.map((c) => (
                <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3.5 font-medium text-foreground text-xs sm:text-sm">
                    {c.name}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {c.defaultDepartment?.name || "General Maintenance"}
                  </td>
                  <td className="px-3 py-3.5">
                    <PriorityBadge priority={c.defaultPriority} size="sm" />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {c._count?.reports ?? 0} tickets
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete("categories", c.id, c.name)}
                      className="h-8 text-xs text-destructive hover:bg-destructive/10"
                      title="Delete category"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
              {filteredCats.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                    No categories found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {activeTab === "locations" && (
          <table className="w-full text-left text-sm" aria-label="Locations list">
            <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Building</th>
                <th scope="col" className="px-4 py-3">Floor</th>
                <th scope="col" className="px-4 py-3">Room / Facility</th>
                <th scope="col" className="px-4 py-3">Report History</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredLocs.map((l) => (
                <tr key={l.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3.5 font-medium text-foreground text-xs sm:text-sm">
                    {l.building}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">{l.floor}</td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground font-mono">{l.room}</td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {l._count?.reports ?? 0} reports recorded
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete("locations", l.id, `${l.building} ${l.room}`)}
                      className="h-8 text-xs text-destructive hover:bg-destructive/10"
                      title="Delete location"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
              {filteredLocs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                    No locations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {activeTab === "users" && (
          <table className="w-full text-left text-sm" aria-label="Users and staff list">
            <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Full Name</th>
                <th scope="col" className="px-4 py-3">Email Address</th>
                <th scope="col" className="px-4 py-3">Campus ID</th>
                <th scope="col" className="px-3 py-3">Role</th>
                <th scope="col" className="px-4 py-3">Department</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3.5 font-medium text-foreground text-xs sm:text-sm">
                    {u.name}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground font-mono">{u.email}</td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground font-mono">
                    {u.campusId || "—"}
                  </td>
                  <td className="px-3 py-3.5">
                    <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {u.department?.name || "Unassigned"}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete("users", u.id, u.name)}
                      className="h-8 text-xs text-destructive hover:bg-destructive/10"
                      title="Delete user"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Creation Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border/80 pb-3">
              <h2 className="text-base font-semibold text-foreground">
                Add New{" "}
                {activeTab === "departments"
                  ? "Department"
                  : activeTab === "categories"
                  ? "Category"
                  : activeTab === "locations"
                  ? "Location"
                  : "User / Staff"}
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsCreateModalOpen(false)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              {activeTab === "departments" && (
                <div>
                  <label className="block font-medium text-foreground mb-1">
                    Department Name <span className="text-destructive">*</span>
                  </label>
                  <Input
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    placeholder="e.g. Mechanical & HVAC Services"
                    required
                  />
                </div>
              )}

              {activeTab === "categories" && (
                <>
                  <div>
                    <label className="block font-medium text-foreground mb-1">
                      Category Name <span className="text-destructive">*</span>
                    </label>
                    <Input
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="e.g. Elevator & Lift Maintenance"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">Default Priority</label>
                    <select
                      value={newCatPriority}
                      onChange={(e) => setNewCatPriority(e.target.value as PriorityType)}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                    >
                      <option value="LOW">LOW</option>
                      <option value="NORMAL">NORMAL</option>
                      <option value="HIGH">HIGH</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">Assigned Department</label>
                    <select
                      value={newCatDeptId}
                      onChange={(e) => setNewCatDeptId(e.target.value)}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                    >
                      <option value="">None / General</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {activeTab === "locations" && (
                <>
                  <div>
                    <label className="block font-medium text-foreground mb-1">
                      Building <span className="text-destructive">*</span>
                    </label>
                    <Input
                      value={newLocBuilding}
                      onChange={(e) => setNewLocBuilding(e.target.value)}
                      placeholder="e.g. Engineering Block C"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">Floor</label>
                    <Input
                      value={newLocFloor}
                      onChange={(e) => setNewLocFloor(e.target.value)}
                      placeholder="e.g. Second Floor"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">
                      Room / Lab <span className="text-destructive">*</span>
                    </label>
                    <Input
                      value={newLocRoom}
                      onChange={(e) => setNewLocRoom(e.target.value)}
                      placeholder="e.g. C-204 (Robotics Lab)"
                      required
                    />
                  </div>
                </>
              )}

              {activeTab === "users" && (
                <>
                  <div>
                    <label className="block font-medium text-foreground mb-1">
                      Full Name <span className="text-destructive">*</span>
                    </label>
                    <Input
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="e.g. Suresh Nair"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">
                      Email Address <span className="text-destructive">*</span>
                    </label>
                    <Input
                      type="email"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="e.g. suresh.nair@campus.edu"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">Role</label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as any)}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                    >
                      <option value="STAFF">STAFF (Maintenance Technician)</option>
                      <option value="ADMIN">ADMIN (Department Administrator)</option>
                      <option value="SUPER_ADMIN">SUPER_ADMIN (Campus Master Administrator)</option>
                      <option value="REPORTER">REPORTER (Student / Faculty)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">Department</label>
                    <select
                      value={newUserDeptId}
                      onChange={(e) => setNewUserDeptId(e.target.value)}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                    >
                      <option value="">None / General</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-foreground mb-1">Campus ID / Employee ID</label>
                    <Input
                      value={newUserCampusId}
                      onChange={(e) => setNewUserCampusId(e.target.value)}
                      placeholder="e.g. EMP-4029"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/80">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCreateModalOpen(false)}
                  disabled={submittingCreate}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={submittingCreate} className="text-xs font-medium">
                  {submittingCreate ? "Saving..." : "Create Record"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
