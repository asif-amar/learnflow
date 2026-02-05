import { useEffect, useCallback, useRef } from 'react';
import { View, FlatList, Dimensions, ViewToken } from 'react-native';
import type { Post } from '@learnflow/shared';
import { FEED_CONFIG } from '@learnflow/shared';
import { useFeedStore } from '@/store/feed';
import { FeedPost } from './FeedPost';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const TAB_BAR_HEIGHT = 80;
const POST_HEIGHT = SCREEN_HEIGHT - TAB_BAR_HEIGHT;

export function FeedScreen() {
  const posts = useFeedStore((s) => s.posts);
  const isLoading = useFeedStore((s) => s.isLoading);
  const hasMore = useFeedStore((s) => s.hasMore);
  const fetchNextPage = useFeedStore((s) => s.fetchNextPage);
  const setCurrentIndex = useFeedStore((s) => s.setCurrentIndex);
  const startTracking = useFeedStore((s) => s.startTracking);
  const finalizeView = useFeedStore((s) => s.finalizeView);

  const lastScrollY = useRef(0);
  const lastScrollTime = useRef(Date.now());

  // Load initial posts
  useEffect(() => {
    if (posts.length === 0) {
      fetchNextPage();
    }
  }, []);

  // Viewability: 50% visible — start tracking
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0) {
        const topItem = viewableItems[0];
        if (topItem.index != null) {
          setCurrentIndex(topItem.index);
        }
        if (topItem.item) {
          startTracking((topItem.item as Post).id);
        }
      }
    },
    [setCurrentIndex, startTracking]
  );

  // Viewability: 90% visible — mark completed
  const onCompleteViewableItems = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      // Posts that are 90%+ visible are considered "completed"
      for (const item of viewableItems) {
        if (item.item) {
          // We track completed status in the store via startTracking;
          // the actual finalize happens on swipe away
        }
      }
    },
    []
  );

  const viewabilityConfigCallbackPairs = useRef([
    {
      viewabilityConfig: {
        itemVisiblePercentThreshold: FEED_CONFIG.VIEW_THRESHOLD * 100,
        minimumViewTime: 100,
      },
      onViewableItemsChanged,
    },
    {
      viewabilityConfig: {
        itemVisiblePercentThreshold: FEED_CONFIG.COMPLETE_THRESHOLD * 100,
        minimumViewTime: 500,
      },
      onViewableItemsChanged: onCompleteViewableItems,
    },
  ]);

  const onEndReached = useCallback(() => {
    if (!isLoading && hasMore) {
      fetchNextPage();
    }
  }, [isLoading, hasMore, fetchNextPage]);

  const renderItem = useCallback(
    ({ item }: { item: Post }) => (
      <FeedPost post={item} height={POST_HEIGHT} />
    ),
    []
  );

  const keyExtractor = useCallback((item: Post) => item.id, []);

  const getItemLayout = useCallback(
    (_data: unknown, index: number) => ({
      length: POST_HEIGHT,
      offset: POST_HEIGHT * index,
      index,
    }),
    []
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={posts}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={POST_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        viewabilityConfigCallbackPairs={viewabilityConfigCallbackPairs.current}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        windowSize={FEED_CONFIG.PRELOAD_COUNT * 2 + 1}
      />
    </View>
  );
}
