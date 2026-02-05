import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useCallback } from 'react';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { useOnboardingStore } from '@/store/onboarding';

// ─── Topic data ────────────────────────────────────────────────────

interface TopicItem {
  id: string;
  emoji: string;
  label: string;
}

interface TopicCategory {
  title: string;
  topics: TopicItem[];
}

const CATEGORIES: TopicCategory[] = [
  {
    title: 'TECHNOLOGY',
    topics: [
      { id: 'ai-ml', emoji: '🤖', label: 'AI / ML' },
      { id: 'web-dev', emoji: '🌐', label: 'Web Dev' },
      { id: 'cybersecurity', emoji: '🔐', label: 'Cybersecurity' },
      { id: 'blockchain', emoji: '⛓️', label: 'Blockchain' },
      { id: 'mobile', emoji: '📱', label: 'Mobile' },
      { id: 'cloud', emoji: '☁️', label: 'Cloud' },
    ],
  },
  {
    title: 'BUSINESS',
    topics: [
      { id: 'entrepreneurship', emoji: '🚀', label: 'Entrepreneurship' },
      { id: 'marketing', emoji: '📣', label: 'Marketing' },
      { id: 'investing', emoji: '💰', label: 'Investing' },
      { id: 'finance', emoji: '📊', label: 'Finance' },
      { id: 'leadership', emoji: '👔', label: 'Leadership' },
      { id: 'productivity', emoji: '⚡', label: 'Productivity' },
    ],
  },
  {
    title: 'SCIENCE',
    topics: [
      { id: 'physics', emoji: '⚛️', label: 'Physics' },
      { id: 'biology', emoji: '🧬', label: 'Biology' },
      { id: 'psychology', emoji: '🧠', label: 'Psychology' },
      { id: 'astronomy', emoji: '🔭', label: 'Astronomy' },
      { id: 'chemistry', emoji: '🧪', label: 'Chemistry' },
      { id: 'neuroscience', emoji: '🧩', label: 'Neuroscience' },
    ],
  },
  {
    title: 'CREATIVITY',
    topics: [
      { id: 'design', emoji: '🎨', label: 'Design' },
      { id: 'photography', emoji: '📸', label: 'Photography' },
      { id: 'writing', emoji: '✍️', label: 'Writing' },
      { id: 'music', emoji: '🎵', label: 'Music' },
      { id: 'filmmaking', emoji: '🎬', label: 'Filmmaking' },
      { id: 'animation', emoji: '🎞️', label: 'Animation' },
    ],
  },
  {
    title: 'LIFESTYLE',
    topics: [
      { id: 'fitness', emoji: '💪', label: 'Fitness' },
      { id: 'nutrition', emoji: '🥗', label: 'Nutrition' },
      { id: 'meditation', emoji: '🧘', label: 'Meditation' },
      { id: 'body-language', emoji: '🤝', label: 'Body Language' },
      { id: 'public-speaking', emoji: '🎤', label: 'Public Speaking' },
    ],
  },
  {
    title: 'WORLD',
    topics: [
      { id: 'history', emoji: '📜', label: 'History' },
      { id: 'philosophy', emoji: '💭', label: 'Philosophy' },
      { id: 'languages', emoji: '🗣️', label: 'Languages' },
      { id: 'geography', emoji: '🌍', label: 'Geography' },
      { id: 'politics', emoji: '🏛️', label: 'Politics' },
      { id: 'economics', emoji: '📈', label: 'Economics' },
    ],
  },
];

const MIN_TOPICS = 3;

// ─── Main screen ───────────────────────────────────────────────────

export default function InterestsScreen() {
  const selectedTopics = useOnboardingStore((s) => s.selectedTopics);
  const setSelectedTopics = useOnboardingStore((s) => s.setSelectedTopics);
  const canContinue = selectedTopics.length >= MIN_TOPICS;

  const toggle = useCallback(
    (id: string) => {
      setSelectedTopics(
        selectedTopics.includes(id)
          ? selectedTopics.filter((t) => t !== id)
          : [...selectedTopics, id],
      );
    },
    [selectedTopics, setSelectedTopics],
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 px-5 pt-6">
        {/* Header */}
        <Text className="text-white text-2xl font-bold mb-1">
          What do you want to learn?
        </Text>
        <Text className="text-text-secondary text-base mb-4">
          Pick at least 3 topics
        </Text>

        {/* Selection counter + progress */}
        <View className="mb-5">
          <Text className="text-primary-light text-sm font-semibold mb-2">
            {selectedTopics.length} selected
          </Text>
          <View className="h-1 rounded-full bg-surface-light">
            <View
              className="h-full rounded-full bg-primary"
              style={{
                width: `${Math.min((selectedTopics.length / MIN_TOPICS) * 100, 100)}%`,
              }}
            />
          </View>
        </View>

        {/* Topic grid */}
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          {CATEGORIES.map((cat) => (
            <View key={cat.title} className="mb-5">
              <Text className="text-text-muted text-xs font-bold tracking-widest mb-3">
                {cat.title}
              </Text>
              <View className="flex-row flex-wrap gap-3">
                {cat.topics.map((topic) => (
                  <TopicCard
                    key={topic.id}
                    topic={topic}
                    selected={selectedTopics.includes(topic.id)}
                    onPress={() => toggle(topic.id)}
                  />
                ))}
              </View>
            </View>
          ))}
        </ScrollView>

        {/* Continue button */}
        <View className="pb-4 pt-2">
          <Pressable
            className={`rounded-2xl py-4 items-center ${
              canContinue ? 'bg-primary active:opacity-80' : 'bg-surface-light'
            }`}
            onPress={() => {
              if (canContinue) router.push('/onboarding/preferences');
            }}
            disabled={!canContinue}
          >
            <Text
              className={`text-lg font-semibold ${
                canContinue ? 'text-white' : 'text-text-muted'
              }`}
            >
              Continue ({selectedTopics.length}/{MIN_TOPICS}+)
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

// ─── Topic card with scale animation ───────────────────────────────

function TopicCard({
  topic,
  selected,
  onPress,
}: {
  topic: TopicItem;
  selected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(0.92, { damping: 15, stiffness: 400 }, () => {
      scale.value = withSpring(1, { damping: 12, stiffness: 200 });
    });
    onPress();
  };

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={handlePress}
        className={`flex-row items-center px-4 py-3 rounded-xl border ${
          selected
            ? 'bg-primary/15 border-primary'
            : 'bg-surface border-border'
        }`}
        style={{ gap: 8 }}
      >
        <Text className="text-lg">{topic.emoji}</Text>
        <Text
          className={`text-sm font-medium ${
            selected ? 'text-white' : 'text-text-secondary'
          }`}
        >
          {topic.label}
        </Text>
        {selected && (
          <Text className="text-primary text-xs ml-0.5">✓</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}
