import React, { useRef } from 'react';
import { View, Text, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { formatCount } from '@/lib/format';
import type { ReactionType } from '@learnflow/shared';

const REACTION_CONFIG: Record<ReactionType, { icon: string; color: string; label: string }> = {
    INSIGHTFUL: { icon: 'bulb', color: '#FDCB6E', label: 'Insightful' },
    MIND_BLOWN: { icon: 'flash', color: '#FF6B6B', label: 'Mind Blown' },
    WANT_MORE: { icon: 'library', color: '#00D2D3', label: 'Want More' },
    THINK: { icon: 'help-buoy', color: '#00B894', label: 'Thinking' },
};

const REACTION_ORDER: ReactionType[] = ['INSIGHTFUL', 'MIND_BLOWN', 'WANT_MORE', 'THINK'];

interface ReactionButtonProps {
    currentReaction?: ReactionType | null;
    likes: number;
    onReact: (type: ReactionType | null) => void;
}

export function ReactionButton({ currentReaction, likes, onReact }: ReactionButtonProps) {
    const scale = useRef(new Animated.Value(1)).current;

    const handlePress = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        // Cycle: None -> INSIGHTFUL -> MIND_BLOWN -> WANT_MORE -> THINK -> None
        const currentIndex = currentReaction ? REACTION_ORDER.indexOf(currentReaction) : -1;
        const nextReaction = currentIndex < REACTION_ORDER.length - 1
            ? REACTION_ORDER[currentIndex + 1]
            : null;

        Animated.sequence([
            Animated.timing(scale, { toValue: 0.8, duration: 50, useNativeDriver: true }),
            Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true }),
        ]).start();

        onReact(nextReaction);
    };

    const activeConfig = currentReaction ? REACTION_CONFIG[currentReaction] : null;
    const displayIcon = activeConfig?.icon || 'bulb-outline';
    const iconColor = activeConfig?.color || '#FFFFFF';

    return (
        <View className="items-center">
            <Pressable onPress={handlePress}>
                <Animated.View style={{ transform: [{ scale }] }}>
                    <Ionicons
                        name={displayIcon as any}
                        size={32}
                        color={iconColor}
                    />
                </Animated.View>
            </Pressable>
            <Text className="text-white text-xs mt-1 font-medium">
                {formatCount(likes)}
            </Text>
            {currentReaction && (
                <Text style={{ color: iconColor, fontSize: 8, marginTop: 2 }}>
                    {REACTION_CONFIG[currentReaction].label.toUpperCase()}
                </Text>
            )}
        </View>
    );
}
