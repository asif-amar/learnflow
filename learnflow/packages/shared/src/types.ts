// Post types
export type PostType = 'VIDEO' | 'IMAGE_CAROUSEL' | 'TEXT_SLIDES';

export type ReactionType = 'INSIGHTFUL' | 'MIND_BLOWN' | 'WANT_MORE' | 'THINK';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type Topic = string; // Backend returns dynamic topics

export interface Post {
  id: string;
  type: PostType;
  topic: Topic;
  difficulty?: DifficultyLevel; // Optional in backend
  title: string;
  description?: string; // Backend has this
  content: string; // JSON stringified for usage
  mediaUrl?: string; // Mapped from first item of mediaUrls
  mediaUrls?: string[];
  thumbnailUrl?: string;
  sourceLabel?: string;
  sourceUrl?: string;
  tags?: string[];
  likes: number; // Mapped from reactionCounts
  userReaction?: ReactionType | null;
  isSaved?: boolean;
  saves: number;
  shares: number;
  createdAt: string;
}

// Removed legacy subtypes (QuizPost, DebatePost) as they don't match new schema
// Functionality will be migrated to content: Json structure later

// View tracking
export type SwipeSpeed = 'slow' | 'normal' | 'fast';

export interface ViewMetrics {
  postId: string;
  dwellTimeMs: number;
  completed: boolean;
  replays: number;
  expandedDescription: boolean;
  swipeSpeed: SwipeSpeed;
}

// User preferences
export type LearningStyle = 'visual' | 'reading' | 'interactive' | 'mixed';

export interface UserPreferences {
  topics: Topic[];
  difficulty: DifficultyLevel;
  learningStyle: LearningStyle;
  dailyGoalMinutes: number;
}

// Feed state
export interface FeedState {
  posts: Post[];
  currentIndex: number;
  isLoading: boolean;
  hasMore: boolean;
}
