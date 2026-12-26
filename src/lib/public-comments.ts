// Keep legacy author email and private account fields out of the public blog.
export const publicComment = {
  id: true, content: true, authorName: true, createdAt: true, updatedAt: true,
  postId: true, gardenNoteId: true, parentId: true,
  author: { select: { name: true, avatar: true } },
} as const

export const discussion = {
  ...publicComment,
  replies: { select: publicComment, orderBy: { createdAt: 'asc' } },
} as const
