import { Redirect } from 'expo-router';
import { useOnboardingStore } from '@/store/onboarding';

export default function Index() {
  const hasCompleted = useOnboardingStore((s) => s.hasCompletedOnboarding);

  if (hasCompleted) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/onboarding" />;
}
