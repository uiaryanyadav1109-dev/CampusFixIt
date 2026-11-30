"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  ThumbsUp,
  MessageSquare,
  MapPin,
  Tag,
  Pin,
  Lock,
  Send,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wrench
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card"

export default function CommunityPostDetailPage() {
  const params = useParams()
  const router = useRouter()
  const postId = params.id as string

  const [post, setPost] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(true)
  const [commentText, setCommentText] = React.useState("")
  const [isSubmittingComment, setIsSubmittingComment] = React.useState(false)
  const [replyToId, setReplyToId] = React.useState<string | null>(null)
  const [replyText, setReplyText] = React.useState("")
  const [toastMessage, setToastMessage] = React.useState<string | null>(null)

  // Official Conversion Modal State
  const [isConverting, setIsConverting] = React.useState(false)
  const [convertPriority, setConvertPriority] = React.useState("NORMAL")
  const [isConvertingLoading, setIsConvertingLoading] = React.useState(false)

  // Official Response State
  const [officialResponseText, setOfficialResponseText] = React.useState("")
  const [isSubmittingOfficial, setIsSubmittingOfficial] = React.useState(false)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3500)
  }

  const loadPost = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}`)
      const data = await res.json()
      if (res.ok) {
        setPost(data)
      } else {
        router.push("/community")
      }
    } catch (err) {
      console.warn("Failed to fetch post:", err)
    } finally {
      setLoading(false)
    }
  }, [postId, router])

  React.useEffect(() => {
    loadPost()
  }, [loadPost])

  const handleToggleLike = async () => {
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}/likes`, { method: "POST" })
      const data = await res.json()
      setPost((prev: any) => ({
        ...prev,
        isLikedByMe: data.isLiked,
        likesCount: data.likesCount,
      }))
    } catch (err) {
      console.error("Like error:", err)
    }
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim()) return

    setIsSubmittingComment(true)
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentText.trim() }),
      })
      if (res.ok) {
        setCommentText("")
        loadPost()
        showToast("Comment published.")
      }
    } catch (err) {
      console.error("Comment error:", err)
    } finally {
      setIsSubmittingComment(false)
    }
  }

  const handleAddReply = async (parentId: string) => {
    if (!replyText.trim()) return
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText.trim(), parentId }),
      })
      if (res.ok) {
        setReplyText("")
        setReplyToId(null)
        loadPost()
        showToast("Reply published.")
      }
    } catch (err) {
      console.error("Reply error:", err)
    }
  }

  // Conversion to official maintenance ticket
  const handleConfirmConversion = async () => {
    setIsConvertingLoading(true)
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}/convert-to-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priority: convertPriority }),
      })
      const data = await res.json()
      if (res.ok) {
        showToast(`Official ticket ${data.ticketNo} generated!`)
        setIsConverting(false)
        loadPost()
      } else {
        showToast(data.error?.message || "Failed to convert post")
      }
    } catch (err) {
      console.error("Conversion error:", err)
    } finally {
      setIsConvertingLoading(false)
    }
  }

  // Moderation toggles (Admin/SuperAdmin)
  const handleTogglePin = async () => {
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPinned: !post.isPinned }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        showToast(body?.error?.message || "Failed to update pin status.")
        return
      }
      loadPost()
      showToast(post.isPinned ? "Post unpinned." : "Post pinned to top.")
    } catch (err) {
      console.error("Pin error:", err)
      showToast("Failed to update pin status.")
    }
  }

  const handleToggleLock = async () => {
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isLocked: !post.isLocked }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        showToast(body?.error?.message || "Failed to update lock status.")
        return
      }
      loadPost()
      showToast(post.isLocked ? "Discussion unlocked." : "Discussion locked.")
    } catch (err) {
      console.error("Lock error:", err)
      showToast("Failed to update lock status.")
    }
  }

  const handleOfficialResponse = async () => {
    if (!officialResponseText.trim()) return
    setIsSubmittingOfficial(true)
    try {
      const res = await fetch(`/api/v1/community/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ officialResponse: officialResponseText.trim() }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        showToast(body?.error?.message || "Failed to publish official response.")
        return
      }
      setOfficialResponseText("")
      loadPost()
      showToast("Official response published.")
    } catch (err) {
      console.error("Response error:", err)
      showToast("Failed to publish official response.")
    } finally {
      setIsSubmittingOfficial(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!post) return null

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 rounded-lg bg-foreground text-background px-4 py-2.5 text-xs font-semibold shadow-lg animate-in fade-in">
          {toastMessage}
        </div>
      )}

      {/* Back button */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <Link href="/community">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Community Feed</span>
          </Link>
        </Button>

        {/* Conversion Action Button */}
        {!post.linkedReport ? (
          <Button
            size="sm"
            onClick={() => setIsConverting(true)}
            className="gap-2 text-xs font-semibold bg-primary text-primary-foreground shadow-xs"
          >
            <Wrench className="h-4 w-4" />
            <span>Convert to Official Ticket</span>
          </Button>
        ) : (
          <Button size="sm" variant="outline" asChild className="gap-2 text-xs font-semibold border-primary/30 text-primary">
            <Link href={`/reports/${post.linkedReport.id}`}>
              <ShieldCheck className="h-4 w-4" />
              <span>View Official Ticket: {post.linkedReport.ticketNo}</span>
            </Link>
          </Button>
        )}
      </div>

      {/* Main Post Card */}
      <Card className="border border-border bg-card shadow-xs">
        <CardHeader className="pb-3 space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
                {post.author.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-foreground">{post.author.name}</span>
                  <span className="text-[10px] bg-muted px-2 py-0.5 rounded text-muted-foreground font-semibold">
                    {post.author.role}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  Published {new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            </div>

            {/* Moderation Controls (Admin/SuperAdmin) */}
            {post.canModerate && (
              <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/50">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleTogglePin}
                  className={`h-7 px-2 text-[11px] font-semibold ${post.isPinned ? "text-primary" : "text-muted-foreground"}`}
                >
                  <Pin className="h-3 w-3 mr-1" />
                  <span>{post.isPinned ? "Unpin" : "Pin"}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleToggleLock}
                  className={`h-7 px-2 text-[11px] font-semibold ${post.isLocked ? "text-destructive" : "text-muted-foreground"}`}
                >
                  <Lock className="h-3 w-3 mr-1" />
                  <span>{post.isLocked ? "Unlock" : "Lock"}</span>
                </Button>
              </div>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-foreground leading-tight">{post.title}</h1>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted/60 px-2.5 py-1 rounded font-medium">
              <Tag className="h-3 w-3" /> {post.category}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted/60 px-2.5 py-1 rounded font-medium">
              <MapPin className="h-3 w-3" /> {post.building} {post.locationDetails ? `(${post.locationDetails})` : ""}
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{post.description}</p>

          {/* Genuine Photographs Gallery */}
          {post.attachments && post.attachments.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {post.attachments.map((att: any) => (
                <a key={att.id} href={att.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-border group">
                  <img
                    src={att.url}
                    alt="Genuine evidence"
                    className="h-44 w-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </a>
              ))}
            </div>
          )}

          {/* Official Estates Response */}
          {post.officialResponse && (
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-xs sm:text-sm">
              <span className="font-bold text-primary block mb-1 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4" /> Official Campus Estates Response:
              </span>
              <p className="text-foreground italic">{post.officialResponse}</p>
            </div>
          )}

          {/* Admin Response Composer */}
          {post.canModerate && !post.officialResponse && (
            <div className="p-3 rounded-lg border border-dashed border-primary/30 bg-primary/5 space-y-2">
              <span className="text-xs font-bold text-primary flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" /> Add Official Response (Administrator Only)
              </span>
              <Textarea
                placeholder="State official actions taken, scheduled repairs, or administrative resolution..."
                value={officialResponseText}
                onChange={(e) => setOfficialResponseText(e.target.value)}
                rows={2}
                className="text-xs bg-card"
              />
              <Button
                size="sm"
                onClick={handleOfficialResponse}
                disabled={isSubmittingOfficial}
                className="text-xs font-semibold"
              >
                {isSubmittingOfficial ? "Publishing..." : "Publish Official Response"}
              </Button>
            </div>
          )}
        </CardContent>

        <CardFooter className="border-t border-border/50 pt-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={handleToggleLike}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
                post.isLikedByMe ? "bg-primary/10 text-primary font-bold" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <ThumbsUp className={`h-4 w-4 ${post.isLikedByMe ? "fill-current" : ""}`} />
              <span>{post.likesCount} Acknowledged</span>
            </button>
            <span className="text-muted-foreground flex items-center gap-1">
              <MessageSquare className="h-4 w-4" />
              <span>{post.commentsCount} Comments</span>
            </span>
          </div>
        </CardFooter>
      </Card>

      {/* Discussion & Comments Section */}
      <div className="space-y-4 pt-4">
        <h2 className="text-base font-bold text-foreground flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          <span>Discussion ({post.comments?.length || 0})</span>
        </h2>

        {/* Comment Composer */}
        {!post.isLocked ? (
          <Card className="border border-border bg-card p-4">
            <form onSubmit={handleAddComment} className="space-y-3">
              <Textarea
                placeholder="Share your thoughts, confirm if you also experienced this, or provide updates..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                rows={3}
                className="text-xs sm:text-sm"
                required
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={isSubmittingComment} className="gap-1.5 text-xs font-semibold">
                  {isSubmittingComment ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>Post Comment</span>
                </Button>
              </div>
            </form>
          </Card>
        ) : (
          <div className="p-3 rounded-lg bg-muted text-center text-xs font-medium text-muted-foreground">
            This discussion has been locked by an administrator.
          </div>
        )}

        {/* Comments List */}
        <div className="space-y-3">
          {post.comments?.map((comment: any) => (
            <Card key={comment.id} className="border border-border/70 bg-card p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-foreground">{comment.author.name}</span>
                  <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                    {comment.author.role}
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {new Date(comment.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              </div>

              <p className="text-xs text-foreground leading-relaxed">{comment.body}</p>

              {/* Reply Button */}
              {!post.isLocked && (
                <div className="pt-1">
                  <button
                    onClick={() => setReplyToId(replyToId === comment.id ? null : comment.id)}
                    className="text-[11px] text-primary font-semibold hover:underline"
                  >
                    Reply
                  </button>

                  {replyToId === comment.id && (
                    <div className="mt-2 flex gap-2">
                      <Input
                        placeholder="Write a reply..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        className="text-xs h-8"
                      />
                      <Button size="sm" onClick={() => handleAddReply(comment.id)} className="h-8 text-xs font-semibold">
                        Reply
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Nested Replies */}
              {comment.replies && comment.replies.length > 0 && (
                <div className="ml-4 pl-3 border-l-2 border-border/80 space-y-2 pt-2 mt-2">
                  {comment.replies.map((reply: any) => (
                    <div key={reply.id} className="text-xs space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">{reply.author.name}</span>
                        <span className="text-[10px] bg-muted px-1 py-0.2 rounded text-muted-foreground">
                          {reply.author.role}
                        </span>
                      </div>
                      <p className="text-muted-foreground">{reply.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>

      {/* Official Maintenance Conversion Modal */}
      {isConverting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <Card className="w-full max-w-md border border-border bg-card shadow-xl animate-in fade-in zoom-in-95">
            <CardHeader className="pb-2">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Wrench className="h-4 w-4 text-primary" />
                <span>Convert to Official Maintenance Report</span>
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                This will create a formal tracked work order ticket inside CampusFixIt estates management using this discussion's genuine details and photos.
              </p>
            </CardHeader>
            <CardContent className="space-y-3 pt-2">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">
                  Urgency / Priority
                </label>
                <select
                  value={convertPriority}
                  onChange={(e) => setConvertPriority(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-card px-3 text-xs font-semibold text-foreground"
                >
                  <option value="NORMAL">Normal Maintenance (SLA: 5 Days)</option>
                  <option value="HIGH">High Priority (SLA: 3 Days)</option>
                  <option value="CRITICAL">Critical Emergency (SLA: 24 Hours)</option>
                </select>
              </div>

              <div className="rounded-lg bg-muted/40 p-2.5 text-[11px] text-muted-foreground border border-border/50">
                <strong>Attached Evidence:</strong> {post.attachments?.length || 0} genuine photographs will automatically be attached to the official ticket.
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button variant="ghost" size="sm" onClick={() => setIsConverting(false)} disabled={isConvertingLoading}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleConfirmConversion} disabled={isConvertingLoading} className="font-semibold text-xs">
                {isConvertingLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                <span>Confirm & Generate Ticket</span>
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </div>
  )
}
