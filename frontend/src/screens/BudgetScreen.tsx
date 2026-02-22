import React from 'react';
import { View, SafeAreaView, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';
import EmptyState from '../components/ui/EmptyState';

export default function BudgetScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <EmptyState
          type="budget"
          onAction={() => console.log('Log meal')}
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
