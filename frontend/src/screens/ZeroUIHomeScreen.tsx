import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import apiClient from '../services/apiClient';

interface Message {
  id: string;
  role: 'guardian' | 'user';
  content: string;
  timestamp: Date;
  actionButtons?: { label: string; action: string; emoji: string }[];
  imageUrl?: string;
}

export default function ZeroUIHomeScreen() {
  const navigation = useNavigation();
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    initializeConversation();
  }, []);

  const initializeConversation = async () => {
    const greeting = getGreeting();
    
    addMessage({
      role: 'guardian',
      content: greeting,
      actionButtons: [
        { label: "What should I eat?", action: 'suggest_meal', emoji: '🍽️' },
        { label: "Plan my week", action: 'weekly_plan', emoji: '📅' },
        { label: "Check pantry", action: 'check_pantry', emoji: '🥫' },
      ]
    });

    Speech.speak(greeting, { rate: 0.9, pitch: 1.0 });
  };

  const getGreeting = (): string => {
    const hour = new Date().getHours();
    const name = ""; // You can add user's first name here
    
    if (hour < 12) {
      return `Good morning${name ? `, ${name}` : ''}! Ready to start your day right? 🌞`;
    } else if (hour < 17) {
      return `Hey${name ? ` ${name}` : ''}! What sounds good for lunch today? 😊`;
    } else if (hour < 21) {
      return `Evening${name ? `, ${name}` : ''}! Let's figure out dinner together 🌙`;
    } else {
      return `Still up? How about a light snack? 🌟`;
    }
  };

  const addMessage = (msg: Partial<Message>) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      role: msg.role || 'guardian',
      content: msg.content || '',
      timestamp: new Date(),
      actionButtons: msg.actionButtons,
      imageUrl: msg.imageUrl,
    };

    setMessages(prev => [...prev, newMessage]);
    
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleQuickAction = async (action: string) => {
    addMessage({ role: 'user', content: getActionText(action) });
    setIsLoading(true);

    try {
      if (action === 'suggest_meal') {
        const response = await apiClient.get('/life-guardian/personalized-decision');
        const decision = response.data.decision;

        const personalizedReason = decision.whyPerfect
          .replace(/Mom/gi, 'I')
          .replace(/\bMom's\b/gi, 'My')
          .replace(/Mom knows/gi, 'I know')
          .replace(/Mom thinks/gi, 'I think');

        addMessage({
          role: 'guardian',
          content: `How about ${decision.dish}? ${personalizedReason} 💚\n\n📊 ${decision.calories} cal • ${decision.protein}g protein\n⏱️ ${decision.prepTime} min • 💰 $${decision.cost}`,
          actionButtons: decision.shouldOrder ? [
            { label: "Order it for me", action: 'order', emoji: '🛵' },
            { label: "I'll cook it", action: 'cook', emoji: '👨‍🍳' },
            { label: "Something else", action: 'suggest_meal', emoji: '🔄' },
          ] : [
            { label: "Let's cook!", action: 'cook', emoji: '👨‍🍳' },
            { label: "Order instead", action: 'order', emoji: '🛵' },
            { label: "Different idea", action: 'suggest_meal', emoji: '🔄' },
          ]
        });

        Speech.speak(`How about ${decision.dish}? ${personalizedReason}`);

      } else if (action === 'weekly_plan') {
        addMessage({
          role: 'guardian',
          content: "Creating your personalized weekly meal plan... This takes just a moment! 🥰",
        });
        
        setTimeout(() => {
          navigation.navigate('WeeklyMealPlan' as never);
        }, 1000);

      } else if (action === 'check_pantry') {
        const pantryResponse = await apiClient.get('/pantry/items');
        const items = pantryResponse.data.items || [];
        
        if (items.length > 0) {
          const itemList = items.map((i: any) => i.ingredient_name).join(', ');
          addMessage({
            role: 'guardian',
            content: `You have: ${itemList}. Want to add anything to your grocery list? 🥫`,
            actionButtons: [
              { label: "Add groceries", action: 'grocery', emoji: '🛒' },
              { label: "I'm good", action: 'done', emoji: '✅' },
            ]
          });
        } else {
          addMessage({
            role: 'guardian',
            content: "Your pantry looks empty! Want to build a grocery list for the week? 🛒",
            actionButtons: [
              { label: "Yes, please", action: 'weekly_plan', emoji: '📋' },
              { label: "Not now", action: 'done', emoji: '✅' },
            ]
          });
        }

      } else if (action === 'order') {
        addMessage({
          role: 'guardian',
          content: "Opening delivery options for you... 🛵",
        });
        // TODO: Open UberEats/DoorDash with dish name

      } else if (action === 'cook') {
        addMessage({
          role: 'guardian',
          content: "Great choice! Let's cook together. I'll guide you step by step 👨‍🍳",
        });
        // TODO: Navigate to cooking guide

      } else if (action === 'done') {
        addMessage({
          role: 'guardian',
          content: "Sounds good! I'm here whenever you need me. Stay healthy! 💚",
        });
      }

    } catch (error) {
      addMessage({
        role: 'guardian',
        content: "Hmm, I'm having trouble right now. Can you try again? 😔"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getActionText = (action: string): string => {
    const map: any = {
      'suggest_meal': "What should I eat?",
      'weekly_plan': "Plan my week",
      'check_pantry': "Check my pantry",
      'order': "I'll order it",
      'cook': "Let's cook together",
      'grocery': "Add to grocery list",
      'done': "I'm all set"
    };
    return map[action] || action;
  };

  const handleSendText = () => {
    if (!inputText.trim()) return;

    addMessage({ role: 'user', content: inputText });
    const userMessage = inputText;
    setInputText('');
    
    processUserMessage(userMessage);
  };

  const processUserMessage = async (text: string) => {
    setIsLoading(true);

    try {
      // Simple intent detection (can be enhanced with AI)
      const lowerText = text.toLowerCase();
      
      if (lowerText.includes('eat') || lowerText.includes('hungry') || lowerText.includes('meal')) {
        handleQuickAction('suggest_meal');
      } else if (lowerText.includes('week') || lowerText.includes('plan')) {
        handleQuickAction('weekly_plan');
      } else if (lowerText.includes('pantry') || lowerText.includes('fridge') || lowerText.includes('have')) {
        handleQuickAction('check_pantry');
      } else {
        addMessage({
          role: 'guardian',
          content: "I can help you with meals, weekly planning, and checking your pantry. What would you like to do? 💚",
          actionButtons: [
            { label: "Meal suggestion", action: 'suggest_meal', emoji: '🍽️' },
            { label: "Weekly plan", action: 'weekly_plan', emoji: '📅' },
            { label: "Check pantry", action: 'check_pantry', emoji: '🥫' },
          ]
        });
      }

    } catch (error) {
      addMessage({
        role: 'guardian',
        content: "I didn't quite catch that. Could you rephrase? 💚"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        addMessage({
          role: 'guardian',
          content: "I need microphone access to hear you! Please enable it in settings. 🎤"
        });
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(recording);
      setIsRecording(true);

      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.3, duration: 500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        ])
      ).start();

    } catch (err) {
      console.error('Failed to start recording', err);
      addMessage({
        role: 'guardian',
        content: "Couldn't start recording. Try typing instead! ⌨️"
      });
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    setIsRecording(false);
    pulseAnim.setValue(1);

    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    setRecording(null);

    if (uri) {
      addMessage({ role: 'user', content: '🎤 Voice message' });
      addMessage({
        role: 'guardian',
        content: "Got it! Give me a second to process that... 💭"
      });
      
      // TODO: Send to speech-to-text API (Google/Whisper)
      setTimeout(() => {
        addMessage({
          role: 'guardian',
          content: "Voice processing coming soon! For now, you can type or use the quick buttons. 💚"
        });
      }, 1500);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.guardianAvatar}>
          <Text style={styles.guardianAvatarEmoji}>🛡️</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Your Guardian</Text>
          <Text style={styles.headerSubtitle}>Always looking out for you</Text>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[
              styles.messageBubble,
              msg.role === 'user' ? styles.userBubble : styles.guardianBubble
            ]}
          >
            <Text style={[
              styles.messageText,
              msg.role === 'user' && styles.userMessageText
            ]}>
              {msg.content}
            </Text>

            {msg.actionButtons && (
              <View style={styles.actionButtons}>
                {msg.actionButtons.map((btn, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.actionButton}
                    onPress={() => handleQuickAction(btn.action)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.actionButtonEmoji}>{btn.emoji}</Text>
                    <Text style={styles.actionButtonText}>{btn.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ))}

        {isLoading && (
          <View style={[styles.messageBubble, styles.guardianBubble]}>
            <Text style={styles.messageText}>Thinking...</Text>
            <View style={styles.typingIndicator}>
              <View style={styles.typingDot} />
              <View style={styles.typingDot} />
              <View style={styles.typingDot} />
            </View>
          </View>
        )}
      </ScrollView>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputContainer}
      >
        <TouchableOpacity
          style={styles.micButton}
          onPressIn={startRecording}
          onPressOut={stopRecording}
          activeOpacity={0.8}
        >
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <Text style={styles.micIcon}>{isRecording ? '⏹️' : '🎤'}</Text>
          </Animated.View>
        </TouchableOpacity>

        <TextInput
          style={styles.textInput}
          placeholder="Ask me anything..."
          placeholderTextColor={Colors.gray400}
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={handleSendText}
          returnKeyType="send"
        />

        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={handleSendText}
          disabled={!inputText.trim()}
          activeOpacity={0.8}
        >
          <Text style={styles.sendIcon}>➤</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8F0',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 69, 19, 0.1)',
  },
  guardianAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  guardianAvatarEmoji: {
    fontSize: 28,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: '#2D1810',
  },
  headerSubtitle: {
    fontSize: Typography.sizes.xs,
    color: '#8B4513',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: Spacing.base,
    paddingBottom: Spacing.xxl,
  },
  messageBubble: {
    maxWidth: '80%',
    marginBottom: Spacing.md,
    padding: Spacing.base,
    borderRadius: BorderRadius.xl,
  },
  guardianBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: 'rgba(139, 69, 19, 0.1)',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.biometricMint,
  },
  messageText: {
    fontSize: Typography.sizes.base,
    color: '#2D1810',
    lineHeight: 22,
  },
  userMessageText: {
    color: Colors.white,
  },
  actionButtons: {
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: 'rgba(5, 150, 105, 0.1)',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.biometricMint,
  },
  actionButtonEmoji: {
    fontSize: 18,
    marginRight: Spacing.sm,
  },
  actionButtonText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.biometricMint,
  },
  typingIndicator: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 4,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8B4513',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 69, 19, 0.1)',
    backgroundColor: Colors.white,
  },
  micButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  micIcon: {
    fontSize: 22,
  },
  textInput: {
    flex: 1,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFF8F0',
    borderRadius: BorderRadius.full,
    fontSize: Typography.sizes.base,
    color: '#2D1810',
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Spacing.sm,
  },
  sendButtonDisabled: {
    backgroundColor: Colors.gray300,
  },
  sendIcon: {
    fontSize: 20,
    color: Colors.white,
  },
});
