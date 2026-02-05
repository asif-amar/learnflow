import { useCallback, useState } from 'react';
import { View, Text, SectionList, Image, Pressable, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Post } from '@learnflow/shared';
import { apiClient, getDeviceId } from '@/lib/api';

interface Section {
  title: string;
  data: Post[];
}

export default function SavedTab() {
  const router = useRouter();
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSaved = async () => {
    try {
      const deviceId = await getDeviceId();
      const grouped = await apiClient.getSaved(deviceId);

      const newSections: Section[] = Object.entries(grouped).map(([topic, posts]) => {
        // Map backend Post schema to frontend Post interface
        const mappedPosts: Post[] = posts.map((p: any) => ({
          id: p.id,
          type: p.type, // 'VIDEO' | 'IMAGE_CAROUSEL' | 'TEXT_SLIDES'
          topic: p.topic?.name || topic,
          title: p.title,
          description: p.description || '',
          content: typeof p.content === 'object' ? JSON.stringify(p.content) : p.content,
          mediaUrl: p.mediaUrls?.[0] || '',
          likes: p.reactionCounts ? (Object.values(p.reactionCounts).reduce((a: any, b: any) => a + b, 0) as number) : 0,
          saves: 1,
          shares: 0,
          isSaved: true,
          createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date(p.createdAt || Date.now()).toISOString(),
          userReaction: p.userReaction,
        }));

        return {
          title: topic,
          data: mappedPosts,
        };
      });

      setSections(newSections);
    } catch (e) {
      console.error('Failed to fetch saved posts:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSaved();
    }, [])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchSaved();
  }, []);

  const renderItem = ({ item }: { item: Post }) => (
    <Pressable
      className="flex-row bg-surface-light rounded-xl p-3 mb-3 mx-4"
      onPress={() => router.push(`/post/${item.id}`)}
    >
      <View className="w-20 h-20 bg-black rounded-lg overflow-hidden mr-3">
        {(item.type === 'VIDEO' || item.type === 'IMAGE_CAROUSEL') && (
          <Image
            source={{ uri: item.mediaUrl || 'https://via.placeholder.com/150' }}
            className="w-full h-full"
            resizeMode="cover"
          />
        )}
        {item.type === 'TEXT_SLIDES' && (
          <View className="flex-1 items-center justify-center bg-primary/20">
            <Ionicons name="text" size={24} color="#A78BFA" />
          </View>
        )}
      </View>

      <View className="flex-1 justify-center">
        <Text className="text-text-primary font-semibold text-base mb-1" numberOfLines={2}>
          {item.title}
        </Text>
        <Text className="text-text-secondary text-sm" numberOfLines={2}>
          {item.description}
        </Text>
      </View>

      <View className="justify-center pl-2">
        <Ionicons name="chevron-forward" size={20} color="#71717A" />
      </View>
    </Pressable>
  );

  const renderSectionHeader = ({ section: { title } }: { section: { title: string } }) => (
    <View className="bg-background px-4 py-3 pb-2 pt-4">
      <Text className="text-primary font-bold text-sm uppercase tracking-wider">
        {title}
      </Text>
    </View>
  );

  if (loading && sections.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#A78BFA" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="px-4 py-4 border-b border-white/5">
        <Text className="text-text-primary text-2xl font-bold">Saved</Text>
      </View>

      {sections.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-full bg-surface-light items-center justify-center mb-4">
            <Ionicons name="bookmark-outline" size={32} color="#71717A" />
          </View>
          <Text className="text-text-primary text-lg font-semibold mb-2">
            No saved posts yet
          </Text>
          <Text className="text-text-secondary text-center leading-6">
            Posts you save will appear here organized by topic.
          </Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          contentContainerStyle={{ paddingBottom: 20 }}
          stickySectionHeadersEnabled={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#A78BFA" />
          }
        />
      )}
    </SafeAreaView>
  );
}
