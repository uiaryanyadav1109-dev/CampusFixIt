/**
 * src/lib/community-mock-store.ts
 *
 * In-memory fallback repository for Campus Community Feed posts,
 * comments, and acknowledgements (likes) when database is in demo/offline mode.
 */

export interface MockCommunityComment {
  id: string
  postId: string
  authorId: string
  body: string
  parentId: string | null
  status: 'ACTIVE' | 'HIDDEN'
  createdAt: string
  author: {
    id: string
    name: string
    role: string
  }
  replies?: MockCommunityComment[]
}

export interface MockCommunityPost {
  id: string
  title: string
  description: string
  category: string
  building: string
  locationDetails?: string | null
  isPinned: boolean
  isLocked: boolean
  status: 'ACTIVE' | 'HIDDEN' | 'REMOVED'
  officialResponse?: string | null
  createdAt: string
  updatedAt: string
  authorId: string
  author: {
    id: string
    name: string
    role: string
    department?: { name: string }
  }
  attachments: Array<{ id: string; key: string; url: string }>
  linkedReport?: {
    id: string
    ticketNo: string
    status: string
    priority: string
  } | null
  commentsCount: number
  likesCount: number
  likes: string[] // userIds of who liked
  comments: MockCommunityComment[]
}

const INITIAL_MOCK_POSTS: MockCommunityPost[] = [
  {
    id: "post-101",
    title: "Lecture Hall 4 ceiling fan wobbling dangerously and screeching",
    description: "During the 11 AM physics lecture in LH-4, the center ceiling fan began shaking violently with a high-pitched grinding sound. Students sitting in Rows 2-4 had to vacate their seats for safety.",
    category: "Electrical Issues",
    building: "Academic Block A",
    locationDetails: "Second Floor, Lecture Hall 4, Center Fan",
    isPinned: true,
    isLocked: false,
    status: "ACTIVE",
    officialResponse: "Facilities team has dispatched an electrical maintenance technician to replace the ball bearing assembly today.",
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    authorId: "user-priya",
    author: {
      id: "user-priya",
      name: "Dr. Priya Sharma",
      role: "FACULTY",
      department: { name: "Physics Department" },
    },
    attachments: [
      {
        id: "att-1",
        key: "community/lh4-fan.jpg",
        url: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
      },
    ],
    linkedReport: {
      id: "rep-101",
      ticketNo: "CPD-2026-00041",
      status: "IN_PROGRESS",
      priority: "CRITICAL",
    },
    likesCount: 29,
    likes: ["user-student-1", "user-student-2"],
    commentsCount: 3,
    comments: [
      {
        id: "comm-1",
        postId: "post-101",
        authorId: "user-student-1",
        body: "Can confirm, it was vibrating so much the light fixture next to it was trembling too.",
        parentId: null,
        status: "ACTIVE",
        createdAt: new Date(Date.now() - 3600000 * 2.5).toISOString(),
        author: { id: "user-student-1", name: "Aryan Yadav", role: "STUDENT" },
        replies: [],
      },
      {
        id: "comm-2",
        postId: "post-101",
        authorId: "user-admin-1",
        body: "Work order CPD-2026-00041 has been created and assigned to staff technician Ramesh Kumar.",
        parentId: null,
        status: "ACTIVE",
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        author: { id: "user-admin-1", name: "Campus Operations Admin", role: "ADMIN" },
        replies: [],
      },
      {
        id: "comm-3",
        postId: "post-101",
        authorId: "user-student-3",
        body: "Thank you for the quick response! Much appreciated.",
        parentId: null,
        status: "ACTIVE",
        createdAt: new Date(Date.now() - 3600000 * 1.5).toISOString(),
        author: { id: "user-student-3", name: "Kavita Rao", role: "STUDENT" },
        replies: [],
      },
    ],
  },
  {
    id: "post-102",
    title: "Broken water cooler dispensing cloudy warm water",
    description: "The AquaGuard cooler near Chemistry Lab B-101 has stopped cooling and the water has a chalky appearance. Many students from morning labs use this cooler.",
    category: "Plumbing and Water",
    building: "Academic Block B",
    locationDetails: "Ground Floor near Chemistry Lab B-101",
    isPinned: false,
    isLocked: false,
    status: "ACTIVE",
    officialResponse: null,
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    authorId: "user-aryan",
    author: {
      id: "user-aryan",
      name: "Aryan Yadav",
      role: "STUDENT",
      department: { name: "Computer Science" },
    },
    attachments: [
      {
        id: "att-2",
        key: "community/water-cooler.jpg",
        url: "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80",
      },
    ],
    linkedReport: {
      id: "rep-102",
      ticketNo: "CPD-2026-00042",
      status: "ASSIGNED",
      priority: "HIGH",
    },
    likesCount: 18,
    likes: ["user-student-2"],
    commentsCount: 2,
    comments: [
      {
        id: "comm-4",
        postId: "post-102",
        authorId: "user-student-4",
        body: "Same issue happened last month with the filter cartridge needing replacement.",
        parentId: null,
        status: "ACTIVE",
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        author: { id: "user-student-4", name: "Rohan Das", role: "STUDENT" },
        replies: [],
      },
    ],
  },
  {
    id: "post-103",
    title: "Central Library 2nd floor Wi-Fi dead zone during peak hours",
    description: "The Wi-Fi access point in the study cubicles (cubicles 14 to 28) on the second floor drops connections constantly between 2 PM and 5 PM. Speed test shows 0.4 Mbps or no DNS resolution.",
    category: "Internet and Networking",
    building: "Central Library",
    locationDetails: "Second floor, Reference Section, Cubicles 14-28",
    isPinned: false,
    isLocked: false,
    status: "ACTIVE",
    officialResponse: "IT Services has scheduled an AP firmware update and RF recalibration tonight at 9 PM.",
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    authorId: "user-sneha",
    author: {
      id: "user-sneha",
      name: "Sneha Roy",
      role: "STUDENT",
      department: { name: "Electronics & Comm." },
    },
    attachments: [],
    linkedReport: null,
    likesCount: 44,
    likes: ["user-aryan", "user-priya"],
    commentsCount: 4,
    comments: [
      {
        id: "comm-5",
        postId: "post-103",
        authorId: "user-it-admin",
        body: "We have tracked this to high client contention on the 2.4GHz band. New dual-band Wi-Fi 6 access point is scheduled for installation.",
        parentId: null,
        status: "ACTIVE",
        createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
        author: { id: "user-it-admin", name: "IT Network Services", role: "ADMIN" },
        replies: [],
      },
    ],
  },
  {
    id: "post-104",
    title: "Projector HDMI keystone port broken in Room A-201",
    description: "The wall plate HDMI connector has pushed inwards into the drywall cavity. Laptops cannot plug in for lecture presentations. Faculty currently using a temporary wireless dongle.",
    category: "Classroom Problems",
    building: "Academic Block A",
    locationDetails: "Room A-201 (Classroom), Podium Wallplate",
    isPinned: false,
    isLocked: false,
    status: "ACTIVE",
    officialResponse: "Work completed and tested by Sanjay Patel (Staff).",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    authorId: "user-prof-rajesh",
    author: {
      id: "user-prof-rajesh",
      name: "Prof. Rajesh Verma",
      role: "FACULTY",
      department: { name: "Mechanical Engineering" },
    },
    attachments: [
      {
        id: "att-4",
        key: "community/hdmi-plate.jpg",
        url: "https://images.unsplash.com/photo-1517430816045-df4b7de11d1d?auto=format&fit=crop&w=800&q=80",
      },
    ],
    linkedReport: {
      id: "rep-104",
      ticketNo: "CPD-2026-00044",
      status: "RESOLVED",
      priority: "NORMAL",
    },
    likesCount: 16,
    likes: [],
    commentsCount: 1,
    comments: [],
  },
  {
    id: "post-105",
    title: "Damaged desk chairs with protruding screws in Seminar Room B-102",
    description: "Several wooden lecture chairs in Row 5 have loose armrests and exposed sharp screw tips that have torn backpacks and clothing.",
    category: "Furniture and Equipment",
    building: "Academic Block B",
    locationDetails: "Room B-102 (Auditorium / Seminar Hall), Row 5 Seats 12-16",
    isPinned: false,
    isLocked: false,
    status: "ACTIVE",
    officialResponse: null,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    authorId: "user-vikram",
    author: {
      id: "user-vikram",
      name: "Vikram Singh",
      role: "STUDENT",
      department: { name: "Civil Engineering" },
    },
    attachments: [],
    linkedReport: null,
    likesCount: 11,
    likes: [],
    commentsCount: 0,
    comments: [],
  },
]

// Mutable in-memory store so posts created during a session appear immediately
const communityStore: MockCommunityPost[] = [...INITIAL_MOCK_POSTS]

export function getMockCommunityPosts(params: {
  category?: string | null
  building?: string | null
  sort?: string | null
  q?: string | null
  userRole?: string
  currentUserId?: string
}) {
  let list = communityStore.filter((post) => {
    if (params.userRole === 'ADMIN' || params.userRole === 'SUPER_ADMIN') {
      return post.status === 'ACTIVE' || post.status === 'HIDDEN'
    }
    return post.status === 'ACTIVE'
  })

  if (params.category && params.category !== 'ALL' && params.category !== 'All') {
    list = list.filter((p) => p.category.toLowerCase() === params.category!.toLowerCase())
  }

  if (params.building && params.building !== 'ALL' && params.building !== 'All') {
    list = list.filter((p) => p.building.toLowerCase() === params.building!.toLowerCase())
  }

  if (params.q) {
    const qLower = params.q.toLowerCase()
    list = list.filter(
      (p) =>
        p.title.toLowerCase().includes(qLower) ||
        p.description.toLowerCase().includes(qLower) ||
        p.building.toLowerCase().includes(qLower)
    )
  }

  if (params.sort === 'discussed') {
    list.sort((a, b) => b.commentsCount - a.commentsCount)
  } else if (params.sort === 'acknowledged') {
    list.sort((a, b) => b.likesCount - a.likesCount)
  } else {
    // Default: pinned first, then latest
    list.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }

  return list.map((post) => ({
    id: post.id,
    title: post.title,
    description: post.description,
    category: post.category,
    building: post.building,
    locationDetails: post.locationDetails,
    isPinned: post.isPinned,
    isLocked: post.isLocked,
    status: post.status,
    officialResponse: post.officialResponse,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    author: post.author,
    attachments: post.attachments,
    linkedReport: post.linkedReport,
    commentsCount: post.commentsCount,
    likesCount: post.likesCount,
    isLikedByMe: params.currentUserId ? post.likes.includes(params.currentUserId) : false,
    canModerate: params.userRole === 'ADMIN' || params.userRole === 'SUPER_ADMIN',
    canEdit: post.authorId === params.currentUserId || params.userRole === 'SUPER_ADMIN',
  }))
}

export function getMockCommunityPostById(id: string, currentUserId?: string, userRole?: string) {
  const post = communityStore.find((p) => p.id === id)
  if (!post) return null

  return {
    ...post,
    isLikedByMe: currentUserId ? post.likes.includes(currentUserId) : false,
    canModerate: userRole === 'ADMIN' || userRole === 'SUPER_ADMIN',
    canEdit: post.authorId === currentUserId || userRole === 'SUPER_ADMIN',
  }
}

export function addMockCommunityPost(data: {
  title: string
  description: string
  category: string
  building: string
  locationDetails?: string | null
  mediaKeys?: string[]
  author: {
    id: string
    name: string
    role: string
    department?: { name: string }
  }
}): MockCommunityPost {
  const newPost: MockCommunityPost = {
    id: `post-${Date.now()}`,
    title: data.title,
    description: data.description,
    category: data.category,
    building: data.building,
    locationDetails: data.locationDetails || null,
    isPinned: false,
    isLocked: false,
    status: "ACTIVE",
    officialResponse: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    authorId: data.author.id,
    author: data.author,
    attachments: (data.mediaKeys || []).map((key, i) => ({
      id: `att-${Date.now()}-${i}`,
      key,
      url: key.startsWith('http') ? key : `/api/v1/uploads/file?key=${encodeURIComponent(key)}`,
    })),
    linkedReport: null,
    commentsCount: 0,
    likesCount: 0,
    likes: [],
    comments: [],
  }

  communityStore.unshift(newPost)
  return newPost
}

export function toggleMockCommunityLike(postId: string, userId: string): { isLiked: boolean; likesCount: number } | null {
  const post = communityStore.find((p) => p.id === postId)
  if (!post) return null

  const index = post.likes.indexOf(userId)
  let isLiked = false
  if (index >= 0) {
    post.likes.splice(index, 1)
    post.likesCount = Math.max(0, post.likesCount - 1)
    isLiked = false
  } else {
    post.likes.push(userId)
    post.likesCount += 1
    isLiked = true
  }

  return { isLiked, likesCount: post.likesCount }
}

export function addMockCommunityComment(
  postId: string,
  author: { id: string; name: string; role: string },
  body: string,
  parentId?: string | null
): MockCommunityComment | null {
  const post = communityStore.find((p) => p.id === postId)
  if (!post) return null

  const comment: MockCommunityComment = {
    id: `comm-${Date.now()}`,
    postId,
    authorId: author.id,
    body,
    parentId: parentId || null,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
    author,
    replies: [],
  }

  if (parentId) {
    const parent = post.comments.find((c) => c.id === parentId)
    if (parent) {
      if (!parent.replies) parent.replies = []
      parent.replies.push(comment)
    } else {
      post.comments.push(comment)
    }
  } else {
    post.comments.push(comment)
  }

  post.commentsCount += 1
  return comment
}
