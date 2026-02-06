import type { Post } from '@learnflow/shared';

/**
 * Maps a raw API post (Prisma schema) to the frontend Post interface.
 * Used across feed store, saved tab, and post detail screen.
 */
export function mapApiPost(raw: any): Post {
  const reactionCounts = raw.reactionCounts as Record<string, number> | undefined;
  const totalReactions = reactionCounts
    ? Object.values(reactionCounts).reduce((a, b) => a + b, 0)
    : 0;

  return {
    id: raw.id,
    type: raw.type,
    topic: raw.topic?.name || 'General',
    title: raw.title,
    description: raw.description || '',
    content: typeof raw.content === 'object' ? JSON.stringify(raw.content) : (raw.content as string),
    mediaUrl: raw.mediaUrls?.[0] || '',
    mediaUrls: raw.mediaUrls || [],
    likes: totalReactions,
    saves: raw.isSaved ? 1 : 0,
    shares: 0,
    isSaved: raw.isSaved,
    userReaction: raw.userReaction,
    createdAt: typeof raw.createdAt === 'string'
      ? raw.createdAt
      : new Date(raw.createdAt || Date.now()).toISOString(),
    difficulty: raw.difficulty,
    tags: raw.tags || [],
    sourceLabel: 'LearnFlow',
  };
}
