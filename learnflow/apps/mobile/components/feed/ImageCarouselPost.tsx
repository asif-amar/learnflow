import React, { useState, useCallback } from 'react';
import { View, Text, Image, Dimensions, ActivityIndicator } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';
import { useSharedValue } from 'react-native-reanimated';
import { Pagination } from 'react-native-reanimated-carousel';

interface CarouselImage {
  url: string;
  caption?: string;
}

interface ImageCarouselPostProps {
  images: CarouselImage[];
  isVisible: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const ImageCarouselPost = React.memo(function ImageCarouselPost({
  images,
  isVisible,
}: ImageCarouselPostProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const progress = useSharedValue(0);

  const currentCaption = images[activeIndex]?.caption;

  const onSnapToItem = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: CarouselImage }) => (
      <CarouselSlide url={item.url} />
    ),
    [],
  );

  return (
    <View className="absolute inset-0 bg-background">
      <Carousel
        data={images}
        renderItem={renderItem}
        width={SCREEN_WIDTH}
        height={SCREEN_WIDTH} // Square aspect ratio fills well
        loop={false}
        pagingEnabled
        enabled={isVisible}
        onSnapToItem={onSnapToItem}
        onProgressChange={progress}
        onConfigurePanGesture={(pan) => {
          // Horizontal swipe > 10px activates carousel
          pan.activeOffsetX([-10, 10]);
          // Vertical movement > 20px lets feed handle it
          pan.failOffsetY([-20, 20]);
        }}
        style={{ alignSelf: 'center' }}
        containerStyle={{ flex: 1 }}
      />

      {/* Counter badge */}
      <View className="absolute top-14 right-4 px-3 py-1.5 rounded-full bg-black/50">
        <Text className="text-white text-xs font-semibold">
          {activeIndex + 1}/{images.length}
        </Text>
      </View>

      {/* Caption overlay */}
      {currentCaption && (
        <View className="absolute bottom-16 left-0 right-0 px-4">
          <View className="bg-black/50 rounded-xl px-4 py-3">
            <Text className="text-white text-sm leading-5">
              {currentCaption}
            </Text>
          </View>
        </View>
      )}

      {/* Dot indicators */}
      <View className="absolute bottom-6 left-0 right-0 items-center">
        <Pagination.Basic
          progress={progress}
          data={images}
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

/** Individual slide with loading state */
const CarouselSlide = React.memo(function CarouselSlide({
  url,
}: {
  url: string;
}) {
  const [loading, setLoading] = useState(true);

  return (
    <View className="flex-1 bg-surface">
      <Image
        source={{ uri: url }}
        className="absolute inset-0"
        style={{ width: '100%', height: '100%' }}
        resizeMode="cover"
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
      />
      {loading && (
        <View className="absolute inset-0 justify-center items-center">
          <ActivityIndicator size="large" color="#6C5CE7" />
        </View>
      )}
    </View>
  );
});
