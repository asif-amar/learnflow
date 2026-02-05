import React, { useState, useCallback } from 'react';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Post, PostType, Topic } from '@learnflow/shared';
import { formatCount } from '@/lib/format';

// ─── Topic icon mapping ───────────────────────────────────────────

const TOPIC_ICONS: Record<Topic, string> = {
  science: 'flask',
  history: 'time',
  math: 'calculator',
  language: 'book',
  technology: 'hardware-chip',
  philosophy: 'bulb',
  art: 'color-palette',
  health: 'fitness',
  psychology: 'happy',
  economics: 'trending-up',
};

const TYPE_CONFIG: Record<PostType, { icon: string; color: string; label: string }> = {
  fact: { icon: 'bulb', color: '#FDCB6E', label: 'FACT' },
  quiz: { icon: 'help-circle', color: '#6C5CE7', label: 'QUIZ' },
  tip: { icon: 'flash', color: '#00D2D3', label: 'TIP' },
  visual: { icon: 'eye', color: '#FF6B6B', label: 'VISUAL' },
  debate: { icon: 'chatbubbles', color: '#00B894', label: 'DEBATE' },
};

// ─── PostOverlay ──────────────────────────────────────────────────

interface PostOverlayProps {
  post: Post;
  children: React.ReactNode;
  onExpand?: () => void;
}

export const PostOverlay = React.memo(function PostOverlay({
  post,
  children,
  onExpand,
}: PostOverlayProps) {
  const insets = useSafeAreaInsets();
  const config = TYPE_CONFIG[post.type];

  return (
    <View className="flex-1">
      {/* Post content (video, carousel, text slides, etc.) */}
      {children}

      {/* Right sidebar */}
      <View
        className="absolute right-3 items-center gap-5"
        style={{ bottom: Math.max(insets.bottom, 16) + 100 }}
      >
        {/* Profile / topic avatar */}
        <View className="mb-2">
          <View
            className="w-11 h-11 rounded-full items-center justify-center"
            style={{ backgroundColor: config.color + '30', borderColor: config.color, borderWidth: 1.5 }}
          >
            <Ionicons
              name={TOPIC_ICONS[post.topic] as any}
              size={20}
              color={config.color}
            />
          </View>
        </View>

        {/* Reaction (lightbulb) */}
        <ActionButton icon="bulb-outline" count={post.likes} color="#FDCB6E" />

        {/* Save */}
        <ActionButton icon="bookmark-outline" count={post.saves} />

        {/* Share */}
        <ActionButton icon="share-outline" count={post.shares} />
      </View>

      {/* Bottom gradient for readability */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.8)']}
        className="absolute bottom-0 left-0 right-0"
        style={{ height: 200 + insets.bottom, paddingBottom: Math.max(insets.bottom, 16) }}
        pointerEvents="box-none"
      >
        {/* Bottom content */}
        <View
          className="flex-1 justify-end px-4 pb-3"
          style={{ paddingRight: 64 }}
          pointerEvents="box-none"
        >
          {/* Topic badge */}
          <TopicBadge type={post.type} topic={post.topic} />

          {/* Title */}
          <Text className="text-white text-lg font-bold mt-2" numberOfLines={2}>
            {post.title}
          </Text>

          {/* Expandable description */}
          <ExpandableDescription
            text={post.content}
            onExpand={onExpand}
          />
        </View>
      </LinearGradient>
    </View>
  );
});

// ─── ActionButton ─────────────────────────────────────────────────

interface ActionButtonProps {
  icon: string;
  count: number;
  color?: string;
  onPress?: () => void;
}

export function ActionButton({ icon, count, color = '#FFFFFF', onPress }: ActionButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      className="items-center justify-center"
      style={{ width: 44, height: 44 }}
      hitSlop={4}
    >
      <Ionicons name={icon as any} size={28} color={color} />
      <Text className="text-white text-[10px] mt-1">
        {formatCount(count)}
      </Text>
    </Pressable>
  );
}

// ─── ExpandableDescription ────────────────────────────────────────

interface ExpandableDescriptionProps {
  text: string;
  onExpand?: () => void;
}

const DESC_TRUNCATE_LENGTH = 80;

export function ExpandableDescription({ text, onExpand }: ExpandableDescriptionProps) {
  const [expanded, setExpanded] = useState(false);
  const isTruncated = text.length > DESC_TRUNCATE_LENGTH;

  const handlePress = useCallback(() => {
    if (expanded) {
      setExpanded(false);
    } else {
      setExpanded(true);
      onExpand?.();
    }
  }, [expanded, onExpand]);

  if (!text) return null;

  return (
    <Pressable onPress={isTruncated ? handlePress : undefined} className="mt-2">
      <Text className="text-white/80 text-sm leading-5">
        {expanded || !isTruncated
          ? text
          : text.slice(0, DESC_TRUNCATE_LENGTH).trimEnd() + '...'}
        {isTruncated && !expanded && (
          <Text className="text-white font-semibold"> more</Text>
        )}
      </Text>
    </Pressable>
  );
}

// ─── TopicBadge ───────────────────────────────────────────────────

interface TopicBadgeProps {
  type: PostType;
  topic: Topic;
}

const TOPIC_LABELS: Record<Topic, string> = {
  science: 'Science',
  history: 'History',
  math: 'Mathematics',
  language: 'Language',
  technology: 'Technology',
  philosophy: 'Philosophy',
  art: 'Art & Design',
  health: 'Health',
  psychology: 'Psychology',
  economics: 'Economics',
};

export function TopicBadge({ type, topic }: TopicBadgeProps) {
  const config = TYPE_CONFIG[type];

  return (
    <View className="flex-row items-center gap-2">
      {/* Post type pill */}
      <View
        className="flex-row items-center px-2.5 py-1 rounded-full"
        style={{ backgroundColor: config.color + '25' }}
      >
        <Ionicons name={config.icon as any} size={12} color={config.color} />
        <Text
          className="text-[10px] font-bold ml-1"
          style={{ color: config.color }}
        >
          {config.label}
        </Text>
      </View>

      {/* Topic pill */}
      <View className="flex-row items-center px-2.5 py-1 rounded-full bg-white/10">
        <Ionicons
          name={TOPIC_ICONS[topic] as any}
          size={12}
          color="rgba(255,255,255,0.7)"
        />
        <Text className="text-white/70 text-[10px] font-medium ml-1">
          {TOPIC_LABELS[topic]}
        </Text>
      </View>
    </View>
  );
}
