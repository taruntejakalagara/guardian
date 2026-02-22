import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import apiClient from '../services/apiClient';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function ConversationalOnboardingScreen() {
  const navigation = useNavigation();
  const scrollViewRef = useRef<ScrollView>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "👋 Hi! I'm your Health & Budget Guardian. I'm here to help you eat well while staying on budget. Let's get to know each other! First, where are you from or what cuisine feels like home to you?",
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationState, setConversationState] = useState<any[]>([]);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => setKeyboardHeight(e.endCoordinates.height)
    );
    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardHeight(0)
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);

  useEffect(() => {
    setTimeout(() => scrollToBottom(), 100);
  }, [messages]);

  const scrollToBottom = () => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  };

  const sendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: inputText.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    const apiMessages = [
      ...conversationState,
      {
        role: 'user',
        content: inputText.trim(),
      },
    ];

    try {
      const response = await apiClient.post('/gemini/conversation', {
        messages: apiMessages,
        isOnboarding: true,
      });

      const assistantMessage: Message = {
        role: 'assistant',
        content: response.data.message,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
      
      const newConversationState = [
        ...apiMessages,
        {
          role: 'assistant',
          content: response.data.message,
        },
      ];
      
      setConversationState(newConversationState);

      if (response.data.message.toLowerCase().includes('all set') || 
          response.data.message.toLowerCase().includes("let's start cooking")) {
        setTimeout(() => {
          navigation.navigate('Main' as never);
        }, 2000);
      }
    } catch (error: any) {
      console.error('AI conversation error:', error);
      const errorMessage: Message = {
        role: 'assistant',
        content: "I'm having trouble connecting right now. Let's try that again!",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickReply = (reply: string) => {
    setInputText(reply);
  };

  const getQuickReplies = () => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role !== 'assistant') return [];

    const content = lastMessage.content.toLowerCase();

    if (content.includes('where are you from') || content.includes('cuisine') || content.includes('nationality') || content.includes('heritage')) {
      return ['India', 'China', 'Italy', 'Mexico', 'USA'];
    }

    if (content.includes('budget') || content.includes('spend')) {
      return ['$300', '$400', '$500', '$600'];
    }

    if (content.includes('pantry') || content.includes('ingredients') || content.includes('fridge')) {
      return ['Rice, Beans, Eggs', 'Pasta, Tomatoes, Garlic', 'Just the basics'];
    }

    return [];
  };

  const quickReplies = getQuickReplies();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.logoContainer}>
            <Text style={styles.logo}>🛡️</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>Guardian Setup</Text>
            <Text style={styles.headerSubtitle}>AI-Powered Onboarding</Text>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={[
          styles.messagesContent,
          { paddingBottom: keyboardHeight + 150 }
        ]}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={scrollToBottom}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((message, index) => (
          <View
            key={index}
            style={[
              styles.messageBubble,
              message.role === 'user' && styles.userBubbleAlign,
            ]}
          >
            <View style={[
              styles.messageBox,
              message.role === 'user' ? styles.userBox : styles.assistantBox
            ]}>
              <Text style={[
                styles.messageText,
                message.role === 'user' ? styles.userText : styles.assistantText
              ]}>
                {message.content}
              </Text>
            </View>
          </View>
        ))}

        {isLoading && (
          <View style={styles.messageBubble}>
            <View style={styles.assistantBox}>
              <View style={styles.typingIndicator}>
                <View style={styles.typingDot} />
                <View style={styles.typingDot} />
                <View style={styles.typingDot} />
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomContainer}>
        {quickReplies.length > 0 && (
          <View style={styles.quickRepliesSection}>
            <ScrollView
              horizontal
              contentContainerStyle={styles.quickRepliesContent}
              showsHorizontalScrollIndicator={false}
            >
              {quickReplies.map((reply, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.quickReplyButton}
                  onPress={() => handleQuickReply(reply)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.quickReplyText}>{reply}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type your message..."
              placeholderTextColor={Colors.gray400}
              multiline
              maxLength={500}
              editable={!isLoading}
            />
            <TouchableOpacity
              style={[styles.sendButton, (!inputText.trim() || isLoading) && styles.sendButtonDisabled]}
              onPress={sendMessage}
              disabled={!inputText.trim() || isLoading}
              activeOpacity={0.8}
            >
              <Text style={styles.sendIcon}>→</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingTop: Spacing.base,
    paddingBottom: Spacing.base,
    paddingHorizontal: Spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  logoContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.cardBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    fontSize: 24,
  },
  headerTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.black,
  },
  headerSubtitle: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray600,
    marginTop: 2,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: Spacing.base,
    paddingTop: Spacing.lg,
  },
  messageBubble: {
    marginBottom: Spacing.md,
  },
  userBubbleAlign: {
    alignItems: 'flex-end',
  },
  messageBox: {
    maxWidth: '85%',
    padding: Spacing.base,
    borderRadius: BorderRadius.lg,
  },
  assistantBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 0, 0, 0.12)',
  },
  userBox: {
    backgroundColor: Colors.biometricMint,
  },
  messageText: {
    fontSize: Typography.sizes.base,
    lineHeight: 24,
  },
  assistantText: {
    color: '#1A1A1A',
    fontWeight: '500',
  },
  userText: {
    color: Colors.white,
    fontWeight: '500',
  },
  typingIndicator: {
    flexDirection: 'row',
    gap: 6,
    padding: Spacing.xs,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gray400,
  },
  bottomContainer: {
    backgroundColor: Colors.background,
  },
  quickRepliesSection: {
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  quickRepliesContent: {
    paddingHorizontal: Spacing.base,
    gap: Spacing.sm,
  },
  quickReplyButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.full,
    borderWidth: 2,
    borderColor: Colors.biometricMint,
  },
  quickReplyText: {
    fontSize: Typography.sizes.sm,
    color: Colors.biometricMint,
    fontWeight: Typography.weights.bold,
  },
  inputContainer: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xxl,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 0, 0, 0.12)',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: Typography.sizes.base,
    color: Colors.black,
    maxHeight: 100,
    paddingTop: Spacing.xs,
    fontWeight: '500',
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.biometricMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: Colors.gray300,
  },
  sendIcon: {
    fontSize: 20,
    color: Colors.white,
    fontWeight: Typography.weights.bold,
  },
});
