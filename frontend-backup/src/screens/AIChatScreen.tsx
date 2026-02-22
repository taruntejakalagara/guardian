import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  ActivityIndicator,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, AppDispatch } from '../store/store';
import { sendMessage, closeChat, clearChat } from '../store/slices/aiChatSlice';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';

// ─── AI CHAT SCREEN ──────────────────────────────────────────────────────────
export default function AIChatScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { messages, isStreaming, streamingText, error } = useSelector(
    (state: RootState) => state.aiChat
  );

  const [inputText, setInputText] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  // Auto-scroll to bottom when messages change or streaming updates
  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
  }, [messages, streamingText]);

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed || isStreaming) return;
    setInputText('');
    dispatch(sendMessage(trimmed));
  };

  // ── Quick-action chips ──
  const quickActions = [
    { label: '💰 Budget check', text: 'How am I doing on my budget this month?' },
    { label: '🥡 What can I cook?', text: 'What can I make with what\'s in my pantry?' },
    { label: '🍽️ Suggest a meal', text: 'Suggest a healthy meal for me right now.' },
    { label: '😊 Mood meal', text: 'I need a comfort food suggestion based on how I feel.' },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => dispatch(closeChat())} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🤖 Guardian AI</Text>
        <TouchableOpacity onPress={() => dispatch(clearChat())} style={styles.clearBtn}>
          <Text style={styles.clearBtnText}>Clear</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Message list */}
        <ScrollView
          ref={scrollRef}
          style={styles.messageList}
          contentContainerStyle={styles.messageListContent}
        >
          {messages.map((msg) => (
            <View
              key={msg.id}
              style={[styles.bubble, msg.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant]}
            >
              <Text style={[styles.bubbleText, msg.role === 'user' ? styles.bubbleTextUser : styles.bubbleTextAssistant]}>
                {msg.content}
              </Text>
              <Text style={styles.bubbleTime}>
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          ))}

          {/* Streaming in-progress bubble */}
          {isStreaming && (
            <View style={styles.bubbleAssistant}>
              <Text style={styles.bubbleTextAssistant}>
                {streamingText || ''}
              </Text>
              {streamingText.length === 0 && (
                <View style={styles.typingDots}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                </View>
              )}
            </View>
          )}

          {/* Error display */}
          {error && (
            <View style={styles.errorBubble}>
              <Text style={styles.errorBubbleText}>⚠️ {error}</Text>
              <TouchableOpacity onPress={() => dispatch(sendMessage(messages[messages.length - 1]?.content || ''))}>
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Quick actions — only show if few messages */}
        {messages.length <= 2 && !isStreaming && (
          <View style={styles.quickActions}>
            {quickActions.map((qa) => (
              <TouchableOpacity
                key={qa.label}
                style={styles.quickChip}
                onPress={() => {
                  setInputText('');
                  dispatch(sendMessage(qa.text));
                }}
              >
                <Text style={styles.quickChipText}>{qa.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={handleSend}
            placeholder="Ask me anything..."
            placeholderTextColor={Colors.gray400}
            multiline
            maxHeight={100}
            returnKeyType="send"
            editable={!isStreaming}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (isStreaming || !inputText.trim()) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={isStreaming || !inputText.trim()}
          >
            <Text style={styles.sendBtnText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray200,
  },
  backBtn: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  backBtnText: {
    fontSize: Typography.sizes.base,
    color: Colors.primary,
    fontWeight: Typography.weights.semibold,
  },
  headerTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
  },
  clearBtn: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  clearBtnText: {
    fontSize: Typography.sizes.sm,
    color: Colors.gray500,
  },

  // Message list
  messageList: {
    flex: 1,
  },
  messageListContent: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },

  // Bubbles
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xs,
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary,
  },
  bubbleAssistant: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  bubbleText: {
    fontSize: Typography.sizes.base,
    lineHeight: Typography.sizes.base * 1.5,
  },
  bubbleTextUser: {
    color: '#fff',
  },
  bubbleTextAssistant: {
    color: Colors.textPrimary,
  },
  bubbleTime: {
    fontSize: Typography.sizes.xs,
    color: Colors.gray400,
    marginTop: 4,
    textAlign: 'right',
  },

  // Typing indicator
  typingDots: {
    paddingVertical: Spacing.xs,
  },

  // Error
  errorBubble: {
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#FFB3B3',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    alignSelf: 'flex-start',
    maxWidth: '85%',
  },
  errorBubbleText: {
    fontSize: Typography.sizes.sm,
    color: '#D32F2F',
  },
  retryText: {
    fontSize: Typography.sizes.sm,
    color: Colors.primary,
    fontWeight: Typography.weights.semibold,
    marginTop: 4,
  },

  // Quick actions
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  quickChip: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
  },
  quickChipText: {
    fontSize: Typography.sizes.sm,
    color: Colors.primary,
    fontWeight: Typography.weights.semibold,
  },

  // Input bar
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.xs,
    padding: Spacing.sm,
    backgroundColor: Colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: Colors.gray200,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    fontSize: Typography.sizes.base,
    color: Colors.textPrimary,
    minHeight: 44,
  },
  sendBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: Colors.gray300,
  },
  sendBtnText: {
    color: '#fff',
    fontWeight: Typography.weights.semibold,
    fontSize: Typography.sizes.sm,
  },
});
