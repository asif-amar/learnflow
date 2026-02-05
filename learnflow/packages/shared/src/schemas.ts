import { z } from 'zod';

// Shared Enums
export const PostTypeSchema = z.enum(['VIDEO', 'IMAGE_CAROUSEL', 'TEXT_SLIDES']);
export const ReactionTypeSchema = z.enum(['INSIGHTFUL', 'MIND_BLOWN', 'WANT_MORE', 'THINK']);

// Topic
export const TopicSchema = z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    icon: z.string(),
    category: z.string(),
});

// Post
export const PostSchema = z.object({
    id: z.string(),
    type: PostTypeSchema,
    topicId: z.string(),
    topic: TopicSchema.optional(),
    title: z.string(),
    description: z.string(),
    content: z.any(), // Flexible
    mediaUrls: z.array(z.string()),
    isPublished: z.boolean(),
    createdAt: z.string().or(z.date()), // API returns ISO string
    // Enhanced fields from API
    reactionCounts: z.record(z.number()).optional(),
    userReaction: ReactionTypeSchema.nullable().optional(),
    isSaved: z.boolean().optional(),
});

// Requests
export const ViewRequestSchema = z.object({
    deviceId: z.string(),
    dwellTimeMs: z.number().int(),
    completed: z.boolean(),
    replays: z.number().int().default(0),
    expandedDescription: z.boolean().default(false),
    swipeSpeed: z.enum(['slow', 'normal', 'fast']).optional().nullable(),
});

export const ReactRequestSchema = z.object({
    deviceId: z.string(),
    type: ReactionTypeSchema.nullable(), // Null to remove
});

export const SaveRequestSchema = z.object({
    deviceId: z.string(),
});

// Responses
export const FeedResponseSchema = z.object({
    posts: z.array(PostSchema),
    nextCursor: z.string().nullable(),
    hasMore: z.boolean(),
});

export const GroupedTopicsSchema = z.array(z.object({
    category: z.string(),
    topics: z.array(TopicSchema)
}));
