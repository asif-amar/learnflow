import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOnboardingStore } from '@/store/onboarding';

// ─── Options ───────────────────────────────────────────────────────

interface Option {
  value: string;
  label: string;
  description: string;
  icon: string;
}

const CONTENT_STYLES: Option[] = [
  {
    value: 'quick',
    label: 'Quick bites',
    description: '1-2 min snackable facts',
    icon: 'flash',
  },
  {
    value: 'deep',
    label: 'Deep dives',
    description: '5+ min in-depth exploration',
    icon: 'library',
  },
  {
    value: 'visual',
    label: 'Visual first',
    description: 'Images, diagrams & infographics',
    icon: 'image',
  },
  {
    value: 'story',
    label: 'Story-based',
    description: 'Narrative-driven learning',
    icon: 'book',
  },
];

const DAILY_GOALS: { value: string; label: string }[] = [
  { value: '5', label: '5 min' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: 'none', label: 'No limit' },
];

// ─── Main screen ───────────────────────────────────────────────────

export default function PreferencesScreen() {
  const contentStyle = useOnboardingStore((s) => s.contentStyle);
  const dailyGoal = useOnboardingStore((s) => s.dailyGoal);
  const setContentStyle = useOnboardingStore((s) => s.setContentStyle);
  const setDailyGoal = useOnboardingStore((s) => s.setDailyGoal);
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);

  const canFinish = contentStyle !== '' && dailyGoal !== '';

  const handleFinish = () => {
    completeOnboarding();
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Text className="text-white text-2xl font-bold mb-1">
          How do you like to learn?
        </Text>
        <Text className="text-text-secondary text-base mb-8">
          We'll tailor your feed to match.
        </Text>

        {/* Content style */}
        <Text className="text-white text-lg font-semibold mb-3">
          Content style
        </Text>
        <View className="gap-3 mb-8">
          {CONTENT_STYLES.map((opt) => {
            const active = contentStyle === opt.value;
            return (
              <Pressable
                key={opt.value}
                className={`flex-row items-center px-4 py-4 rounded-xl border ${
                  active
                    ? 'bg-primary/15 border-primary'
                    : 'bg-surface border-border'
                }`}
                onPress={() => setContentStyle(opt.value)}
              >
                <View
                  className={`w-10 h-10 rounded-xl items-center justify-center mr-4 ${
                    active ? 'bg-primary/25' : 'bg-surface-light'
                  }`}
                >
                  <Ionicons
                    name={opt.icon as any}
                    size={20}
                    color={active ? '#6C5CE7' : '#B0B0B0'}
                  />
                </View>
                <View className="flex-1">
                  <Text
                    className={`text-base font-semibold ${
                      active ? 'text-white' : 'text-text-primary'
                    }`}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    className={`text-sm mt-0.5 ${
                      active ? 'text-primary-light' : 'text-text-secondary'
                    }`}
                  >
                    {opt.description}
                  </Text>
                </View>
                {active && (
                  <Ionicons name="checkmark-circle" size={22} color="#6C5CE7" />
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Daily goal */}
        <Text className="text-white text-lg font-semibold mb-3">
          Daily goal
        </Text>
        <View className="flex-row gap-3 mb-8">
          {DAILY_GOALS.map((goal) => {
            const active = dailyGoal === goal.value;
            return (
              <Pressable
                key={goal.value}
                className={`flex-1 py-3 rounded-xl border items-center ${
                  active
                    ? 'bg-primary/15 border-primary'
                    : 'bg-surface border-border'
                }`}
                onPress={() => setDailyGoal(goal.value)}
              >
                <Text
                  className={`text-sm font-semibold ${
                    active ? 'text-white' : 'text-text-secondary'
                  }`}
                >
                  {goal.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Finish button */}
      <View className="px-5 pb-4 pt-2">
        <Pressable
          className={`rounded-2xl py-4 items-center ${
            canFinish ? 'bg-primary active:opacity-80' : 'bg-surface-light'
          }`}
          onPress={canFinish ? handleFinish : undefined}
          disabled={!canFinish}
        >
          <Text
            className={`text-lg font-semibold ${
              canFinish ? 'text-white' : 'text-text-muted'
            }`}
          >
            Start Learning
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
