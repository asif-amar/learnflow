import { Platform } from 'react-native';
import type { Post } from '@learnflow/shared';

const LOCALHOST = Platform.select({
  android: '10.0.2.2',
  ios: 'localhost',
  default: 'localhost',
});
// Tunnel URL for physical device testing (localtunnel)
const API_URL = `https://proud-waves-enjoy.loca.lt`;

/** Prepend backend URL to relative paths (e.g. /public/posts/...) */
function resolveUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_URL}${url}`;
}

/**
 * Maps a raw API post (Prisma schema) to the frontend Post interface.
 * Used across feed store, saved tab, and post detail screen.
 */
export function mapApiPost(raw: any): Post {
  const reactionCounts = raw.reactionCounts as Record<string, number> | undefined;
  const totalReactions = reactionCounts
    ? Object.values(reactionCounts).reduce((a, b) => a + b, 0)
    : 0;

  const rawUrls: string[] = raw.mediaUrls || [];
  const resolvedUrls = rawUrls.map(resolveUrl);

  return {
    id: raw.id,
    type: raw.type,
    topic: raw.topic?.name || 'General',
    title: raw.title,
    description: raw.description || '',
    content: typeof raw.content === 'object' ? JSON.stringify(raw.content) : (raw.content as string),
    mediaUrl: resolvedUrls[0] || '',
    mediaUrls: resolvedUrls,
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
