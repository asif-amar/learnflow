import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Pressable,
  ActivityIndicator,
  Image,
  Animated,
  AppState,
  type AppStateStatus,
} from 'react-native';
import { Video, ResizeMode, type AVPlaybackStatus } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';

interface VideoPostProps {
  videoUrl: string;
  thumbnailUrl: string;
  isVisible: boolean;
  onPlaybackStatus?: (status: AVPlaybackStatus) => void;
}

export const VideoPost = React.memo(function VideoPost({
  videoUrl,
  thumbnailUrl,
  isVisible,
  onPlaybackStatus,
}: VideoPostProps) {
  const videoRef = useRef<Video>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const wasPlayingBeforeBackground = useRef(false);
  const iconOpacity = useRef(new Animated.Value(0)).current;

  // --- Auto-play / pause based on visibility ---
  useEffect(() => {
    if (!videoRef.current) return;

    if (isVisible) {
      videoRef.current.playAsync();
    } else {
      videoRef.current.pauseAsync();
    }
  }, [isVisible]);

  // --- Unload video when far from viewport ---
  useEffect(() => {
    if (!isVisible && isLoaded) {
      videoRef.current?.unloadAsync();
      setIsLoaded(false);
      setIsPlaying(false);
      setProgress(0);
    }

    if (isVisible && !isLoaded) {
      videoRef.current?.loadAsync(
        { uri: videoUrl },
        { shouldPlay: true, isMuted: true, isLooping: true },
      );
    }
  }, [isVisible, isLoaded, videoUrl]);

  // --- Pause on app background, resume on foreground ---
  useEffect(() => {
    const handleAppState = (next: AppStateStatus) => {
      if (!videoRef.current || !isVisible) return;

      if (next === 'background' || next === 'inactive') {
        wasPlayingBeforeBackground.current = isPlaying;
        videoRef.current.pauseAsync();
      } else if (next === 'active' && wasPlayingBeforeBackground.current) {
        videoRef.current.playAsync();
      }
    };

    const sub = AppState.addEventListener('change', handleAppState);
    return () => sub.remove();
  }, [isVisible, isPlaying]);

  // --- Playback status handler ---
  const handlePlaybackStatus = useCallback(
    (status: AVPlaybackStatus) => {
      if (!status.isLoaded) {
        if (!isLoaded) return;
        setIsLoaded(false);
        return;
      }

      if (!isLoaded) setIsLoaded(true);
      setIsPlaying(status.isPlaying);

      if (status.durationMillis) {
        setProgress(status.positionMillis / status.durationMillis);
      }

      onPlaybackStatus?.(status);
    },
    [isLoaded, onPlaybackStatus],
  );

  // --- Tap to toggle play/pause ---
  const handleTap = useCallback(() => {
    if (!videoRef.current || !isLoaded) return;

    if (isPlaying) {
      videoRef.current.pauseAsync();
    } else {
      videoRef.current.playAsync();
    }

    // Flash the play/pause icon
    iconOpacity.setValue(1);
    Animated.timing(iconOpacity, {
      toValue: 0,
      duration: 600,
      delay: 200,
      useNativeDriver: true,
    }).start();
  }, [isLoaded, isPlaying, iconOpacity]);

  // --- Mute toggle ---
  const toggleMute = useCallback(() => {
    if (!videoRef.current) return;
    const next = !isMuted;
    setIsMuted(next);
    videoRef.current.setIsMutedAsync(next);
  }, [isMuted]);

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
      <Video
        ref={videoRef}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        resizeMode={ResizeMode.COVER}
        isLooping
        isMuted={isMuted}
        onPlaybackStatusUpdate={handlePlaybackStatus}
        posterSource={{ uri: thumbnailUrl }}
        usePoster={!isLoaded}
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
