"use client"

import * as React from "react"
import Link from "next/link"
import { 
  MessageSquareShare, 
  Plus, 
  Search, 
  ThumbsUp, 
  MessageSquare, 
  MapPin, 
  Tag, 
  Pin, 
  Lock, 
  ArrowRight,
  ShieldCheck,
  Share2,
  Sparkles
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card"
import { PageHeader } from "@/components/PageHeader"
import { COMMUNITY_CATEGORIES } from "@/lib/community-categories"

interface CommunityPostItem {
  id: string
  title: string
  description: string
  category: string
  building: string
  locationDetails?: string
  isPinned: boolean
  isLocked: boolean
  createdAt: string
  author: {
    id: string
    name: string
    role: string
    department?: { name: string }
  }
  attachments: Array<{ id: string; url: string }>
  linkedReport?: {
    id: string
    ticketNo: string
    status: string
    priority: string
  }
  commentsCount: number
  likesCount: number
  isLikedByMe: boolean
  officialResponse?: string
}

export default function CommunityFeedPage() {
  const [posts, setPosts] = React.useState<CommunityPostItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [search, setSearch] = React.useState("")
  const [selectedCategory, setSelectedCategory] = React.useState("All")
  const [sortOption, setSortOption] = React.useState<"latest" | "discussed" | "acknowledged">("latest")
  const [toastMessage, setToastMessage] = React.useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3500)
  }

  const fetchFeed = React.useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedCategory !== "All") params.set("category", selectedCategory)
      if (search.trim()) params.set("q", search.trim())
      params.set("sort", sortOption)

      const res = await fetch(`/api/v1/community/posts?${params.toString()}`)
      if (!res.ok) {
        showToast("Unable to load community feed.")
        return
      }
      const data = await res.json()
      if (data.items) {
        setPosts(data.items)
      }
    } catch (err) {
      console.warn("Failed to load community feed:", err)
      showToast("Unable to reach community feed.")
    } finally {
      setLoading(false)
    }
  }, [selectedCategory, search, sortOption])

  React.useEffect(() => {
    fetchFeed()
  }, [fetchFeed])

  const handleToggleLike = async (postId: string) => {
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}/likes`, { method: "POST" })
      if (!res.ok) {
        showToast("Unable to update acknowledgement.")
        return
      }
      const data = await res.json()
      if (typeof data.isLiked === "boolean" && typeof data.likesCount === "number") {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, isLikedByMe: data.isLiked, likesCount: data.likesCount } : p
          )
        )
      }
    } catch (err) {
      console.error("Like toggle error:", err)
      showToast("Unable to update acknowledgement.")
    }
  }

  const handleShare = (postId: string) => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(`${window.location.origin}/community/${postId}`)
      showToast("Link copied to clipboard!")
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <PageHeader
        title="Campus Community Feed"
        description="Discuss campus infrastructure, flag property repairs, share ideas, and convert issues to official maintenance tickets."
      >
        <Button asChild className="gap-2 font-semibold shadow-xs">
          <Link href="/community/create">
            <Plus className="h-4 w-4" />
            <span>Create Post</span>
          </Link>
        </Button>
      </PageHeader>

      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-lg bg-foreground text-background px-4 py-2.5 text-xs font-semibold shadow-lg animate-in fade-in slide-in-from-bottom-2">
          {toastMessage}
        </div>
      )}

      {/* Search & Sort Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search discussions, infrastructure issues, suggestions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs sm:text-sm h-10"
          />
        </div>
        <select
          value={sortOption}
          onChange={(e) => setSortOption(e.target.value as any)}
          className="h-10 rounded-md border border-input bg-card px-3 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring shadow-2xs"
          aria-label="Sort discussions"
        >
          <option value="latest">Latest Discussions</option>
          <option value="discussed">Most Discussed</option>
          <option value="acknowledged">Most Acknowledged</option>
        </select>
      </div>

      {/* Categories Horizontal Scroll */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {COMMUNITY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              selectedCategory === cat
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Posts Stream */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-xl border border-border bg-card/60 animate-pulse p-5" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <MessageSquareShare className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-base font-bold text-foreground">No discussions found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Be the first to share an observation, request a repair, or propose an improvement for our campus!
          </p>
          <Button asChild size="sm" className="mt-4 gap-2">
            <Link href="/community/create">
              <Plus className="h-4 w-4" />
              <span>Create First Post</span>
            </Link>
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <Card key={post.id} className="border border-border/80 bg-card hover:border-primary/40 transition-all shadow-2xs">
              <CardHeader className="pb-2 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                      {post.author.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-foreground">{post.author.name}</span>
                        <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground font-semibold">
                          {post.author.role}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {post.isPinned && (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
                        <Pin className="h-3 w-3" /> Pinned
                      </span>
                    )}
                    {post.isLocked && (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                        <Lock className="h-3 w-3" /> Locked
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <Link href={`/community/${post.id}`} className="hover:text-primary transition-colors">
                    <h2 className="text-base font-bold text-foreground leading-snug">{post.title}</h2>
                  </Link>
                  <p className="text-xs text-muted-foreground line-clamp-3 mt-1.5 leading-relaxed">
                    {post.description}
                  </p>
                </div>
              </CardHeader>

              {/* Location & Category Badges */}
              <CardContent className="py-2 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded font-medium">
                    <Tag className="h-3 w-3" /> {post.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted/60 px-2 py-0.5 rounded font-medium">
                    <MapPin className="h-3 w-3" /> {post.building} {post.locationDetails ? `(${post.locationDetails})` : ""}
                  </span>

                  {post.linkedReport && (
                    <Link
                      href={`/reports/${post.linkedReport.id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20 hover:bg-primary/20 transition-colors"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      <span>Official Ticket: {post.linkedReport.ticketNo}</span>
                      <span className="font-mono text-[10px]">({post.linkedReport.status})</span>
                    </Link>
                  )}
                </div>

                {/* Genuine Attached Photographs Gallery */}
                {post.attachments && post.attachments.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                    {post.attachments.map((att) => (
                      <a key={att.id} href={att.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-border group">
                        <img
                          src={att.url}
                          alt="Genuine evidence"
                          className="h-28 w-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </a>
                    ))}
                  </div>
                )}

                {/* Official Response Banner if any */}
                {post.officialResponse && (
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs">
                    <span className="font-bold text-primary block mb-0.5 flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" /> Official Estates Response:
                    </span>
                    <p className="text-foreground italic">{post.officialResponse}</p>
                  </div>
                )}
              </CardContent>

              <CardFooter className="pt-2 border-t border-border/50 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleToggleLike(post.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                      post.isLikedByMe ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground hover:bg-muted"
                    }`}
                    aria-label="Acknowledge or like this post"
                  >
                    <ThumbsUp className={`h-3.5 w-3.5 ${post.isLikedByMe ? "fill-current" : ""}`} />
                    <span>{post.likesCount}</span>
                  </button>

                  <Link
                    href={`/community/${post.id}`}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-muted-foreground hover:bg-muted transition-colors"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{post.commentsCount} comments</span>
                  </Link>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleShare(post.id)}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                    title="Share link"
                    aria-label="Share discussion link"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  <Button variant="ghost" size="sm" asChild className="gap-1 text-xs text-primary font-semibold">
                    <Link href={`/community/${post.id}`}>
                      <span>Join Discussion</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
