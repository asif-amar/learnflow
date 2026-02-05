import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface OnboardingStore {
  selectedTopics: string[];
  contentStyle: string;
  dailyGoal: string;
  hasCompletedOnboarding: boolean;

  setSelectedTopics: (topics: string[]) => void;
  setContentStyle: (style: string) => void;
  setDailyGoal: (goal: string) => void;
  completeOnboarding: () => void;
}

export const useOnboardingStore = create<OnboardingStore>()(
  persist(
    (set) => ({
      selectedTopics: [],
      contentStyle: '',
      dailyGoal: '',
      hasCompletedOnboarding: false,

      setSelectedTopics: (topics) => set({ selectedTopics: topics }),
      setContentStyle: (style) => set({ contentStyle: style }),
      setDailyGoal: (goal) => set({ dailyGoal: goal }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
    }),
    {
      name: 'learnflow-onboarding',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
