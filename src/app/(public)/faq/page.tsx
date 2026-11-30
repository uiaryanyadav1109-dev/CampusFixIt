"use client"

import * as React from "react"
import Link from "next/link"
import { Search, ChevronDown, HelpCircle, ArrowRight } from "lucide-react"
import { PublicNavbar } from "@/components/PublicNavbar"
import { PublicFooter } from "@/components/PublicFooter"
import { PageHeader } from "@/components/PageHeader"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type FaqCategory =
  | "All"
  | "General"
  | "Reporting"
  | "Tracking"
  | "Maintenance"
  | "Community"
  | "Account & Security"
  | "Technical Support"

interface FaqItem {
  id: string
  category: Exclude<FaqCategory, "All">
  question: string
  answer: string
}

const FAQ_CATEGORIES: FaqCategory[] = [
  "All",
  "General",
  "Reporting",
  "Tracking",
  "Maintenance",
  "Community",
  "Account & Security",
  "Technical Support",
]

const FAQ_ITEMS: FaqItem[] = [
  // General
  {
    id: "what-is",
    category: "General",
    question: "What is CampusFixIt?",
    answer:
      "CampusFixIt is a web-based campus property damage reporting, maintenance dispatch, and tracking platform designed for students, faculty, maintenance staff, and campus administrators.",
  },
  {
    id: "who-can-use",
    category: "General",
    question: "Who can use CampusFixIt?",
    answer:
      "Students, faculty members, maintenance technicians, and authorized campus administrators with an institutional account can sign in and use role-appropriate features.",
  },
  {
    id: "registration-required",
    category: "General",
    question: "Is registration required?",
    answer:
      "Yes. Submitting maintenance reports, viewing personal tickets, and participating in community discussions require signing in so tickets remain accountable and properly scoped.",
  },
  {
    id: "is-free",
    category: "General",
    question: "Is it free?",
    answer:
      "Yes. CampusFixIt is an institutional campus operations tool provided at no cost to campus students, faculty, and staff.",
  },
  // Reporting
  {
    id: "how-to-report",
    category: "Reporting",
    question: "How do I report a problem?",
    answer:
      "Sign in and open 'Report Damage' (/report/new). Follow the 4-step wizard to choose a category, select the building, floor, and room, describe the issue, and attach photo evidence.",
  },
  {
    id: "what-info",
    category: "Reporting",
    question: "What information should I include?",
    answer:
      "Include the exact room or area, a clear description of the damage, urgency level if applicable, and clear photos showing the issue without identifiable faces.",
  },
  {
    id: "upload-photos",
    category: "Reporting",
    question: "Can I upload photos?",
    answer:
      "Yes. You can upload image files (JPEG, PNG, WebP) or capture a photo directly using your device camera inside the report wizard.",
  },
  {
    id: "how-many-photos",
    category: "Reporting",
    question: "How many photos can I upload?",
    answer:
      "You can attach up to 3 BEFORE photos when submitting a damage report, within the per-file size limit enforced by the upload validator.",
  },
  {
    id: "anonymous",
    category: "Reporting",
    question: "Can I report anonymously?",
    answer:
      "Currently, reports are linked to your authenticated institutional account for accountability and status notifications. Anonymous reporting is not enabled in the current version.",
  },
  {
    id: "after-submission",
    category: "Reporting",
    question: "What happens after submission?",
    answer:
      "Your report receives a unique ticket ID (e.g., CPD-2026-00001) with status SUBMITTED and is routed to the responsible department administrator for verification.",
  },
  {
    id: "edit-report",
    category: "Reporting",
    question: "Can I edit my report?",
    answer:
      "Once submitted, core ticket fields are preserved for audit integrity. You can add follow-up comments on the report details page (/reports/[id]) or reopen a resolved report if the issue persists.",
  },
  // Tracking
  {
    id: "how-to-track",
    category: "Tracking",
    question: "How do I track my report?",
    answer:
      "Open 'My Reports' (/my-reports) to view all your submitted tickets, filter by status, search by ticket ID, and open any ticket for its full StatusHistory timeline.",
  },
  {
    id: "status-meanings",
    category: "Tracking",
    question: "What does each status mean?",
    answer:
      "SUBMITTED: awaiting admin review. VERIFIED: confirmed valid. ASSIGNED: dispatched to a technician. IN_PROGRESS: repair underway. RESOLVED: repair completed with AFTER photo. CLOSED: confirmed or auto-closed after 48h. REJECTED: declined with a reason.",
  },
  {
    id: "if-rejected",
    category: "Tracking",
    question: "What happens if the report is rejected?",
    answer:
      "Administrators must provide a rejection reason, which appears in the ticket's status timeline so you know why it was declined (e.g., duplicate report or out of scope).",
  },
  {
    id: "resolution-time",
    category: "Tracking",
    question: "How long does resolution take?",
    answer:
      "Resolution targets depend on ticket priority and campus SLA settings. Once assigned, an SLA due date is calculated and displayed on the ticket.",
  },
  {
    id: "overdue",
    category: "Tracking",
    question: "What happens if a report is overdue?",
    answer:
      "Overdue tickets are flagged in the Staff Tasks and Admin Triage dashboards so supervisors can prioritize or reassign them.",
  },
  // Maintenance
  {
    id: "who-receives",
    category: "Maintenance",
    question: "Who receives the report?",
    answer:
      "Reports are scoped to the default department linked to the selected issue category and reviewed by that department's administrators.",
  },
  {
    id: "who-assigns",
    category: "Maintenance",
    question: "Who assigns maintenance staff?",
    answer:
      "Department administrators (or Super Admins) verify incoming reports and assign them to eligible maintenance technicians.",
  },
  {
    id: "staff-progress",
    category: "Maintenance",
    question: "How can staff update progress?",
    answer:
      "Maintenance technicians open 'Staff Tasks' (/staff/tasks), start work to move the status to IN_PROGRESS, and add work notes or comments.",
  },
  {
    id: "after-repair",
    category: "Maintenance",
    question: "What happens after repair?",
    answer:
      "Staff must upload mandatory AFTER photo evidence and completion notes to mark a ticket RESOLVED. If not reopened within 48 hours, the system automatically closes the ticket.",
  },
  // Community
  {
    id: "what-is-community",
    category: "Community",
    question: "What is the community section?",
    answer:
      "Campus Feed (/community) is a shared forum for students and staff to discuss campus maintenance observations, upvote posts, and comment—kept separate from official tickets unless escalated.",
  },
  {
    id: "create-post",
    category: "Community",
    question: "How do I create a post?",
    answer:
      "Visit Campus Feed (/community) and click 'New Post' (/community/create), select a category and building, add a description, and optionally attach images.",
  },
  {
    id: "can-comment",
    category: "Community",
    question: "Can I comment?",
    answer:
      "Yes. Authenticated users can comment and reply to threads on open community posts, as well as comment on their own maintenance reports.",
  },
  {
    id: "report-inappropriate",
    category: "Community",
    question: "How can I report inappropriate content?",
    answer:
      "Open a community post and use the report/flag option to submit a moderation report for administrator review.",
  },
  {
    id: "community-guidelines",
    category: "Community",
    question: "What are community guidelines?",
    answer:
      "Keep posts respectful, accurate, and focused on campus facilities—avoid personal attacks, spam, or uploading identifiable photos of individuals. See /community-guidelines for full details.",
  },
  // Account & Security
  {
    id: "change-profile",
    category: "Account & Security",
    question: "How do I change my profile?",
    answer:
      "Go to My Profile (/profile) or Settings (/settings) to update your display name and review your account role and department.",
  },
  {
    id: "change-password",
    category: "Account & Security",
    question: "How do I change my password?",
    answer:
      "For credential-based accounts, visit Settings (/settings) -> Security, or use the Forgot Password flow on the Sign In page (/login).",
  },
  {
    id: "control-notifications",
    category: "Account & Security",
    question: "How do I control notifications?",
    answer:
      "Visit Settings (/settings) -> Notifications to manage your in-app and email notification preferences.",
  },
  {
    id: "sign-out",
    category: "Account & Security",
    question: "How can I sign out?",
    answer:
      "Click the Sign Out button in the user menu in the top bar or at the bottom of the navigation sidebar.",
  },
  {
    id: "info-protected",
    category: "Account & Security",
    question: "How is my information protected?",
    answer:
      "All endpoints enforce server-side authentication and role-based access control. Uploaded photos are stored in private object storage and served only via short-lived signed URLs.",
  },
  // Technical Support
  {
    id: "upload-fails",
    category: "Technical Support",
    question: "What if uploading photos fails?",
    answer:
      "Check that your file is a supported image format (JPEG, PNG, WebP), within the maximum file size limit, and that your internet connection is stable. See /contact for upload troubleshooting steps.",
  },
  {
    id: "report-not-submit",
    category: "Technical Support",
    question: "What if my report does not submit?",
    answer:
      "Verify that all required fields (category, building, floor, room, and description) are filled out and that your session has not expired. Try refreshing or signing in again.",
  },
  {
    id: "cannot-sign-in",
    category: "Technical Support",
    question: "What if I cannot sign in?",
    answer:
      "Confirm you are using your permitted institutional email address or valid credentials. Use 'Forgot Password' on /login if you registered with an email and password.",
  },
  {
    id: "site-not-working",
    category: "Technical Support",
    question: "What should I do if the website is not working?",
    answer:
      "Check /api/health or try reloading the page. If issues persist, contact campus IT or facilities support via the Help & Support Center (/contact).",
  },
]

export default function FaqPage() {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedCategory, setSelectedCategory] = React.useState<FaqCategory>("All")
  const [openIds, setOpenIds] = React.useState<string[]>(["what-is"])

  const filteredFaqs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return FAQ_ITEMS.filter((item) => {
      const matchesCat = selectedCategory === "All" || item.category === selectedCategory
      const matchesQuery =
        !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
      return matchesCat && matchesQuery
    })
  }, [searchQuery, selectedCategory])

  const toggleItem = (id: string) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const expandAll = () => setOpenIds(filteredFaqs.map((f) => f.id))
  const collapseAll = () => setOpenIds([])

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <PageHeader
          title="Frequently Asked Questions"
          description="Search answers about reporting damage, tracking tickets, maintenance workflows, community guidelines, and account security."
        />

        {/* Search and Controls */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search FAQs (e.g., photos, SLA, status, password)..."
                className="pl-9 h-11"
                aria-label="Search frequently asked questions"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={expandAll} className="h-11 px-3 text-xs">
                Expand all
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={collapseAll} className="h-11 px-3 text-xs">
                Collapse all
              </Button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="FAQ categories">
            {FAQ_CATEGORIES.map((category) => {
              const active = selectedCategory === category
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors border",
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted"
                  )}
                >
                  {category}
                </button>
              )
            })}
          </div>
        </div>

        {/* FAQ Accordion List */}
        {filteredFaqs.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-10 text-center space-y-3">
            <HelpCircle className="h-8 w-8 text-muted-foreground mx-auto" />
            <h2 className="text-base font-semibold text-foreground">No matching questions found</h2>
            <p className="text-xs text-muted-foreground">
              Try a different keyword or browse all categories.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("")
                setSelectedCategory("All")
              }}
            >
              Reset filters
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredFaqs.map((item) => {
              const isOpen = openIds.includes(item.id)
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-border bg-card overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-muted/40 transition-colors min-h-[52px]"
                  >
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                        {item.category}
                      </span>
                      <div className="text-sm font-semibold text-foreground">{item.question}</div>
                    </div>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${item.id}`}
                      className="border-t border-border/60 bg-muted/20 px-5 py-4 text-xs sm:text-sm text-muted-foreground leading-relaxed"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Contact Support CTA */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">Still need help?</h2>
            <p className="text-xs text-muted-foreground">
              Visit the Help & Support Center for step-by-step guides, upload troubleshooting, and support contacts.
            </p>
          </div>
          <Button asChild className="gap-1.5 shrink-0">
            <Link href="/contact">
              <span>Visit Help Center</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </main>

      <PublicFooter />
    </div>
  )
}
