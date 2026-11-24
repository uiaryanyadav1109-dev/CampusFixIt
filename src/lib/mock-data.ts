import { PriorityType } from "@/components/PriorityBadge"
import { ReportStatusType } from "@/components/StatusChip"
import { TimelineEntry } from "@/components/Timeline"
import { DamagePhoto } from "@/components/PhotoGallery"

export interface MockCategory {
  id: string
  name: string
  iconName: string
  defaultPriority: PriorityType
  description: string
  imageSrc?: string
}

export interface MockDepartment {
  id: string
  name: string
  code: string
}

export const MOCK_DEPARTMENTS: MockDepartment[] = [
  { id: "dept-1", name: "Civil & Infrastructure", code: "CIVIL" },
  { id: "dept-2", name: "Electrical & Maintenance", code: "ELEC" },
  { id: "dept-3", name: "IT & Network Services", code: "IT" },
  { id: "dept-4", name: "Hostel & Residential Life", code: "HOSTEL" },
  { id: "dept-5", name: "Sanitation & Housekeeping", code: "SANIT" },
]

export interface MockLocation {
  building: string
  floors: {
    floor: string
    rooms: string[]
  }[]
}

export interface MockReportDetail {
  id: string
  ticketNo: string
  category: string
  description: string
  building: string
  floor: string
  room: string
  priority: PriorityType
  status: ReportStatusType
  createdAt: string
  dueAt: string
  reporterName: string
  reporterEmail: string
  assigneeName?: string | null
  departmentName: string
  photos: DamagePhoto[]
  history: TimelineEntry[]
}

export const MOCK_CATEGORIES: MockCategory[] = [
  { id: "cat-1", name: "Electrical", iconName: "Zap", defaultPriority: "HIGH", description: "Fans, lights, switches, sockets, exposed wires", imageSrc: "/images/categories/electrical.webp" },
  { id: "cat-2", name: "Plumbing", iconName: "Droplet", defaultPriority: "HIGH", description: "Leaking taps, clogged drains, toilet flush, water cooler", imageSrc: "/images/categories/plumbing.webp" },
  { id: "cat-3", name: "Furniture", iconName: "Armchair", defaultPriority: "NORMAL", description: "Broken benches, desks, chairs, doors, window latches", imageSrc: "/images/categories/furniture.webp" },
  { id: "cat-4", name: "Civil", iconName: "Hammer", defaultPriority: "NORMAL", description: "Cracked floor tiles, plaster peeling, ceiling dampness", imageSrc: "/images/categories/civil.webp" },
  { id: "cat-5", name: "Lab Equipment", iconName: "FlaskConical", defaultPriority: "HIGH", description: "Gas burner leaks, fume hood, workbench sinks", imageSrc: "/images/categories/lab-equipment.webp" },
  { id: "cat-6", name: "IT and Network", iconName: "Wifi", defaultPriority: "NORMAL", description: "Projector, ethernet port, Wi-Fi access point", imageSrc: "/images/categories/it-network.webp" },
  { id: "cat-7", name: "Sanitation", iconName: "Trash2", defaultPriority: "HIGH", description: "Overflowing dustbins, washroom hygiene, pest issue", imageSrc: "/images/categories/sanitation.webp" },
  { id: "cat-8", name: "Other", iconName: "HelpCircle", defaultPriority: "NORMAL", description: "General property damage not listed above" },
]

export const MOCK_LOCATIONS: MockLocation[] = [
  {
    building: "Academic Block A",
    floors: [
      { floor: "Ground Floor", rooms: ["A-101 (Lecture Hall)", "A-102 (Seminar Room)", "Washroom (Male)", "Washroom (Female)"] },
      { floor: "First Floor", rooms: ["A-201 (Classroom)", "A-202 (Physics Lab)", "Faculty Lounge"] },
      { floor: "Second Floor", rooms: ["A-301 (Classroom)", "A-302 (Electronics Lab)", "HOD Office"] },
    ],
  },
  {
    building: "Academic Block B",
    floors: [
      { floor: "Ground Floor", rooms: ["B-101 (Chemistry Lab)", "B-102 (Auditorium)"] },
      { floor: "First Floor", rooms: ["B-201 (Computer Lab 1)", "B-202 (Server Room)"] },
    ],
  },
  {
    building: "Central Library",
    floors: [
      { floor: "Ground Floor", rooms: ["Main Reading Hall", "Circulation Desk", "E-Resource Center"] },
      { floor: "First Floor", rooms: ["Reference Section", "Study Cubicles"] },
    ],
  },
  {
    building: "Hostel Block 1",
    floors: [
      { floor: "Ground Floor", rooms: ["Common Room", "Mess Hall", "Warden Office"] },
      { floor: "First Floor", rooms: ["H1-101", "H1-102", "H1-103", "H1-104", "Floor Washroom"] },
      { floor: "Second Floor", rooms: ["H1-201", "H1-202", "H1-203", "H1-204"] },
    ],
  },
]

export const MOCK_REPORTS: MockReportDetail[] = [
  {
    id: "rep-101",
    ticketNo: "CPD-2026-00042",
    category: "Plumbing",
    description: "Washbasin tap leaking continuously in First Floor washroom. Water is accumulating on the floor causing a slipping hazard.",
    building: "Hostel Block 1",
    floor: "First Floor",
    room: "Floor Washroom",
    priority: "HIGH",
    status: "IN_PROGRESS",
    createdAt: "2 hours ago",
    dueAt: "Tomorrow, 5:00 PM",
    reporterName: "Aryan Yadav",
    reporterEmail: "aryan.yadav@college.edu",
    assigneeName: "Ramesh Kumar",
    departmentName: "Civil & Infrastructure",
    photos: [
      {
        id: "ph-1",
        url: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80",
        kind: "BEFORE",
        caption: "Continuous tap drip causing water pooling",
      },
    ],
    history: [
      {
        id: "h-1",
        fromStatus: null,
        toStatus: "SUBMITTED",
        actorName: "Aryan Yadav",
        actorRole: "Student",
        timestamp: "Today at 09:30 AM",
        note: "Submitted with 1 photo attached.",
      },
      {
        id: "h-2",
        fromStatus: "SUBMITTED",
        toStatus: "VERIFIED",
        actorName: "Estates Admin",
        actorRole: "Admin",
        timestamp: "Today at 10:15 AM",
        note: "Verified. Assigned priority HIGH due to water conservation and safety.",
      },
      {
        id: "h-3",
        fromStatus: "VERIFIED",
        toStatus: "ASSIGNED",
        actorName: "Estates Admin",
        actorRole: "Admin",
        timestamp: "Today at 10:30 AM",
        note: "Assigned to Ramesh Kumar (Plumbing Team). SLA target: 24h.",
      },
      {
        id: "h-4",
        fromStatus: "ASSIGNED",
        toStatus: "IN_PROGRESS",
        actorName: "Ramesh Kumar",
        actorRole: "Staff",
        timestamp: "Today at 11:00 AM",
        note: "Replacement washer and pipe fittings collected from inventory. Work started.",
      },
    ],
  },
  {
    id: "rep-102",
    ticketNo: "CPD-2026-00043",
    category: "Electrical",
    description: "Ceiling tube light flickering and making loud buzzing noise above row 3. Needs ballast or bulb replacement.",
    building: "Academic Block A",
    floor: "Ground Floor",
    room: "A-101 (Lecture Hall)",
    priority: "NORMAL",
    status: "ASSIGNED",
    createdAt: "4 hours ago",
    dueAt: "24 Nov 2026",
    reporterName: "Dr. Sunita Sharma",
    reporterEmail: "s.sharma@college.edu",
    assigneeName: "Manoj Singh",
    departmentName: "Electrical & Maintenance",
    photos: [
      {
        id: "ph-2",
        url: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=800&q=80",
        kind: "BEFORE",
        caption: "Tube light fitting A-101 Row 3",
      },
    ],
    history: [
      {
        id: "h-5",
        fromStatus: null,
        toStatus: "SUBMITTED",
        actorName: "Dr. Sunita Sharma",
        actorRole: "Faculty",
        timestamp: "Today at 08:00 AM",
      },
      {
        id: "h-6",
        fromStatus: "SUBMITTED",
        toStatus: "VERIFIED",
        actorName: "Vikram Admin",
        actorRole: "Admin",
        timestamp: "Today at 08:45 AM",
      },
      {
        id: "h-7",
        fromStatus: "VERIFIED",
        toStatus: "ASSIGNED",
        actorName: "Vikram Admin",
        actorRole: "Admin",
        timestamp: "Today at 09:00 AM",
        note: "Assigned to Manoj Singh.",
      },
    ],
  },
  {
    id: "rep-103",
    ticketNo: "CPD-2026-00044",
    category: "Furniture",
    description: "Wooden bench armrest cracked with sharp splinter exposed in Library reading area.",
    building: "Central Library",
    floor: "Ground Floor",
    room: "Main Reading Hall",
    priority: "CRITICAL",
    status: "SUBMITTED",
    createdAt: "30 minutes ago",
    dueAt: "Today, 6:00 PM",
    reporterName: "Priya Nair",
    reporterEmail: "priya.nair@college.edu",
    assigneeName: null,
    departmentName: "Civil & Infrastructure",
    photos: [
      {
        id: "ph-3",
        url: "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=80",
        kind: "BEFORE",
        caption: "Splintered armrest",
      },
    ],
    history: [
      {
        id: "h-8",
        fromStatus: null,
        toStatus: "SUBMITTED",
        actorName: "Priya Nair",
        actorRole: "Student",
        timestamp: "Today at 01:15 PM",
        note: "Marked as urgent to prevent student injury.",
      },
    ],
  },
  {
    id: "rep-104",
    ticketNo: "CPD-2026-00038",
    category: "IT and Network",
    description: "Wall projector HDMI port bent, unable to connect laptop for presentations.",
    building: "Academic Block B",
    floor: "First Floor",
    room: "B-201 (Computer Lab 1)",
    priority: "HIGH",
    status: "RESOLVED",
    createdAt: "Yesterday",
    dueAt: "23 Nov 2026",
    reporterName: "Amit Verma",
    reporterEmail: "a.verma@college.edu",
    assigneeName: "Sanjay Patel",
    departmentName: "IT & Network Services",
    photos: [
      {
        id: "ph-4",
        url: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80",
        kind: "BEFORE",
        caption: "Damaged wall faceplate",
      },
      {
        id: "ph-5",
        url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80",
        kind: "AFTER",
        caption: "New faceplate and tested HDMI cable installed",
      },
    ],
    history: [
      {
        id: "h-9",
        toStatus: "SUBMITTED",
        actorName: "Amit Verma",
        actorRole: "Student",
        timestamp: "21 Nov 2026 at 10:00 AM",
      },
      {
        id: "h-10",
        toStatus: "VERIFIED",
        actorName: "IT Admin",
        actorRole: "Admin",
        timestamp: "21 Nov 2026 at 10:30 AM",
      },
      {
        id: "h-11",
        toStatus: "ASSIGNED",
        actorName: "IT Admin",
        actorRole: "Admin",
        timestamp: "21 Nov 2026 at 11:00 AM",
        note: "Assigned to Sanjay Patel.",
      },
      {
        id: "h-12",
        toStatus: "IN_PROGRESS",
        actorName: "Sanjay Patel",
        actorRole: "Staff",
        timestamp: "21 Nov 2026 at 02:00 PM",
      },
      {
        id: "h-13",
        toStatus: "RESOLVED",
        actorName: "Sanjay Patel",
        actorRole: "Staff",
        timestamp: "21 Nov 2026 at 04:30 PM",
        note: "Faceplate replaced with new 4K HDMI keystone and tested with lab test laptop.",
      },
    ],
  },
]
