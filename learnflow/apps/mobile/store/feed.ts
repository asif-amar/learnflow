import { create } from 'zustand';
import type { Post, ViewMetrics, SwipeSpeed, ReactionType } from '@learnflow/shared';
import { FEED_CONFIG } from '@learnflow/shared';
import { apiClient, getDeviceId } from '@/lib/api';
import { mapApiPost } from '@/lib/mapPost';

interface ActiveMetrics {
  startTime: number;
  replays: number;
  expandedDescription: boolean;
}

interface FeedStore {
  posts: Post[];
  currentIndex: number;
  isLoading: boolean;
  hasMore: boolean;
  activeMetrics: Map<string, ActiveMetrics>;

  fetchNextPage: () => void;
  setCurrentIndex: (index: number) => void;
  startTracking: (postId: string) => void;
  markExpanded: (postId: string) => void;
  markReplay: (postId: string) => void;
  finalizeView: (postId: string, completed: boolean, swipeSpeed: SwipeSpeed) => void;
  setPostReaction: (postId: string, type: ReactionType | null) => void;
  toggleSave: (postId: string) => void;
  sharePost: (postId: string) => void;
}

function sumReactionCounts(counts?: Record<string, number>): number {
  if (!counts) return 0;
  return Object.values(counts).reduce((a, b) => a + b, 0);
}

export const useFeedStore = create<FeedStore>((set, get) => ({
  posts: [],
  currentIndex: 0,
  isLoading: false,
  hasMore: true,
  activeMetrics: new Map(),

  fetchNextPage: async () => {
    const { isLoading, hasMore } = get();
    if (isLoading || !hasMore) return;

    set({ isLoading: true });

    try {
      const deviceId = await getDeviceId();
      const response = await apiClient.getFeed({
        limit: FEED_CONFIG.PAGE_SIZE,
        deviceId,
      });

      const mappedPosts = response.posts.map(mapApiPost);

      set((state) => {
        const existingIds = new Set(state.posts.map(p => p.id));
        const uniqueNewPosts = mappedPosts.filter((p) => !existingIds.has(p.id));

        return {
          posts: [...state.posts, ...uniqueNewPosts],
          isLoading: false,
          hasMore: response.hasMore,
        };
      });
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      set({ isLoading: false });
    }
  },

  setCurrentIndex: (index: number) => {
    set({ currentIndex: index });
  },

  startTracking: (postId: string) => {
    const { activeMetrics } = get();
    if (activeMetrics.has(postId)) return;

    const next = new Map(activeMetrics);
    next.set(postId, {
      startTime: Date.now(),
      replays: 0,
      expandedDescription: false,
    });
    set({ activeMetrics: next });
  },

  markExpanded: (postId: string) => {
    const { activeMetrics } = get();
    const metrics = activeMetrics.get(postId);
    if (!metrics) return;

    const next = new Map(activeMetrics);
    next.set(postId, { ...metrics, expandedDescription: true });
    set({ activeMetrics: next });
  },

  markReplay: (postId: string) => {
    const { activeMetrics } = get();
    const metrics = activeMetrics.get(postId);
    if (!metrics) return;

    const next = new Map(activeMetrics);
    next.set(postId, { ...metrics, replays: metrics.replays + 1 });
    set({ activeMetrics: next });
  },

  finalizeView: (postId: string, completed: boolean, swipeSpeed: SwipeSpeed) => {
    const { activeMetrics } = get();
    const metrics = activeMetrics.get(postId);
    if (!metrics) return;

    const viewMetrics: ViewMetrics = {
      postId,
      dwellTimeMs: Date.now() - metrics.startTime,
      completed,
      replays: metrics.replays,
      expandedDescription: metrics.expandedDescription,
      swipeSpeed,
    };

    const next = new Map(activeMetrics);
    next.delete(postId);
    set({ activeMetrics: next });

    // Fire and forget — send view analytics to backend
    getDeviceId().then((deviceId) => {
      apiClient.trackView(postId, { deviceId, ...viewMetrics }).catch(() => {});
    });
  },

  setPostReaction: async (postId: string, type: ReactionType | null) => {
    // Optimistic update
    set((state) => ({
      posts: state.posts.map(p =>
        p.id === postId ? { ...p, userReaction: type } : p
      ),
    }));

    try {
      const deviceId = await getDeviceId();
      const response = await apiClient.toggleReaction(postId, deviceId, type);

      set((state) => ({
        posts: state.posts.map(p =>
          p.id === postId
            ? { ...p, likes: sumReactionCounts(response.counts), userReaction: type }
            : p
        ),
      }));
    } catch (e) {
      console.error('Reaction failed:', e);
    }
  },

  toggleSave: async (postId: string) => {
    // Optimistic update
    set((state) => ({
      posts: state.posts.map(p =>
        p.id === postId
          ? { ...p, isSaved: !p.isSaved, saves: p.saves + (!p.isSaved ? 1 : -1) }
          : p
      ),
    }));

    try {
      const deviceId = await getDeviceId();
      const response = await apiClient.toggleSave(postId, deviceId);

      set((state) => ({
        posts: state.posts.map(p =>
          p.id === postId ? { ...p, isSaved: response.saved } : p
        ),
      }));
    } catch (e) {
      console.error('Save failed:', e);
    }
  },

  sharePost: async (postId: string) => {
    const post = get().posts.find(p => p.id === postId);
    if (!post) return;

    try {
      const { Share } = require('react-native');
      await Share.share({
        message: `${post.title} - Learn about ${post.topic} on LearnFlow!\n\nlearnflow://post/${post.id}`,
        title: post.title,
        url: `learnflow://post/${post.id}`,
      });
    } catch {
      // User cancelled share dialog
    }
  },
}));
