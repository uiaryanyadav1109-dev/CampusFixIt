import type { Role } from "@/lib/permissions"

export interface PublicNavLink {
  href: string
  label: string
}

export const PUBLIC_NAV_LINKS: PublicNavLink[] = [
  { href: "/", label: "Home" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
]

export const PUBLIC_FOOTER_SECTIONS = {
  platform: [
    { href: "/", label: "Home" },
    { href: "/features", label: "Features" },
    { href: "/how-it-works", label: "How It Works" },
    { href: "/community", label: "Campus Feed" },
  ],
  support: [
    { href: "/faq", label: "FAQ" },
    { href: "/contact", label: "Help & Contact" },
    { href: "/about", label: "About CampusFixIt" },
    { href: "/login", label: "Sign In" },
  ],
  legal: [
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Use" },
    { href: "/accessibility", label: "Accessibility" },
    { href: "/community-guidelines", label: "Community Guidelines" },
  ],
}

export type AppNavIconName =
  | "LayoutDashboard"
  | "PlusCircle"
  | "FileText"
  | "MessageSquareShare"
  | "Bookmark"
  | "Bell"
  | "Wrench"
  | "ListTodo"
  | "Shield"
  | "Building"
  | "BarChart3"
  | "Flag"
  | "Settings"
  | "ScrollText"
  | "User"
  | "HelpCircle"
  | "Search"
  | "MapPin"
  | "Users"
  | "Activity"

export interface AppNavItem {
  href: string
  label: string
  icon: AppNavIconName
  roles: Role[]
}

export interface AppNavGroup {
  id: string
  label: string
  items: AppNavItem[]
}

export const AUTHENTICATED_NAV_GROUPS: AppNavGroup[] = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        icon: "LayoutDashboard",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/report/new",
        label: "Report Damage",
        icon: "PlusCircle",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/my-reports",
        label: "My Reports",
        icon: "FileText",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/track",
        label: "Track Reports",
        icon: "Search",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/drafts",
        label: "Saved Drafts",
        icon: "FileText",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/campus-map",
        label: "Campus Locations",
        icon: "MapPin",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/notifications",
        label: "Notifications",
        icon: "Bell",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "community",
    label: "Community",
    items: [
      {
        href: "/community",
        label: "Campus Feed",
        icon: "MessageSquareShare",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/community/saved",
        label: "Saved Posts",
        icon: "Bookmark",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "staff",
    label: "Maintenance",
    items: [
      {
        href: "/staff/dashboard",
        label: "Staff Overview",
        icon: "Wrench",
        roles: ["STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/staff/tasks",
        label: "My Tasks",
        icon: "ListTodo",
        roles: ["STAFF", "ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    items: [
      {
        href: "/admin",
        label: "Admin Triage",
        icon: "Shield",
        roles: ["ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/admin/reports",
        label: "All Reports",
        icon: "Building",
        roles: ["ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/admin/analytics",
        label: "Analytics",
        icon: "BarChart3",
        roles: ["ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/admin/moderation",
        label: "Moderation",
        icon: "Flag",
        roles: ["ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/admin/staff",
        label: "Staff Management",
        icon: "Users",
        roles: ["ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "super-admin",
    label: "Platform Control",
    items: [
      {
        href: "/admin/settings",
        label: "Master Data & Users",
        icon: "Settings",
        roles: ["SUPER_ADMIN"],
      },
      {
        href: "/admin/audit",
        label: "Audit Logs",
        icon: "ScrollText",
        roles: ["SUPER_ADMIN"],
      },
      {
        href: "/admin/health",
        label: "System Health",
        icon: "Activity",
        roles: ["SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "account",
    label: "Account",
    items: [
      {
        href: "/profile",
        label: "My Profile",
        icon: "User",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/settings",
        label: "Settings",
        icon: "Settings",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      {
        href: "/contact",
        label: "Help & Support",
        icon: "HelpCircle",
        roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
]

export function getVisibleNavGroups(role: Role): AppNavGroup[] {
  return AUTHENTICATED_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(role)),
  })).filter((group) => group.items.length > 0)
}

export function getDefaultRouteForRole(role: Role): string {
  switch (role) {
    case "SUPER_ADMIN":
    case "ADMIN":
      return "/admin"
    case "STAFF":
      return "/staff/dashboard"
    case "REPORTER":
    default:
      return "/dashboard"
  }
}
