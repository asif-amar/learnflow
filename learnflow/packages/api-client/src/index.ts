import {
    FeedResponseSchema,
    GroupedTopicsSchema,
    PostSchema,
    ReactionTypeSchema,
} from '@learnflow/shared';
import { z } from 'zod';

type FeedResponse = z.infer<typeof FeedResponseSchema>;
type GroupedTopics = z.infer<typeof GroupedTopicsSchema>;
type Post = z.infer<typeof PostSchema>;
type ReactionType = z.infer<typeof ReactionTypeSchema>;

const JSON_HEADERS = { 'Content-Type': 'application/json' } as const;

export class LearnFlowClient {
    private baseUrl: string;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl.replace(/\/$/, '');
    }

    private async fetch<T>(path: string, options?: RequestInit): Promise<T> {
        const response = await fetch(`${this.baseUrl}${path}`, options);
        if (!response.ok) {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }
        return response.json() as Promise<T>;
    }

    async getTopics(): Promise<GroupedTopics> {
        return this.fetch('/topics');
    }

    async getFeed(params: {
        topics?: string[];
        cursor?: string;
        limit?: number;
        deviceId?: string;
    }): Promise<FeedResponse> {
        const searchParams = new URLSearchParams();
        if (params.topics?.length) searchParams.append('topics', params.topics.join(','));
        if (params.cursor) searchParams.append('cursor', params.cursor);
        if (params.limit) searchParams.append('limit', params.limit.toString());
        if (params.deviceId) searchParams.append('deviceId', params.deviceId);

        return this.fetch(`/feed?${searchParams.toString()}`);
    }

    async getPost(id: string, deviceId?: string): Promise<Post> {
        const query = deviceId ? `?deviceId=${deviceId}` : '';
        return this.fetch(`/posts/${id}${query}`);
    }

    async trackView(postId: string, data: {
        deviceId: string;
        dwellTimeMs: number;
        completed: boolean;
        replays?: number;
        expandedDescription?: boolean;
        swipeSpeed?: 'slow' | 'normal' | 'fast' | null;
    }): Promise<void> {
        await this.fetch(`/posts/${postId}/view`, {
            method: 'POST',
            headers: JSON_HEADERS,
            body: JSON.stringify(data),
        });
    }

    async toggleReaction(postId: string, deviceId: string, type: ReactionType | null): Promise<{ counts: Record<string, number> }> {
        return this.fetch(`/posts/${postId}/react`, {
            method: 'POST',
            headers: JSON_HEADERS,
            body: JSON.stringify({ deviceId, type }),
        });
    }

    async toggleSave(postId: string, deviceId: string): Promise<{ saved: boolean }> {
        return this.fetch(`/posts/${postId}/save`, {
            method: 'POST',
            headers: JSON_HEADERS,
            body: JSON.stringify({ deviceId }),
        });
    }

    async getSaved(deviceId: string): Promise<Record<string, Post[]>> {
        return this.fetch(`/saved?deviceId=${deviceId}`);
    }
}
