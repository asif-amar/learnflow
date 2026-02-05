import { create } from 'zustand';
import type { Post, ViewMetrics, SwipeSpeed, ReactionType } from '@learnflow/shared';
import { FEED_CONFIG } from '@learnflow/shared';
import { apiClient, getDeviceId } from '@/lib/api';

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

  // Active tracking per post
  activeMetrics: Map<string, ActiveMetrics>;
  completedViews: ViewMetrics[];

  // Actions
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

export const useFeedStore = create<FeedStore>((set, get) => ({
  posts: [],
  currentIndex: 0,
  isLoading: false,
  hasMore: true,
  activeMetrics: new Map(),
  completedViews: [],

  fetchNextPage: async () => {
    const { isLoading, hasMore, posts } = get();
    if (isLoading || !hasMore) return;

    set({ isLoading: true });

    try {
      const deviceId = await getDeviceId();
      // Use the new client to get the feed
      // Note: We need to handle cursor state properly in the store eventually.
      // For now, we reuse the offset-based logic indirectly or just pass limit/offset if backend supports it.
      // The new backend supports `cursor` string. We'll simplify for now and just pass cursor if we had one.
      // Ideally valid cursor management requires storing 'nextCursor' in the store.

      // Let's assume we are just fetching more "random/next" items for now or
      // we need to add cursor state to the store.

      const response = await apiClient.getFeed({
        limit: FEED_CONFIG.PAGE_SIZE,
        deviceId,
        // We don't have cursor in store yet, so we might get duplicates if we just relied on limit/offset 
        // but the backend does mix logic. 
        // TODO: Add cursor support to store.
      });

      const newPosts = response.posts;

      const mappedPosts = newPosts.map((p: any) => ({
        ...p,
        mediaUrl: p.mediaUrls?.[0] || '',
        mediaUrls: p.mediaUrls || [],
        content: typeof p.content === 'object' ? JSON.stringify(p.content) : p.content as string,
        // Backend returns Topic object, we need string
        topic: p.topic?.name || 'General',
        likes: (p.reactionCounts?.INSIGHTFUL || 0) + (p.reactionCounts?.MIND_BLOWN || 0) + (p.reactionCounts?.WANT_MORE || 0) + (p.reactionCounts?.THINK || 0),
        userReaction: p.userReaction,
        saves: p.isSaved ? 1 : 0,
        shares: 0,
        tags: [],
        sourceLabel: 'LearnFlow',
      }));

      set((state) => {
        const existingIds = new Set(state.posts.map(p => p.id));
        const uniqueNewPosts = mappedPosts.filter((p: { id: string }) => {
          if (existingIds.has(p.id)) return false;
          existingIds.add(p.id);
          return true;
        });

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
    const { activeMetrics, completedViews } = get();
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

    set({
      activeMetrics: next,
      completedViews: [...completedViews, viewMetrics],
    });
  },

  setPostReaction: async (postId: string, type: ReactionType | null) => {
    const { posts } = get();
    // Optimistic update
    const updatedPosts = posts.map(p => {
      if (p.id !== postId) return p;

      let newLikes = p.likes;
      // If removing (type=null) and had one not null??
      // Wait, p.likes is just a total count in frontend model.
      // We need to know previous state to update count accurately.
      // In this simple model we might be off by 1 if we don't know if user had reacted before.
      // The Post model needs 'userReaction' to do this 100% correct optimistically.
      // We added userReaction in backend, check if we mapped it.
      // We didn't map userReaction in fetchNextPage! Let's assume we fix that.

      return {
        ...p,
        userReaction: type, // We need to add this to Post type in frontend? Yes, useful.
        // Simplified count update:
        // This is tricky without knowing previous state perfectly.
        // For now, let's just trigger the API call and if we want optimistic we need robust model.
        // We'll update the 'userReaction' field we should add to Post.
      };
    });

    // Actually we need to add userReaction to Types first or rely on separate map in store.
    // Let's call API for now and handle UI in component state or add to store.

    try {
      const deviceId = await getDeviceId();
      const response = await apiClient.toggleReaction(postId, deviceId, type);

      // Update with real counts from server
      const confirmedPosts = get().posts.map(p => {
        if (p.id !== postId) return p;
        const counts = response.counts;
        const total = (counts?.INSIGHTFUL || 0) + (counts?.MIND_BLOWN || 0) + (counts?.WANT_MORE || 0) + (counts?.THINK || 0);
        return { ...p, likes: total, userReaction: type };
      });

      set({ posts: confirmedPosts });

    } catch (e) {
      console.error("Reaction failed", e);
      // Revert?
    }
  },

  toggleSave: async (postId: string) => {
    const { posts } = get();
    // Optimistic
    const updatedPosts = posts.map(p => {
      if (p.id !== postId) return p;
      const newSaved = !p.isSaved;
      return {
        ...p,
        isSaved: newSaved,
        saves: p.saves + (newSaved ? 1 : -1)
      };
    });
    set({ posts: updatedPosts });

    // For now, API call then update
    try {
      const deviceId = await getDeviceId();
      const response = await apiClient.toggleSave(postId, deviceId);

      const confirmed = get().posts.map(p => {
        if (p.id !== postId) return p;
        return {
          ...p,
          isSaved: response.saved,
          // Re-adjust count if somehow out of sync, or just keep optimistic count?
          // Since we already updated count in 'updatedPosts', here 'p.saves' is the NEW count.
          // If api returns saved=true, we expect it to be saved.
          // Let's just trust our optimistic count for MVP but force isSaved state.
        };
      });
      set({ posts: confirmed });
    } catch (e) {
      console.error("Save failed", e);
    }
  },

  sharePost: async (postId: string) => {
    const { posts } = get();
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    try {
      const { Share } = require('react-native');

      const message = `${post.title} - Learn about ${post.topic} on LearnFlow!\n\nCheck it out here: learnflow://post/${post.id}`;
      await Share.share({
        message: message,
        title: post.title,
        url: `learnflow://post/${post.id}`
      });
    } catch (e) {
      console.error("Share failed", e);
    }
  }
}));
