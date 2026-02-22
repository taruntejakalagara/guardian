import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { Colors } from '../constants/colors';
import EmptyState from '../components/ui/EmptyState';

const COMMON_STAPLES = [
  { name: 'Eggs', emoji: '🥚' },
  { name: 'Rice', emoji: '🍚' },
  { name: 'Spinach', emoji: '🥬' },
  { name: 'Chicken', emoji: '🍗' },
  { name: 'Olive Oil', emoji: '🫒' },
];

export default function PantryScreen() {
  const handleQuickAdd = (itemName: string) => {
    console.log('Quick add:', itemName);
    // TODO: Call pantryService.addItem
  };

  return (
    <SafeAreaView style={styles.container}>
      <EmptyState 
        type="pantry" 
        onAction={() => console.log('Add ingredient')}
        onQuickAdd={handleQuickAdd}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
