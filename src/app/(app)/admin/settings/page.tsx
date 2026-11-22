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
  QrCode,
  CheckCircle2,
  AlertCircle,
  Briefcase,
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PriorityBadge, PriorityType } from "@/components/PriorityBadge"
import { cn } from "@/lib/utils"

// Tab definitions
type SettingsTab = "departments" | "categories" | "locations" | "users"

// --- Department Types & Initial Data ---
interface DepartmentItem {
  id: string
  name: string
  description: string
  staffCount: number
  categoryCount: number
  isActive: boolean
}

const INITIAL_DEPARTMENTS: DepartmentItem[] = [
  {
    id: "dept-1",
    name: "Electrical Maintenance",
    description: "Power distribution, lighting, ceiling fans, switchboards, and emergency generators",
    staffCount: 4,
    categoryCount: 1,
    isActive: true,
  },
  {
    id: "dept-2",
    name: "Civil & Infrastructure",
    description: "Masonry, plumbing, sanitary fixtures, structural masonry, and carpentry",
    staffCount: 6,
    categoryCount: 3,
    isActive: true,
  },
  {
    id: "dept-3",
    name: "HVAC & Mechanical",
    description: "Central AC, ducting, split units, water chillers, and mechanical ventilation",
    staffCount: 3,
    categoryCount: 1,
    isActive: true,
  },
  {
    id: "dept-4",
    name: "IT Infrastructure",
    description: "Campus networking, Wi-Fi access points, classroom AV projectors, and server labs",
    staffCount: 5,
    categoryCount: 1,
    isActive: true,
  },
  {
    id: "dept-5",
    name: "Sanitation & Grounds",
    description: "Waste management, hygiene stations, washroom sanitization, and campus grounds",
    staffCount: 8,
    categoryCount: 1,
    isActive: true,
  },
]

// --- Category Types & Initial Data ---
interface CategoryItem {
  id: string
  name: string
  iconName: string
  departmentId: string
  departmentName: string
  defaultPriority: PriorityType
  slaHours: number
  isActive: boolean
}

const INITIAL_CATEGORIES: CategoryItem[] = [
  { id: "cat-1", name: "Electrical", iconName: "Zap", departmentId: "dept-1", departmentName: "Electrical Maintenance", defaultPriority: "HIGH", slaHours: 24, isActive: true },
  { id: "cat-2", name: "Plumbing", iconName: "Droplet", departmentId: "dept-2", departmentName: "Civil & Infrastructure", defaultPriority: "HIGH", slaHours: 24, isActive: true },
  { id: "cat-3", name: "Furniture", iconName: "Armchair", departmentId: "dept-2", departmentName: "Civil & Infrastructure", defaultPriority: "NORMAL", slaHours: 48, isActive: true },
  { id: "cat-4", name: "Civil & Masonry", iconName: "Hammer", departmentId: "dept-2", departmentName: "Civil & Infrastructure", defaultPriority: "NORMAL", slaHours: 72, isActive: true },
  { id: "cat-5", name: "Lab Equipment", iconName: "FlaskConical", departmentId: "dept-2", departmentName: "Civil & Infrastructure", defaultPriority: "HIGH", slaHours: 24, isActive: true },
  { id: "cat-6", name: "IT and Network", iconName: "Wifi", departmentId: "dept-4", departmentName: "IT Infrastructure", defaultPriority: "NORMAL", slaHours: 48, isActive: true },
  { id: "cat-7", name: "Sanitation", iconName: "Trash2", departmentId: "dept-5", departmentName: "Sanitation & Grounds", defaultPriority: "HIGH", slaHours: 12, isActive: true },
  { id: "cat-8", name: "Other Property", iconName: "HelpCircle", departmentId: "dept-2", departmentName: "Civil & Infrastructure", defaultPriority: "NORMAL", slaHours: 48, isActive: true },
]

// --- Location Types & Initial Data ---
interface LocationItem {
  id: string
  building: string
  floor: string
  room: string
  qrToken: string
  isActive: boolean
}

const INITIAL_LOCATIONS: LocationItem[] = [
  { id: "loc-1", building: "Academic Block A", floor: "Ground Floor", room: "A-101 (Lecture Hall)", qrToken: "CPD-QR-A101", isActive: true },
  { id: "loc-2", building: "Academic Block A", floor: "Ground Floor", room: "A-102 (Seminar Room)", qrToken: "CPD-QR-A102", isActive: true },
  { id: "loc-3", building: "Academic Block A", floor: "First Floor", room: "A-201 (Classroom)", qrToken: "CPD-QR-A201", isActive: true },
  { id: "loc-4", building: "Academic Block A", floor: "First Floor", room: "A-202 (Physics Lab)", qrToken: "CPD-QR-A202", isActive: true },
  { id: "loc-5", building: "Academic Block B", floor: "Ground Floor", room: "B-101 (Chemistry Lab)", qrToken: "CPD-QR-B101", isActive: true },
  { id: "loc-6", building: "Central Library", floor: "Ground Floor", room: "Main Reading Hall", qrToken: "CPD-QR-LIB01", isActive: true },
  { id: "loc-7", building: "Hostel Block 1", floor: "Ground Floor", room: "Mess Hall", qrToken: "CPD-QR-H1MESS", isActive: true },
  { id: "loc-8", building: "Hostel Block 1", floor: "First Floor", room: "Floor Washroom", qrToken: "CPD-QR-H1W1", isActive: true },
]

// --- User Types & Initial Data ---
type UserRole = "REPORTER" | "STAFF" | "ADMIN" | "SUPER_ADMIN"
type UserStatus = "ACTIVE" | "SUSPENDED"

interface UserItem {
  id: string
  name: string
  email: string
  role: UserRole
  department?: string
  status: UserStatus
  joinedDate: string
}

const INITIAL_USERS: UserItem[] = [
  { id: "usr-1", name: "Dr. Arvind Swaminathan", email: "arvind.swaminathan@college.edu", role: "SUPER_ADMIN", status: "ACTIVE", joinedDate: "2025-01-10" },
  { id: "usr-2", name: "Priya Sharma", email: "priya.sharma@college.edu", role: "ADMIN", department: "Estate Office", status: "ACTIVE", joinedDate: "2025-02-14" },
  { id: "usr-3", name: "Ramesh Kumar", email: "ramesh.kumar@college.edu", role: "STAFF", department: "Civil & Infrastructure", status: "ACTIVE", joinedDate: "2025-03-01" },
  { id: "usr-4", name: "Suresh Patil", email: "suresh.patil@college.edu", role: "STAFF", department: "Electrical Maintenance", status: "ACTIVE", joinedDate: "2025-03-05" },
  { id: "usr-5", name: "Amit Verma", email: "amit.verma@college.edu", role: "STAFF", department: "IT Infrastructure", status: "ACTIVE", joinedDate: "2025-04-12" },
  { id: "usr-6", name: "Aryan Yadav", email: "aryan.yadav@college.edu", role: "REPORTER", status: "ACTIVE", joinedDate: "2025-08-20" },
  { id: "usr-7", name: "Neha Sengupta", email: "neha.sengupta@college.edu", role: "REPORTER", status: "ACTIVE", joinedDate: "2025-09-02" },
]

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = React.useState<SettingsTab>("departments")
  const [notification, setNotification] = React.useState<{ message: string; type: "success" | "error" } | null>(null)

  // Data states
  const [departments, setDepartments] = React.useState<DepartmentItem[]>(INITIAL_DEPARTMENTS)
  const [categories, setCategories] = React.useState<CategoryItem[]>(INITIAL_CATEGORIES)
  const [locations, setLocations] = React.useState<LocationItem[]>(INITIAL_LOCATIONS)
  const [users, setUsers] = React.useState<UserItem[]>(INITIAL_USERS)

  // Search states
  const [deptSearch, setDeptSearch] = React.useState("")
  const [catSearch, setCatSearch] = React.useState("")
  const [locSearch, setLocSearch] = React.useState("")
  const [userSearch, setUserSearch] = React.useState("")
  const [userRoleFilter, setUserRoleFilter] = React.useState<string>("ALL")

  // Modal states
  const [showAddDeptModal, setShowAddDeptModal] = React.useState(false)
  const [showAddCatModal, setShowAddCatModal] = React.useState(false)
  const [showAddLocModal, setShowAddLocModal] = React.useState(false)
  const [showAddUserModal, setShowAddUserModal] = React.useState(false)

  // Form states for adding
  const [newDept, setNewDept] = React.useState({ name: "", description: "" })
  const [newCat, setNewCat] = React.useState({ name: "", departmentId: "dept-1", priority: "NORMAL" as PriorityType, slaHours: 24 })
  const [newLoc, setNewLoc] = React.useState({ building: "", floor: "", room: "" })
  const [newUser, setNewUser] = React.useState({ name: "", email: "", role: "REPORTER" as UserRole, department: "" })

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setNotification({ message, type })
    setTimeout(() => setNotification(null), 4000)
  }

  // --- Department Handlers ---
  const handleToggleDept = (id: string) => {
    setDepartments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, isActive: !d.isActive } : d))
    )
    showToast("Department status updated.")
  }

  const handleAddDept = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDept.name.trim()) return
    const created: DepartmentItem = {
      id: `dept-${Date.now()}`,
      name: newDept.name.trim(),
      description: newDept.description.trim() || "Campus facilities maintenance unit",
      staffCount: 0,
      categoryCount: 0,
      isActive: true,
    }
    setDepartments((prev) => [...prev, created])
    setNewDept({ name: "", description: "" })
    setShowAddDeptModal(false)
    showToast(`Department "${created.name}" created successfully.`)
  }

  // --- Category Handlers ---
  const handleToggleCat = (id: string) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c))
    )
    showToast("Category status updated.")
  }

  const handleAddCat = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCat.name.trim()) return
    const dept = departments.find((d) => d.id === newCat.departmentId)
    const created: CategoryItem = {
      id: `cat-${Date.now()}`,
      name: newCat.name.trim(),
      iconName: "Tag",
      departmentId: newCat.departmentId,
      departmentName: dept ? dept.name : "General",
      defaultPriority: newCat.priority,
      slaHours: Number(newCat.slaHours) || 24,
      isActive: true,
    }
    setCategories((prev) => [...prev, created])
    setNewCat({ name: "", departmentId: departments[0]?.id || "dept-1", priority: "NORMAL", slaHours: 24 })
    setShowAddCatModal(false)
    showToast(`Category "${created.name}" added successfully.`)
  }

  // --- Location Handlers ---
  const handleToggleLoc = (id: string) => {
    setLocations((prev) =>
      prev.map((l) => (l.id === id ? { ...l, isActive: !l.isActive } : l))
    )
    showToast("Location status updated.")
  }

  const handleAddLoc = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLoc.building.trim() || !newLoc.room.trim()) return
    const token = `CPD-QR-${newLoc.building.substring(0, 3).toUpperCase()}${Date.now().toString().slice(-4)}`
    const created: LocationItem = {
      id: `loc-${Date.now()}`,
      building: newLoc.building.trim(),
      floor: newLoc.floor.trim() || "Ground Floor",
      room: newLoc.room.trim(),
      qrToken: token,
      isActive: true,
    }
    setLocations((prev) => [...prev, created])
    setNewLoc({ building: "", floor: "", room: "" })
    setShowAddLocModal(false)
    showToast(`Location "${created.building} - ${created.room}" registered with token ${token}.`)
  }

  // --- User Handlers ---
  const handleRoleChange = (userId: string, newRole: UserRole) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
    )
    showToast(`User role updated to ${newRole}.`)
  }

  const handleToggleUserStatus = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" }
          : u
      )
    )
    showToast("User account status toggled.")
  }

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newUser.name.trim() || !newUser.email.trim()) return
    if (!newUser.email.endsWith("@college.edu")) {
      showToast("Email address must use the institution domain (@college.edu).", "error")
      return
    }
    const created: UserItem = {
      id: `usr-${Date.now()}`,
      name: newUser.name.trim(),
      email: newUser.email.trim().toLowerCase(),
      role: newUser.role,
      department: newUser.department.trim() || undefined,
      status: "ACTIVE",
      joinedDate: new Date().toISOString().split("T")[0],
    }
    setUsers((prev) => [...prev, created])
    setNewUser({ name: "", email: "", role: "REPORTER", department: "" })
    setShowAddUserModal(false)
    showToast(`User ${created.name} invited as ${created.role}.`)
  }

  // Filtered queries
  const filteredDepts = departments.filter((d) =>
    d.name.toLowerCase().includes(deptSearch.toLowerCase()) ||
    d.description.toLowerCase().includes(deptSearch.toLowerCase())
  )

  const filteredCats = categories.filter((c) =>
    c.name.toLowerCase().includes(catSearch.toLowerCase()) ||
    c.departmentName.toLowerCase().includes(catSearch.toLowerCase())
  )

  const filteredLocs = locations.filter((l) =>
    l.building.toLowerCase().includes(locSearch.toLowerCase()) ||
    l.room.toLowerCase().includes(locSearch.toLowerCase()) ||
    l.qrToken.toLowerCase().includes(locSearch.toLowerCase())
  )

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
    const matchesRole = userRoleFilter === "ALL" || u.role === userRoleFilter
    return matchesSearch && matchesRole
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <PageHeader
        title="Super Admin Settings"
        description="Configure institution master data: departments, report categories, physical locations, and user authorization levels."
      />

      {/* Notification Toast */}
      {notification && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg transition-all",
            notification.type === "success"
              ? "border-emerald-500/20 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
              : "border-red-500/20 bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200"
          )}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Settings Navigation Tabs */}
      <div className="mt-6 border-b border-border">
        <nav className="flex space-x-2 sm:space-x-8 overflow-x-auto pb-px" aria-label="Settings categories">
          <button
            onClick={() => setActiveTab("departments")}
            className={cn(
              "flex items-center gap-2 border-b-2 py-3 px-1 text-sm font-medium whitespace-nowrap transition-colors",
              activeTab === "departments"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
            )}
          >
            <Briefcase className="h-4 w-4" />
            <span>Departments</span>
            <span className="ml-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
              {departments.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("categories")}
            className={cn(
              "flex items-center gap-2 border-b-2 py-3 px-1 text-sm font-medium whitespace-nowrap transition-colors",
              activeTab === "categories"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
            )}
          >
            <Tag className="h-4 w-4" />
            <span>Categories</span>
            <span className="ml-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
              {categories.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("locations")}
            className={cn(
              "flex items-center gap-2 border-b-2 py-3 px-1 text-sm font-medium whitespace-nowrap transition-colors",
              activeTab === "locations"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
            )}
          >
            <MapPin className="h-4 w-4" />
            <span>Locations</span>
            <span className="ml-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
              {locations.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("users")}
            className={cn(
              "flex items-center gap-2 border-b-2 py-3 px-1 text-sm font-medium whitespace-nowrap transition-colors",
              activeTab === "users"
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
            )}
          >
            <Users className="h-4 w-4" />
            <span>Users & Roles</span>
            <span className="ml-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
              {users.length}
            </span>
          </button>
        </nav>
      </div>

      {/* Tab 1: DEPARTMENTS */}
      {activeTab === "departments" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search departments..."
                value={deptSearch}
                onChange={(e) => setDeptSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button onClick={() => setShowAddDeptModal(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              <span>Add Department</span>
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase font-medium text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">Department Name</th>
                    <th scope="col" className="px-6 py-3.5">Description</th>
                    <th scope="col" className="px-6 py-3.5">Staff Count</th>
                    <th scope="col" className="px-6 py-3.5">Status</th>
                    <th scope="col" className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredDepts.map((dept) => (
                    <tr key={dept.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-foreground">{dept.name}</td>
                      <td className="px-6 py-4 text-muted-foreground max-w-md">{dept.description}</td>
                      <td className="px-6 py-4 font-medium text-foreground">{dept.staffCount} technicians</td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold",
                            dept.isActive
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {dept.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleDept(dept.id)}
                          className="text-xs"
                        >
                          {dept.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {filteredDepts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                        No departments found matching your criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: CATEGORIES */}
      {activeTab === "categories" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search categories..."
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button onClick={() => setShowAddCatModal(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              <span>Add Category</span>
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase font-medium text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">Category Name</th>
                    <th scope="col" className="px-6 py-3.5">Assigned Department</th>
                    <th scope="col" className="px-6 py-3.5">Default Priority</th>
                    <th scope="col" className="px-6 py-3.5">SLA Target</th>
                    <th scope="col" className="px-6 py-3.5">Status</th>
                    <th scope="col" className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCats.map((cat) => (
                    <tr key={cat.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-foreground flex items-center gap-2">
                        <Tag className="h-4 w-4 text-muted-foreground" />
                        <span>{cat.name}</span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{cat.departmentName}</td>
                      <td className="px-6 py-4">
                        <PriorityBadge priority={cat.defaultPriority} />
                      </td>
                      <td className="px-6 py-4 text-foreground font-medium">{cat.slaHours} hours</td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold",
                            cat.isActive
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {cat.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleCat(cat.id)}
                          className="text-xs"
                        >
                          {cat.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {filteredCats.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                        No categories found matching your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: LOCATIONS */}
      {activeTab === "locations" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search building, room, QR token..."
                value={locSearch}
                onChange={(e) => setLocSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button onClick={() => setShowAddLocModal(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              <span>Register Location</span>
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase font-medium text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">Building</th>
                    <th scope="col" className="px-6 py-3.5">Floor</th>
                    <th scope="col" className="px-6 py-3.5">Room / Area</th>
                    <th scope="col" className="px-6 py-3.5">QR Code Token</th>
                    <th scope="col" className="px-6 py-3.5">Status</th>
                    <th scope="col" className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredLocs.map((loc) => (
                    <tr key={loc.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4 font-semibold text-foreground flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span>{loc.building}</span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{loc.floor}</td>
                      <td className="px-6 py-4 font-medium text-foreground">{loc.room}</td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs bg-muted px-2 py-1 rounded border border-border">
                          {loc.qrToken}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold",
                            loc.isActive
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          {loc.isActive ? "Active" : "Archived"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => showToast(`QR code printed for ${loc.qrToken}`)}
                          className="h-8 w-8 p-0"
                          title="Print QR Sticker"
                          aria-label="Print QR Sticker"
                        >
                          <QrCode className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleLoc(loc.id)}
                          className="text-xs"
                        >
                          {loc.isActive ? "Archive" : "Restore"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {filteredLocs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                        No campus locations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: USERS & ROLES */}
      {activeTab === "users" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative max-w-sm flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search user name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                aria-label="Filter users by role"
              >
                <option value="ALL">All Roles</option>
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="ADMIN">Admin</option>
                <option value="STAFF">Maintenance Staff</option>
                <option value="REPORTER">Reporter</option>
              </select>
            </div>
            <Button onClick={() => setShowAddUserModal(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              <span>Invite User</span>
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase font-medium text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">User</th>
                    <th scope="col" className="px-6 py-3.5">Assigned Role</th>
                    <th scope="col" className="px-6 py-3.5">Department</th>
                    <th scope="col" className="px-6 py-3.5">Status</th>
                    <th scope="col" className="px-6 py-3.5">Role Authorization</th>
                    <th scope="col" className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary text-xs">
                            {user.name.split(" ").map((n) => n[0]).join("")}
                          </div>
                          <div>
                            <div className="font-semibold text-foreground">{user.name}</div>
                            <div className="text-xs text-muted-foreground">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold",
                            user.role === "SUPER_ADMIN" && "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300",
                            user.role === "ADMIN" && "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
                            user.role === "STAFF" && "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
                            user.role === "REPORTER" && "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          )}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {user.department || "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold",
                            user.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                          )}
                        >
                          {user.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={user.role}
                          onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                          className="h-8 rounded-md border border-input bg-background px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          aria-label={`Change role for ${user.name}`}
                        >
                          <option value="REPORTER">REPORTER</option>
                          <option value="STAFF">STAFF</option>
                          <option value="ADMIN">ADMIN</option>
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleUserStatus(user.id)}
                          className="text-xs"
                        >
                          {user.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                        No users found matching your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD DEPARTMENT */}
      {showAddDeptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h3 className="text-lg font-bold text-foreground">Add New Department</h3>
              <button
                onClick={() => setShowAddDeptModal(false)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddDept} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                  Department Name *
                </label>
                <Input
                  required
                  placeholder="e.g. Mechanical & Water Services"
                  value={newDept.name}
                  onChange={(e) => setNewDept({ ...newDept, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  className="w-full rounded-md border border-input bg-background p-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder="Scope of work and responsibilities..."
                  value={newDept.description}
                  onChange={(e) => setNewDept({ ...newDept, description: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowAddDeptModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Department</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD CATEGORY */}
      {showAddCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h3 className="text-lg font-bold text-foreground">Add Report Category</h3>
              <button
                onClick={() => setShowAddCatModal(false)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddCat} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                  Category Name *
                </label>
                <Input
                  required
                  placeholder="e.g. Glass & Window Glazing"
                  value={newCat.name}
                  onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                  Assigned Department *
                </label>
                <select
                  value={newCat.departmentId}
                  onChange={(e) => setNewCat({ ...newCat, departmentId: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                    Default Priority
                  </label>
                  <select
                    value={newCat.priority}
                    onChange={(e) => setNewCat({ ...newCat, priority: e.target.value as PriorityType })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="NORMAL">NORMAL</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                    SLA Hours
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={168}
                    value={newCat.slaHours}
                    onChange={(e) => setNewCat({ ...newCat, slaHours: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowAddCatModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Category</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REGISTER LOCATION */}
      {showAddLocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h3 className="text-lg font-bold text-foreground">Register Campus Location</h3>
              <button
                onClick={() => setShowAddLocModal(false)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddLoc} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                  Building Name *
                </label>
                <Input
                  required
                  placeholder="e.g. Science Complex Block C"
                  value={newLoc.building}
                  onChange={(e) => setNewLoc({ ...newLoc, building: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                  Floor
                </label>
                <Input
                  placeholder="e.g. Second Floor"
                  value={newLoc.floor}
                  onChange={(e) => setNewLoc({ ...newLoc, floor: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                  Room / Area Name *
                </label>
                <Input
                  required
                  placeholder="e.g. Robotics & Automation Lab"
                  value={newLoc.room}
                  onChange={(e) => setNewLoc({ ...newLoc, room: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowAddLocModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Register Location</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: INVITE USER */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h3 className="text-lg font-bold text-foreground">Invite Campus User</h3>
              <button
                onClick={() => setShowAddUserModal(false)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddUser} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                  Full Name *
                </label>
                <Input
                  required
                  placeholder="e.g. Dr. Kavita Raman"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                  College Email (@college.edu) *
                </label>
                <Input
                  type="email"
                  required
                  placeholder="name@college.edu"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                    Assigned Role *
                  </label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="REPORTER">REPORTER</option>
                    <option value="STAFF">STAFF</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-muted-foreground mb-1.5">
                    Department
                  </label>
                  <Input
                    placeholder="e.g. Physics Dept"
                    value={newUser.department}
                    onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowAddUserModal(false)}>
                  Cancel
                </Button>
                <Button type="submit">Send Invitation</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
