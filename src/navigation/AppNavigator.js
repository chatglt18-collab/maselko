import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import COLORS from '../utils/colors';

// Screens
import LoginScreen from '../screens/LoginScreen';
import MechanicRequestsScreen from '../screens/MechanicRequestsScreen';
import AdminScreen from '../screens/AdminScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Иконки для табов (простые текстовые)
const TabIcon = ({ icon, focused, color }) => (
  <Text style={{ fontSize: 24, color }}>{icon}</Text>
);

// Навигация для работника (worker)
const WorkerTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textSecondary,
      tabBarStyle: {
        backgroundColor: COLORS.cardBackground,
        borderTopColor: COLORS.border,
        paddingBottom: 5,
        height: 60,
      },
      tabBarLabelStyle: {
        fontSize: 12,
        marginTop: -5,
      },
    }}
  >
    <Tab.Screen
      name="MyRequests"
      component={MechanicRequestsScreen}
      options={{
        tabBarLabel: 'Мои заявки',
        tabBarIcon: ({ focused, color }) => (
          <TabIcon icon="📋" focused={focused} color={color} />
        ),
      }}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{
        tabBarLabel: 'Профиль',
        tabBarIcon: ({ focused, color }) => (
          <TabIcon icon="👤" focused={focused} color={color} />
        ),
      }}
    />
  </Tab.Navigator>
);

// Главная навигация
const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>МАСЕЛКО</Text>
        </View>
        <Text style={styles.loadingText}>Загрузка...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : user.role === 'admin' ? (
          <Stack.Screen name="Admin" component={AdminScreen} />
        ) : (
          <Stack.Screen name="WorkerMain" component={WorkerTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
  },
  logoContainer: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 40,
    paddingVertical: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  logoText: {
    fontSize: 30,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  loadingText: {
    color: COLORS.textLight,
    fontSize: 16,
    marginTop: 20,
  },
});

export default AppNavigator;
