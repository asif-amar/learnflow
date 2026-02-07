import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, Dimensions } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { Pagination } from 'react-native-reanimated-carousel';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

interface TextSlide {
  headline: string;
  body: string;
  backgroundColor: string;
  icon?: string;
}

interface TextSlidesPostProps {
  slides: TextSlide[];
  isVisible: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/** Maps backgroundColor key to gradient pairs */
const GRADIENT_MAP: Record<string, [string, string]> = {
  blue: ['#0F2027', '#203A43'],
  purple: ['#1A0533', '#2D1B69'],
  teal: ['#0B3D3B', '#145A5A'],
  green: ['#0B2B1A', '#1A4D2E'],
  // Backend-generated hex colors
  '#1a1a2e': ['#1a1a2e', '#2a2a4e'],
  '#16213e': ['#16213e', '#1e3050'],
  '#0f3460': ['#0f3460', '#1a4a80'],
  '#1b4332': ['#1b4332', '#2d6b4f'],
  '#3d0066': ['#3d0066', '#5a0099'],
  '#4a1942': ['#4a1942', '#6b2d62'],
};

function resolveGradient(bg: string): [string, string] {
  // Handle both named keys and hex colors (including background_color from API)
  const key = bg?.toLowerCase() || 'purple';
  if (GRADIENT_MAP[key]) return GRADIENT_MAP[key];
  // If it's an unknown hex color, use it directly as a gradient
  if (key.startsWith('#')) return [key, key + '99'];
  return GRADIENT_MAP.purple;
}

export const TextSlidesPost = React.memo(function TextSlidesPost({
  slides,
  isVisible,
}: TextSlidesPostProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const progress = useSharedValue(0);

  const onSnapToItem = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: TextSlide; index: number }) => (
      <SlideCard slide={item} isActive={index === activeIndex && isVisible} />
    ),
    [activeIndex, isVisible],
  );

  return (
    <View className="absolute inset-0 bg-background">
      <Carousel
        data={slides}
        renderItem={renderItem}
        width={SCREEN_WIDTH}
        loop={false}
        pagingEnabled
        enabled={isVisible}
        onSnapToItem={onSnapToItem}
        onProgressChange={progress}
        onConfigurePanGesture={(pan) => {
          pan.activeOffsetX([-10, 10]);
          pan.failOffsetY([-20, 20]);
        }}
        containerStyle={{ flex: 1 }}
      />

      {/* Counter badge */}
      <View className="absolute top-14 right-4 px-3 py-1.5 rounded-full bg-black/50">
        <Text className="text-white text-xs font-semibold">
          {activeIndex + 1}/{slides.length}
        </Text>
      </View>

      {/* Dot indicators */}
      <View className="absolute bottom-6 left-0 right-0 items-center">
        <Pagination.Basic
          progress={progress}
          data={slides}
          dotStyle={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: 'rgba(255, 255, 255, 0.3)',
          }}
          activeDotStyle={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: '#FFFFFF',
            overflow: 'hidden',
          }}
          containerStyle={{ gap: 8 }}
          horizontal
        />
      </View>
    </View>
  );
});

/** Individual text slide with entrance animation */
const SlideCard = React.memo(function SlideCard({
  slide,
  isActive,
}: {
  slide: TextSlide;
  isActive: boolean;
}) {
  const headlineOpacity = useSharedValue(0);
  const bodyOpacity = useSharedValue(0);
  const iconOpacity = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      headlineOpacity.value = withTiming(1, { duration: 400 });
      bodyOpacity.value = withDelay(150, withTiming(1, { duration: 400 }));
      iconOpacity.value = withDelay(300, withTiming(1, { duration: 400 }));
    } else {
      headlineOpacity.value = 0;
      bodyOpacity.value = 0;
      iconOpacity.value = 0;
    }
  }, [isActive, headlineOpacity, bodyOpacity, iconOpacity]);

  const headlineStyle = useAnimatedStyle(() => ({
    opacity: headlineOpacity.value,
  }));

  const bodyStyle = useAnimatedStyle(() => ({
    opacity: bodyOpacity.value,
  }));

  const iconStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
  }));

  const [colorStart, colorEnd] = resolveGradient(slide.backgroundColor || (slide as any).background_color);

  return (
    <LinearGradient
      colors={[colorStart, colorEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 32 }}
    >
      {/* Optional icon */}
      {slide.icon && (
        <Animated.View style={iconStyle} className="mb-6">
          <View className="w-14 h-14 rounded-2xl bg-white/10 items-center justify-center">
            <Ionicons name={slide.icon as any} size={28} color="rgba(255,255,255,0.8)" />
          </View>
        </Animated.View>
      )}

      {/* Headline */}
      <Animated.Text
        style={headlineStyle}
        className="text-white text-3xl font-bold leading-10 mb-4"
      >
        {slide.headline}
      </Animated.Text>

      {/* Body */}
      <Animated.Text
        style={bodyStyle}
        className="text-white/80 text-lg leading-7"
      >
        {slide.body}
      </Animated.Text>
    </LinearGradient>
  );
});
