import React from 'react';
import { View, SafeAreaView, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';
import EmptyState from '../components/ui/EmptyState';

export default function ProfileScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <EmptyState
          type="biometrics"
          onAction={() => console.log('Connect device')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
  },
});
