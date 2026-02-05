import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

export default function WelcomeScreen() {
  const logoScale = useSharedValue(0.5);
  const logoOpacity = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);
  const taglineTranslateY = useSharedValue(20);
  const buttonsOpacity = useSharedValue(0);
  const buttonsTranslateY = useSharedValue(30);

  useEffect(() => {
    // Logo entrance
    logoScale.value = withSpring(1, { damping: 12, stiffness: 100 });
    logoOpacity.value = withTiming(1, { duration: 600 });

    // Tagline fade in
    taglineOpacity.value = withDelay(400, withTiming(1, { duration: 500 }));
    taglineTranslateY.value = withDelay(
      400,
      withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }),
    );

    // Buttons fade in
    buttonsOpacity.value = withDelay(700, withTiming(1, { duration: 500 }));
    buttonsTranslateY.value = withDelay(
      700,
      withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }),
    );
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineTranslateY.value }],
  }));

  const buttonsStyle = useAnimatedStyle(() => ({
    opacity: buttonsOpacity.value,
    transform: [{ translateY: buttonsTranslateY.value }],
  }));

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 justify-center items-center px-8">
        {/* Logo */}
        <Animated.View style={logoStyle} className="items-center mb-6">
          <View className="w-24 h-24 rounded-3xl bg-primary items-center justify-center mb-5">
            <Ionicons name="sparkles" size={48} color="#FFFFFF" />
          </View>
          <Text className="text-white text-5xl font-bold tracking-tight">
            LearnFlow
          </Text>
        </Animated.View>

        {/* Tagline */}
        <Animated.View style={taglineStyle}>
          <Text className="text-text-secondary text-lg text-center leading-7">
            Learn something new{'\n'}every scroll
          </Text>
        </Animated.View>
      </View>

      {/* Buttons */}
      <Animated.View style={buttonsStyle} className="px-8 pb-4">
        <Pressable
          className="bg-primary rounded-2xl py-4 items-center active:opacity-80"
          onPress={() => router.push('/onboarding/interests')}
        >
          <Text className="text-white text-lg font-semibold">
            Get Started
          </Text>
        </Pressable>

        <Pressable
          className="py-4 items-center active:opacity-60"
          onPress={() => router.replace('/(tabs)')}
        >
          <Text className="text-text-muted text-base">Skip for now</Text>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}
