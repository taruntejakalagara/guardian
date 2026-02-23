import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Provider } from 'react-redux';
import { BlurView } from 'expo-blur';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { store } from './src/store/store';
import { Colors, BorderRadius, Spacing } from './src/constants/colors';

// ─── SCREENS ─────────────────────────────────────────────────────────────────
// Auth & Onboarding
import LoginScreen from './src/screens/LoginScreen';
import VisualOnboardingScreen from './src/screens/VisualOnboardingScreen';
import ConversationalOnboardingScreen from './src/screens/ConversationalOnboardingScreen';
import PaywallScreen from './src/screens/PaywallScreen';

// Main Tabs
import GenZHomeScreen from './src/screens/GenZHomeScreen';
import WorkoutScreen from './src/screens/WorkoutScreen';
import WeeklyMealPlanScreen from './src/screens/WeeklyMealPlanScreen';
import ProfileScreen from './src/screens/ProfileScreen';

// Stack Screens
import BudgetScreen from './src/screens/BudgetScreen';
import PantryScreen from './src/screens/PantryScreen';
import AIChatScreen from './src/screens/AIChatScreen';
import RecipeDetailScreen from './src/screens/RecipeDetailScreen';
import SuccessScreen from './src/screens/SuccessScreen';

// Voice Cooking
import VoiceCookingGuideScreen from './src/screens/VoiceCookingGuideScreen';
import CookingModeScreen from './src/screens/CookingModeScreen';
import EnhancedVoiceCookingScreen from './src/screens/EnhancedVoiceCookingScreen';
import AnimatedCookingGuideScreen from './src/screens/AnimatedCookingGuideScreen';

// Extended Features (ported from hh + health)
import WorkoutSessionScreen from './src/screens/WorkoutSessionScreen';
import AchievementsScreen from './src/screens/AchievementsScreen';
import YouTubeImportScreen from './src/screens/YouTubeImportScreen';
import RecipeMorphScreen from './src/screens/RecipeMorphScreen';
import FoodCameraScreen from './src/screens/FoodCameraScreen';
import GroceryListScreen from './src/screens/GroceryListScreen';
import NotificationPreferencesScreen from './src/screens/NotificationPreferencesScreen';
import StoreScreen from './src/screens/StoreScreen';
import BarcodeScannerScreen from './src/screens/BarcodeScannerScreen';
import WearableDashboardScreen from './src/screens/WearableDashboardScreen';
import ProgressDashboardScreen from './src/screens/ProgressDashboardScreen';
import PantryChefScreen from './src/screens/PantryChefScreen';
import SmartGroceryListScreen from './src/screens/SmartGroceryListScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// ─── TAB ICONS ───────────────────────────────────────────────────────────────
function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  // Clean SVG-like text icons instead of emojis
  const icons: Record<string, string> = {
    Home: '⌂', Workouts: '◎', Plan: '▤', Profile: '○',
  };
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 2 }}>
      <Text style={{
        fontSize: label === 'Home' ? 22 : 20,
        color: focused ? '#1A1A1A' : '#B0B0B0',
        fontWeight: focused ? '700' : '400',
      }}>{icons[label] || '•'}</Text>
      <Text style={{
        fontSize: 10,
        fontWeight: focused ? '600' : '500',
        color: focused ? '#1A1A1A' : '#B0B0B0',
        marginTop: 1,
        letterSpacing: 0.2,
      }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

// ─── MAIN TABS ───────────────────────────────────────────────────────────────
function MainTabs() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 12);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarIcon: ({ focused }) => <TabIcon label={route.name} focused={focused} />,
        tabBarActiveTintColor: '#1A1A1A',
        tabBarInactiveTintColor: '#B0B0B0',
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 56 + bottomPad,
          borderTopWidth: 1,
          borderTopColor: '#EBEBEB',
          backgroundColor: '#FFFFFF',
          paddingBottom: bottomPad,
          paddingTop: 6,
          elevation: 0,
          shadowOpacity: 0,
        },
      })}
    >
      <Tab.Screen name="Home" component={GenZHomeScreen} />
      <Tab.Screen name="Workouts" component={WorkoutScreen} />
      <Tab.Screen name="Plan" component={WeeklyMealPlanScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

// ─── ROOT NAVIGATOR ──────────────────────────────────────────────────────────
export default function App() {
  return (
    <SafeAreaProvider>
    <Provider store={store}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Main">
          {/* Auth & Onboarding Flow */}
          <Stack.Screen name="VisualOnboarding" component={VisualOnboardingScreen} />
          <Stack.Screen name="ConversationalOnboarding" component={ConversationalOnboardingScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Paywall" component={PaywallScreen} />

          {/* Main App (tabs) */}
          <Stack.Screen name="Main" component={MainTabs} />

          {/* Stack Screens (push over tabs) */}
          <Stack.Screen name="Budget" component={BudgetScreen} />
          <Stack.Screen name="Pantry" component={PantryScreen} />
          <Stack.Screen name="AIChat" component={AIChatScreen} />
          <Stack.Screen name="RecipeDetail" component={RecipeDetailScreen} />
          <Stack.Screen name="GroceryList" component={GroceryListScreen} />
          <Stack.Screen name="Success" component={SuccessScreen} />

          {/* Voice Cooking */}
          <Stack.Screen name="VoiceCookingGuide" component={VoiceCookingGuideScreen} />
          <Stack.Screen name="VoiceCookingMode" component={CookingModeScreen} />
          <Stack.Screen name="CookingMode" component={CookingModeScreen} />
          <Stack.Screen name="EnhancedVoiceCooking" component={EnhancedVoiceCookingScreen} />
          <Stack.Screen name="AnimatedCookingGuide" component={AnimatedCookingGuideScreen} />

          {/* Workouts & Fitness (from health repo) */}
          <Stack.Screen name="WorkoutSession" component={WorkoutSessionScreen} />
          <Stack.Screen name="Achievements" component={AchievementsScreen} />

          {/* Recipe Extensions (from hh repo) */}
          <Stack.Screen name="YouTubeImport" component={YouTubeImportScreen} />
          <Stack.Screen name="RecipeMorph" component={RecipeMorphScreen} />
          <Stack.Screen name="FoodCamera" component={FoodCameraScreen} />
          <Stack.Screen name="NotificationPreferences" component={NotificationPreferencesScreen} />
          <Stack.Screen name="Store" component={StoreScreen} />
          <Stack.Screen name="BarcodeScanner" component={BarcodeScannerScreen} />
          <Stack.Screen name="WearableDashboard" component={WearableDashboardScreen} />
          <Stack.Screen name="ProgressDashboard" component={ProgressDashboardScreen} />
          <Stack.Screen name="PantryChef" component={PantryChefScreen} />
          <Stack.Screen name="SmartGrocery" component={SmartGroceryListScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </Provider>
    </SafeAreaProvider>
  );
}
