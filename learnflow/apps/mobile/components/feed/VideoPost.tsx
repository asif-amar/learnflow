import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Pressable,
  ActivityIndicator,
  Image,
  Animated,
  AppState,
  type AppStateStatus,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';

interface VideoPostProps {
  videoUrl: string;
  thumbnailUrl: string;
  isVisible: boolean;
  onPlaybackStatus?: (status: { isPlaying: boolean; progress: number }) => void;
}

export const VideoPost = React.memo(function VideoPost({
  videoUrl,
  thumbnailUrl,
  isVisible,
  onPlaybackStatus,
}: VideoPostProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const wasPlayingBeforeBackground = useRef(false);
  const iconOpacity = useRef(new Animated.Value(0)).current;

  const player = useVideoPlayer(videoUrl, (p) => {
    p.loop = true;
    p.muted = true;
  });

  // --- Track player status ---
  useEffect(() => {
    const statusSub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') {
        setIsLoaded(true);
      } else if (status === 'loading') {
        setIsLoaded(false);
      }
    });

    const playingSub = player.addListener('playingChange', ({ isPlaying: playing }) => {
      setIsPlaying(playing);
      onPlaybackStatus?.({ isPlaying: playing, progress });
    });

    return () => {
      statusSub.remove();
      playingSub.remove();
    };
  }, [player, onPlaybackStatus, progress]);

  // --- Auto-play / pause based on visibility ---
  useEffect(() => {
    if (isVisible) {
      player.play();
    } else {
      player.pause();
    }
  }, [isVisible, player]);

  // --- Pause on app background, resume on foreground ---
  useEffect(() => {
    const handleAppState = (next: AppStateStatus) => {
      if (!isVisible) return;

      if (next === 'background' || next === 'inactive') {
        wasPlayingBeforeBackground.current = isPlaying;
        player.pause();
      } else if (next === 'active' && wasPlayingBeforeBackground.current) {
        player.play();
      }
    };

    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, [isVisible, isPlaying, player]);

  // --- Tap to toggle play/pause ---
  const handleTap = useCallback(() => {
    if (!isLoaded) return;

    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }

    // Flash the play/pause icon
    iconOpacity.setValue(1);
    Animated.timing(iconOpacity, {
      toValue: 0,
      duration: 600,
      delay: 200,
      useNativeDriver: true,
    }).start();
  }, [isLoaded, isPlaying, iconOpacity, player]);

  // --- Mute toggle ---
  const toggleMute = useCallback(() => {
    const next = !isMuted;
    setIsMuted(next);
    player.muted = next;
  }, [isMuted, player]);

  return (
    <View className="absolute inset-0 bg-background">
      {/* Thumbnail (shown until video loads) */}
      {!isLoaded && (
        <Image
          source={{ uri: thumbnailUrl }}
          className="absolute inset-0"
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      )}

      {/* Video */}
      <VideoView
        player={player}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        contentFit="cover"
        nativeControls={false}
      />

      {/* Tap area for play/pause */}
      <Pressable
        className="absolute inset-0 justify-center items-center"
        onPress={handleTap}
      >
        {/* Play/Pause icon overlay */}
        <Animated.View
          style={{ opacity: iconOpacity }}
          className="w-20 h-20 rounded-full bg-black/40 justify-center items-center"
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={40}
            color="#FFFFFF"
          />
        </Animated.View>
      </Pressable>

      {/* Loading spinner */}
      {!isLoaded && isVisible && (
        <View className="absolute inset-0 justify-center items-center">
          <ActivityIndicator size="large" color="#6C5CE7" />
        </View>
      )}

      {/* Mute toggle */}
      <Pressable
        onPress={toggleMute}
        className="absolute right-4 top-14 w-10 h-10 rounded-full bg-black/40 justify-center items-center"
        hitSlop={8}
      >
        <Ionicons
          name={isMuted ? 'volume-mute' : 'volume-high'}
          size={20}
          color="#FFFFFF"
        />
      </Pressable>

      {/* Progress bar */}
      <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/20">
        <View
          className="h-full bg-white/80"
          style={{ width: `${progress * 100}%` }}
        />
      </View>
    </View>
  );
});
