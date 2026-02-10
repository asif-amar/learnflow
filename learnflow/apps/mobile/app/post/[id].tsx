import { useEffect, useState, useCallback } from 'react';
import { View, Text, Pressable, ActivityIndicator, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { apiClient, getDeviceId } from '@/lib/api';
import { mapApiPost } from '@/lib/mapPost';
import { FeedPost } from '@/components/feed/FeedPost';
import type { Post, ReactionType } from '@learnflow/shared';

// Force refresh
export default function PostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPost = useCallback(async () => {
    try {
      if (!id) return;
      setLoading(true);
      const deviceId = await getDeviceId();
      const rawPost = await apiClient.getPost(id, deviceId);

      setPost(mapApiPost(rawPost));
    } catch (e) {
      console.error('Failed to fetch post:', e);
      setError('Failed to load post');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  const handleReact = async (type: ReactionType | null) => {
    if (!post || !id) return;

    // Optimistic update
    setPost(prev => prev ? { ...prev, userReaction: type } : null);

    try {
      const deviceId = await getDeviceId();
      const response = await apiClient.toggleReaction(id, deviceId, type);

      const total = response.counts
        ? Object.values(response.counts).reduce((a, b) => a + b, 0)
        : 0;
      setPost(prev => prev ? { ...prev, likes: total, userReaction: type } : null);
    } catch (e) {
      console.error('Reaction failed:', e);
      // Revert could be added here
    }
  };

  const handleToggleSave = async () => {
    if (!post || !id) return;

    const newSavedState = !post.isSaved;
    setPost(prev => prev ? { ...prev, isSaved: newSavedState, saves: prev.saves + (newSavedState ? 1 : -1) } : null);

    try {
      const deviceId = await getDeviceId();
      const response = await apiClient.toggleSave(id, deviceId);
      setPost(prev => prev ? { ...prev, isSaved: response.saved } : null);
    } catch (e) {
      console.error('Save failed:', e);
    }
  };

  const handleShare = async () => {
    if (!post) return;
    try {
      const { Share } = require('react-native');
      const message = `${post.title} - Learn about ${post.topic} on LearnFlow!\n\nCheck it out here: learnflow://post/${post.id}`;
      await Share.share({
        message: message,
        title: post.title,
        url: `learnflow://post/${post.id}`
      });
      setPost(prev => prev ? { ...prev, shares: prev.shares + 1 } : null);
    } catch (e) {
      // ignore
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#A78BFA" />
      </SafeAreaView>
    );
  }

  if (error || !post) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-row items-center px-4 py-3">
          <Pressable onPress={() => router.back()} className="p-2">
            <Ionicons name="close" size={28} color="#FFFFFF" />
          </Pressable>
        </View>
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
          <Text className="text-text-primary text-lg font-semibold mt-4 mb-2">
            {error || 'Post not found'}
          </Text>
          <Pressable
            onPress={fetchPost}
            className="bg-primary px-6 py-3 rounded-full mt-4"
          >
            <Text className="text-white font-bold">Try Again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const headerHeight = 60;
  const postHeight = screenHeight - insets.top - headerHeight;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 h-[60px] border-b border-white/5 z-10 bg-background">
        <Pressable onPress={() => router.back()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <Text className="text-text-primary text-lg font-semibold flex-1" numberOfLines={1}>
          {post.topic}
        </Text>
      </View>

      <View className="flex-1">
        <FeedPost
          post={post}
          height={postHeight}
          onReact={handleReact}
          onToggleSave={handleToggleSave}
          onShare={handleShare}
        />
      </View>
    </SafeAreaView>
  );
}
