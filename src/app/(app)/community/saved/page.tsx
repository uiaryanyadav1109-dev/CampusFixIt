"use client"

import * as React from "react"
import Link from "next/link"
import { Bookmark, Info, ArrowRight } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"

interface SavedPostItem {
  id: string
  title: string
  description: string
  category: string
  building: string
  createdAt: string
}

const SAVED_POSTS_KEY = "campusfixit_saved_post_ids"

export default function SavedPostsPage() {
  const [savedIds, setSavedIds] = React.useState<string[]>([])
  const [posts, setPosts] = React.useState<SavedPostItem[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    let ids: string[] = []
    try {
      const raw = localStorage.getItem(SAVED_POSTS_KEY)
      if (raw) ids = JSON.parse(raw)
    } catch {
      ids = []
    }
    setSavedIds(ids)

    if (ids.length === 0) {
      setLoading(false)
      return
    }

    fetch("/api/v1/community/posts?pageSize=100")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data) => {
        const all: SavedPostItem[] = data.items || []
        setPosts(all.filter((p) => ids.includes(p.id)))
      })
      .finally(() => setLoading(false))
  }, [])

  const removeSaved = (id: string) => {
    const next = savedIds.filter((x) => x !== id)
    setSavedIds(next)
    setPosts((prev) => prev.filter((p) => p.id !== id))
    localStorage.setItem(SAVED_POSTS_KEY, JSON.stringify(next))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved Posts"
        description="Community posts you bookmarked on this browser."
      >
        <Button asChild variant="outline" size="sm">
          <Link href="/community">Browse Campus Feed</Link>
        </Button>
      </PageHeader>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex items-start gap-3 text-xs text-muted-foreground">
        <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
        <p>
          <strong className="text-foreground">Local Browser Bookmarks:</strong> Saved posts are currently stored locally in this browser. Server-synced cross-device bookmarks are planned for a future update.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-24 rounded-xl bg-muted animate-pulse" />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved posts yet"
          description="Explore the Campus Feed to read and follow campus facility discussions."
          actionLabel="Open Campus Feed"
          actionHref="/community"
        />
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <Card key={post.id} className="border-border bg-card">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] font-semibold text-primary">
                    {post.category} · {post.building}
                  </div>
                  <h3 className="text-sm font-bold text-foreground truncate">{post.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{post.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeSaved(post.id)} className="text-xs">
                    Remove
                  </Button>
                  <Button asChild variant="outline" size="sm" className="gap-1 text-xs">
                    <Link href={`/community/${post.id}`}>
                      <span>View</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
