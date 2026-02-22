import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Provider } from 'react-redux';
import { BlurView } from 'expo-blur';
import { store } from './src/store/store';
import { Colors, BorderRadius, Spacing } from './src/constants/colors';

import HomeScreen from './src/screens/HomeScreen';
import GenZHomeScreen from './src/screens/GenZHomeScreen';
import VoiceCookingGuideScreen from './src/screens/VoiceCookingGuideScreen';
import BudgetScreen from './src/screens/BudgetScreen';
import PantryScreen from './src/screens/PantryScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SuccessScreen from './src/screens/SuccessScreen';
import ConversationalOnboardingScreen from './src/screens/ConversationalOnboardingScreen';
import VisualOnboardingScreen from './src/screens/VisualOnboardingScreen';
import VoiceCookingModeScreen from './src/screens/VoiceCookingModeScreen';
import EnhancedVoiceCookingScreen from './src/screens/EnhancedVoiceCookingScreen';
import AnimatedCookingGuideScreen from './src/screens/AnimatedCookingGuideScreen';
import WeeklyMealPlanScreen from './src/screens/WeeklyMealPlanScreen';
import GroceryListScreen from './src/screens/GroceryListScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.biometricMint,
        tabBarInactiveTintColor: Colors.gray600,
        tabBarStyle: {
          display: 'none',
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 110,
          borderTopWidth: 1,
          borderTopColor: 'rgba(0, 0, 0, 0.08)',
          backgroundColor: 'transparent',
          paddingBottom: 45,
          paddingTop: 10,
          elevation: 0,
        },
        tabBarBackground: () => (
          <BlurView
            tint="light"
            intensity={95}
            style={StyleSheet.absoluteFill}
          />
        ),
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          letterSpacing: 0.3,
          marginBottom: 0,
        },
        tabBarIconStyle: {
          marginTop: 5,
        },
      }}
    >
      <Tab.Screen 
        name="Home" 
        component={GenZHomeScreen}
        options={{ tabBarStyle: { display: 'none' } }}
      />
      <Tab.Screen 
        name="Budget" 
        component={BudgetScreen}
      />
      <Tab.Screen 
        name="Pantry" 
        component={PantryScreen}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="VisualOnboarding" component={VisualOnboardingScreen} />
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="ConversationalOnboarding" component={ConversationalOnboardingScreen} />
          <Stack.Screen name="VoiceCookingMode" component={VoiceCookingModeScreen} />
          <Stack.Screen name="EnhancedVoiceCooking" component={EnhancedVoiceCookingScreen} />
          <Stack.Screen name="AnimatedCookingGuide" component={AnimatedCookingGuideScreen} />
          <Stack.Screen name="WeeklyMealPlan" component={WeeklyMealPlanScreen} />
          <Stack.Screen 
            name="VoiceCookingGuide" 
            component={VoiceCookingGuideScreen} 
            options={{ headerShown: false }} 
          />
          <Stack.Screen name="GroceryList" component={GroceryListScreen} />
          <Stack.Screen name="Success" component={SuccessScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </Provider>
  );
}
