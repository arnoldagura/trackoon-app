import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useAuthStore } from '../store/authStore';
import AuthStack from './AuthStack';
import AppTabs from './AppTabs';
import EditTransactionScreen from '../screens/app/EditTransactionScreen';
import CategoriesScreen from '../screens/app/CategoriesScreen';
import EditCategoryScreen from '../screens/app/EditCategoryScreen';

export type AppStackParamList = {
  AppTabs: undefined;
  EditTransaction: { transactionId: string };
  Categories: undefined;
  EditCategory: { categoryId?: string };
};

const AppStack = createNativeStackNavigator<AppStackParamList>();
const RootStack = createNativeStackNavigator();

function AppNavigator() {
  return (
    <AppStack.Navigator>
      <AppStack.Screen
        name="AppTabs"
        component={AppTabs}
        options={{ headerShown: false }}
      />
      <AppStack.Screen
        name="EditTransaction"
        component={EditTransactionScreen}
        options={{ title: 'Edit Transaction', presentation: 'card' }}
      />
      <AppStack.Screen
        name="Categories"
        component={CategoriesScreen}
        options={{ title: 'Categories', presentation: 'card' }}
      />
      <AppStack.Screen
        name="EditCategory"
        component={EditCategoryScreen}
        options={({ route }) =>
          ({ title: (route.params as any)?.categoryId ? 'Edit Category' : 'New Category', presentation: 'card' })}
      />
    </AppStack.Navigator>
  );
}

export default function RootNavigator() {
  const session = useAuthStore((s) => s.session);
  const loading = useAuthStore((s) => s.loading);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {session ? <AppNavigator /> : <AuthStack />}
    </NavigationContainer>
  );
}
