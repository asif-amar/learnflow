import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, Image, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Post, PostType, ReactionType } from '@learnflow/shared';
import { useFeedStore } from '@/store/feed';
import { formatCount } from '@/lib/format';
import { BASE_URL } from '@/lib/api';
import { ReactionButton } from './ReactionButton';
import { TextSlidesPost } from './TextSlidesPost';
import { VideoPost } from './VideoPost';

interface FeedPostProps {
  post: Post;
  height: number;
  onReact?: (type: ReactionType | null) => void;
  onToggleSave?: () => void;
  onShare?: () => void;
}

const TYPE_CONFIG: Record<PostType, { icon: string; color: string; label: string }> = {
  VIDEO: { icon: 'play-circle', color: '#FDCB6E', label: 'VIDEO' },
  IMAGE_CAROUSEL: { icon: 'images', color: '#6C5CE7', label: 'GALLERY' },
  TEXT_SLIDES: { icon: 'document-text', color: '#00D2D3', label: 'SLIDES' },
};

export const FeedPost = React.memo(function FeedPost({ post, height, onReact, onToggleSave, onShare }: FeedPostProps) {
  const insets = useSafeAreaInsets();
  const [expanded, setExpanded] = useState(false);
  const markExpanded = useFeedStore((s) => s.markExpanded);

  const storeSetReaction = useFeedStore((s) => s.setPostReaction);
  const storeToggleSave = useFeedStore((s) => s.toggleSave);
  const storeSharePost = useFeedStore((s) => s.sharePost);

  const handleReact = onReact || ((type: ReactionType | null) => storeSetReaction(post.id, type));
  const handleSave = onToggleSave || (() => storeToggleSave(post.id));
  const handleShare = onShare || (() => storeSharePost(post.id));

  const config = TYPE_CONFIG[post.type];

  const handleExpand = () => {
    setExpanded(!expanded);
    if (!expanded) {
      markExpanded(post.id);
    }
  };

  return (
    <View style={{ height }} className="bg-background justify-end">
      {/* Background Media */}
      <View className="absolute inset-0" style={{ paddingTop: insets.top }}>
        <MediaViewer post={post} />
      </View>

      {/* Content overlay */}
      <View
        className="px-4 pb-4"
        style={{ paddingBottom: Math.max(insets.bottom, 16) + 4 }}
      >
        {/* Right side actions */}
        <View className="absolute right-4 bottom-24 items-center gap-6">
          <ReactionButton
            likes={post.likes}
            currentReaction={post.userReaction}
            onReact={handleReact}
          />
          <ActionButton
            icon={post.isSaved ? "bookmark" : "bookmark-outline"}
            count={post.saves}
            color={post.isSaved ? "#FFD700" : undefined}
            onPress={handleSave}
          />
          <ActionButton
            icon="share-outline"
            count={post.shares}
            onPress={handleShare}
          />
        </View>

        {/* Post type badge */}
        <View className="flex-row items-center mb-3">
          <View
            className="px-3 py-1 rounded-full flex-row items-center"
            style={{ backgroundColor: config.color + '30' }}
          >
            <Ionicons name={config.icon as any} size={14} color={config.color} />
            <Text
              className="text-xs font-bold ml-1"
              style={{ color: config.color }}
            >
              {config.label}
            </Text>
          </View>
          <View className="ml-2 px-3 py-1 rounded-full bg-surface-light">
            <Text className="text-xs text-text-secondary capitalize">
              {post.topic}
            </Text>
          </View>
          {post.difficulty && (
            <View className="ml-2 px-3 py-1 rounded-full bg-surface-light">
              <Text className="text-xs text-text-secondary capitalize">
                {post.difficulty}
              </Text>
            </View>
          )}
        </View>

        {/* Title */}
        <Text className="text-text-primary text-xl font-bold mb-2">
          {post.title}
        </Text>

        {/* Content */}

        {(() => {
          // Determine what text to show. Avoid showing raw JSON or URLs as description.
          const isContentObject = typeof post.content === 'object' && post.content !== null;
          const isContentJsonString = typeof post.content === 'string' && (post.content.trim().startsWith('{') || post.content.trim().startsWith('['));

          // Use description if available. If not, only revert to content if it's plain text.
          const description = post.description || (!isContentObject && !isContentJsonString ? post.content : '');

          if (!description) return null;

          const isLongInfo = description.length > 100;

          return (
            <Pressable onPress={handleExpand}>
              <Text
                className="text-text-secondary text-base leading-6"
                numberOfLines={expanded ? undefined : 2}
              >
                {description}
              </Text>
              {isLongInfo && !expanded && (
                <Text className="text-text-muted text-sm mt-1 font-semibold">
                  See more
                </Text>
              )}
            </Pressable>
          );
        })()}

        {/* Source */}
        {post.sourceLabel && (
          <View className="flex-row items-center mt-3">
            <Ionicons name="link" size={12} color="#666666" />
            <Text className="text-text-muted text-xs ml-1">
              {post.sourceLabel}
            </Text>
          </View>
        )}

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <View className="flex-row flex-wrap gap-2 mt-2">
            {post.tags.slice(0, 3).map((tag) => (
              <Text key={tag} className="text-primary-light text-xs">
                #{tag}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
});

function ActionButton({ icon, count, color, onPress }: { icon: string; count: number; color?: string; onPress?: () => void }) {
  return (
    <Pressable className="items-center" onPress={onPress}>
      <Ionicons name={icon as any} size={28} color={color || "#FFFFFF"} />
      <Text className="text-text-primary text-xs mt-1">
        {formatCount(count)}
      </Text>
    </Pressable>
  );
}

function MediaViewer({ post }: { post: Post }) {
  const { width } = Dimensions.get('window');
  const [currentIndex, setCurrentIndex] = useState(0);

  const resolveUrl = (url?: string) => {
    if (!url) return '';
    if (url.startsWith('http') || url.startsWith('data:')) return url;
    return `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  if (post.type === 'TEXT_SLIDES') {
    try {
      const parsed = typeof post.content === 'string' ? JSON.parse(post.content) : post.content;
      const slides = parsed?.slides || parsed;
      if (Array.isArray(slides) && slides.length > 0) {
        return <TextSlidesPost slides={slides} isVisible={true} />;
      }
    } catch {
      // Fall through to icon badge
    }
  }

  if (post.type === 'VIDEO') {
    const videoUrl = post.mediaUrls?.[0] || post.mediaUrl;
    if (videoUrl) {
      return (
        <VideoPost
          videoUrl={resolveUrl(videoUrl)}
          thumbnailUrl=""
          isVisible={true}
        />
      );
    }
  }

  if (post.type === 'IMAGE_CAROUSEL') {
    let images: string[] = [];

    if (typeof post.content === 'string') {
      try {
        const parsed = JSON.parse(post.content);
        if (parsed.images && Array.isArray(parsed.images)) {
          images = parsed.images;
        }
      } catch {
        // Content is not JSON — fall through
      }
    }

    if (images.length === 0 && post.mediaUrls && post.mediaUrls.length > 0) {
      images = post.mediaUrls;
    }

    if (images.length > 0) {
      return (
        <View className="flex-1">
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            className="flex-1"
            onMomentumScrollEnd={(e) => {
              const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
              setCurrentIndex(newIndex);
            }}
          >
            {images.map((url, i) => (
              <View key={i} style={{ width, height: '100%' }}>
                <Image
                  source={{ uri: resolveUrl(url) }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              </View>
            ))}
          </ScrollView>

          {/* Pagination Dots */}
          <View className="absolute bottom-4 left-0 right-0 flex-row justify-center gap-2">
            {images.map((_, i) => (
              <View
                key={i}
                className={`w-2 h-2 rounded-full ${i === currentIndex ? 'bg-white' : 'bg-white/40'}`}
              />
            ))}
          </View>
        </View>
      );
    }
  }

  const config = TYPE_CONFIG[post.type];
  return (
    <View className="flex-1 justify-center items-center">
      <View
        className="w-20 h-20 rounded-2xl items-center justify-center"
        style={{ backgroundColor: config.color + '20' }}
      >
        <Ionicons
          name={config.icon as any}
          size={40}
          color={config.color}
        />
      </View>
    </View>
  );
}
