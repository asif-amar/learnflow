import { useState, useCallback } from 'react';
import { View, Text, ScrollView, Pressable, Image, TextInput, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useOnboardingStore } from '@/store/onboarding';

// Reusing category data for now (ideally this should be shared)
interface TopicItem {
  id: string;
  emoji: string;
  label: string;
}

interface TopicCategory {
  title: string;
  topics: TopicItem[];
}

const CATEGORIES: TopicCategory[] = [
  {
    title: 'TECHNOLOGY',
    topics: [
      { id: 'ai-ml', emoji: '🤖', label: 'AI / ML' },
      { id: 'web-dev', emoji: '🌐', label: 'Web Dev' },
      { id: 'cybersecurity', emoji: '🔐', label: 'Cybersecurity' },
      { id: 'blockchain', emoji: '⛓️', label: 'Blockchain' },
      { id: 'mobile', emoji: '📱', label: 'Mobile' },
      { id: 'cloud', emoji: '☁️', label: 'Cloud' },
    ],
  },
  {
    title: 'BUSINESS',
    topics: [
      { id: 'entrepreneurship', emoji: '🚀', label: 'Entrepreneurship' },
      { id: 'marketing', emoji: '📣', label: 'Marketing' },
      { id: 'investing', emoji: '💰', label: 'Investing' },
      { id: 'finance', emoji: '📊', label: 'Finance' },
      { id: 'leadership', emoji: '👔', label: 'Leadership' },
      { id: 'productivity', emoji: '⚡', label: 'Productivity' },
    ],
  },
  {
    title: 'SCIENCE',
    topics: [
      { id: 'physics', emoji: '⚛️', label: 'Physics' },
      { id: 'biology', emoji: '🧬', label: 'Biology' },
      { id: 'psychology', emoji: '🧠', label: 'Psychology' },
      { id: 'astronomy', emoji: '🔭', label: 'Astronomy' },
      { id: 'chemistry', emoji: '🧪', label: 'Chemistry' },
      { id: 'neuroscience', emoji: '🧩', label: 'Neuroscience' },
    ],
  },
  {
    title: 'CREATIVITY',
    topics: [
      { id: 'design', emoji: '🎨', label: 'Design' },
      { id: 'photography', emoji: '📸', label: 'Photography' },
      { id: 'writing', emoji: '✍️', label: 'Writing' },
      { id: 'music', emoji: '🎵', label: 'Music' },
      { id: 'filmmaking', emoji: '🎬', label: 'Filmmaking' },
      { id: 'animation', emoji: '🎞️', label: 'Animation' },
    ],
  },
  {
    title: 'LIFESTYLE',
    topics: [
      { id: 'fitness', emoji: '💪', label: 'Fitness' },
      { id: 'nutrition', emoji: '🥗', label: 'Nutrition' },
      { id: 'meditation', emoji: '🧘', label: 'Meditation' },
      { id: 'body-language', emoji: '🤝', label: 'Body Language' },
      { id: 'public-speaking', emoji: '🎤', label: 'Public Speaking' },
    ],
  },
  {
    title: 'WORLD',
    topics: [
      { id: 'history', emoji: '📜', label: 'History' },
      { id: 'philosophy', emoji: '💭', label: 'Philosophy' },
      { id: 'languages', emoji: '🗣️', label: 'Languages' },
      { id: 'geography', emoji: '🌍', label: 'Geography' },
      { id: 'politics', emoji: '🏛️', label: 'Politics' },
      { id: 'economics', emoji: '📈', label: 'Economics' },
    ],
  },
];

export default function ProfileTab() {
  const [isEditing, setIsEditing] = useState(false);
  const [showTopicsModal, setShowTopicsModal] = useState(false);

  // Basic profile state (local for now, should be in store)
  const [name, setName] = useState('Guest Learner');
  const [bio, setBio] = useState('Learning something new every day!');
  const [avatar, setAvatar] = useState<string | null>(null);

  const selectedTopics = useOnboardingStore((s) => s.selectedTopics);
  const setSelectedTopics = useOnboardingStore((s) => s.setSelectedTopics);

  const toggleTopic = useCallback((id: string) => {
    setSelectedTopics(
      selectedTopics.includes(id)
        ? selectedTopics.filter((t) => t !== id)
        : [...selectedTopics, id]
    );
  }, [selectedTopics, setSelectedTopics]);

  const handleSaveProfile = () => {
    setIsEditing(false);
    // Here we would sync to backend if we had a user profile endpoint
    Alert.alert("Profile Updated", "Your changes have been saved locally.");
  };

  const handlePickImage = () => {
    Alert.alert("Coming Soon", "Photo upload will be enabled in the next update.");
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header Actions */}
        <View className="flex-row justify-end px-4 py-2">
          <Pressable
            onPress={() => isEditing ? handleSaveProfile() : setIsEditing(true)}
            className="bg-surface-light px-4 py-2 rounded-full"
          >
            <Text className="text-primary font-semibold">
              {isEditing ? 'Save' : 'Edit Profile'}
            </Text>
          </Pressable>
        </View>

        {/* Profile Header */}
        <View className="items-center px-6 mb-8">
          <Pressable onPress={isEditing ? handlePickImage : undefined} className="relative mb-4">
            <View className="w-24 h-24 rounded-full bg-surface-light items-center justify-center overflow-hidden border-2 border-primary/20">
              {avatar ? (
                <Image source={{ uri: avatar }} className="w-full h-full" />
              ) : (
                <Text className="text-text-primary text-4xl">?</Text>
              )}
            </View>
            {isEditing && (
              <View className="absolute bottom-0 right-0 bg-primary w-8 h-8 rounded-full items-center justify-center border-2 border-background">
                <Ionicons name="camera" size={16} color="white" />
              </View>
            )}
          </Pressable>

          {isEditing ? (
            <TextInput
              value={name}
              onChangeText={setName}
              className="text-text-primary text-2xl font-bold bg-surface-light px-4 py-2 rounded-xl text-center min-w-[200px] mb-2"
              placeholder="Your Name"
              placeholderTextColor="#666"
            />
          ) : (
            <Text className="text-text-primary text-2xl font-bold mb-1">{name}</Text>
          )}

          {isEditing ? (
            <TextInput
              value={bio}
              onChangeText={setBio}
              className="text-text-secondary text-base bg-surface-light px-4 py-2 rounded-xl text-center min-w-[250px]"
              placeholder="Tell us about yourself"
              placeholderTextColor="#666"
              multiline
            />
          ) : (
            <Text className="text-text-secondary text-base text-center px-8">
              {bio}
            </Text>
          )}
        </View>

        {/* Stats */}
        <View className="flex-row justify-between px-8 mb-8">
          <StatItem label="Streak" value="3 🔥" />
          <StatItem label="Learned" value="12" />
          <StatItem label="Saved" value="5" />
        </View>

        {/* Topics Section */}
        <View className="px-5">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-text-primary text-lg font-bold">Your Interests</Text>
            <Pressable onPress={() => setShowTopicsModal(true)}>
              <Text className="text-primary font-semibold">Manage</Text>
            </Pressable>
          </View>

          <View className="flex-row flex-wrap gap-2">
            {selectedTopics.length === 0 && (
              <Text className="text-text-secondary italic">No topics selected</Text>
            )}
            {CATEGORIES.flatMap(c => c.topics).filter(t => selectedTopics.includes(t.id)).map(topic => (
              <View key={topic.id} className="bg-surface-light px-3 py-2 rounded-full flex-row items-center gap-2">
                <Text>{topic.emoji}</Text>
                <Text className="text-text-primary text-sm font-medium">{topic.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Settings Links */}
        <View className="mt-8 px-5 gap-3">
          <Text className="text-text-muted text-sm font-bold uppercase tracking-widest mb-1">Settings</Text>
          <SettingsRow icon="notifications-outline" label="Notifications" />
          <SettingsRow icon="lock-closed-outline" label="Privacy" />
          <SettingsRow icon="help-circle-outline" label="Help & Support" />
          <SettingsRow icon="log-out-outline" label="Log Out" color="#EF4444" hideChevron />
        </View>
      </ScrollView>

      {/* Topics Modal */}
      <Modal
        visible={showTopicsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowTopicsModal(false)}
      >
        <View className="flex-1 bg-background">
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-white/10">
            <Text className="text-text-primary text-lg font-bold">Manage Interests</Text>
            <Pressable onPress={() => setShowTopicsModal(false)}>
              <Text className="text-primary font-semibold">Done</Text>
            </Pressable>
          </View>

          <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 50 }}>
            {CATEGORIES.map((cat) => (
              <View key={cat.title} className="mb-6">
                <Text className="text-text-muted text-xs font-bold tracking-widest mb-3">
                  {cat.title}
                </Text>
                <View className="flex-row flex-wrap gap-3">
                  {cat.topics.map((topic) => {
                    const isSelected = selectedTopics.includes(topic.id);
                    return (
                      <Pressable
                        key={topic.id}
                        onPress={() => toggleTopic(topic.id)}
                        className={`flex-row items-center px-4 py-3 rounded-xl border ${isSelected
                            ? 'bg-primary/15 border-primary'
                            : 'bg-surface border-border'
                          }`}
                        style={{ gap: 8 }}
                      >
                        <Text className="text-lg">{topic.emoji}</Text>
                        <Text
                          className={`text-sm font-medium ${isSelected ? 'text-white' : 'text-text-secondary'
                            }`}
                        >
                          {topic.label}
                        </Text>
                        {isSelected && (
                          <Text className="text-primary text-xs ml-0.5">✓</Text>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <View className="items-center bg-surface-light px-5 py-3 rounded-2xl min-w-[100px]">
      <Text className="text-text-primary text-xl font-bold mb-1">{value}</Text>
      <Text className="text-text-muted text-xs uppercase tracking-wide">{label}</Text>
    </View>
  );
}

function SettingsRow({ icon, label, color, hideChevron }: { icon: any; label: string; color?: string; hideChevron?: boolean }) {
  return (
    <Pressable className="flex-row items-center bg-surface-light px-4 py-4 rounded-xl">
      <View className="w-8 items-center mr-3">
        <Ionicons name={icon} size={22} color={color || "#A1A1AA"} />
      </View>
      <Text className="flex-1 text-text-primary text-base font-medium" style={color ? { color } : {}}>{label}</Text>
      {!hideChevron && <Ionicons name="chevron-forward" size={20} color="#52525B" />}
    </Pressable>
  )
}
