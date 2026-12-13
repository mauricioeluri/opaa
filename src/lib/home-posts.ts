import type { Post } from './api'

/**
 * The posts on the home page, newest first, with the cover story first: the
 * newest post that has an image, so the big slot never shows a placeholder.
 * Without any image the newest post leads.
 */
export function pickHomePosts(posts: Post[], limit: number): Post[] {
  const lead = posts.find((post) => post.image) ?? posts[0]
  if (!lead) return []
  return [lead, ...posts.filter((post) => post !== lead)].slice(0, limit)
}
