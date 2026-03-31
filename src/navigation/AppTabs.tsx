import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import DashboardScreen from '../screens/app/DashboardScreen';
import TransactionsScreen from '../screens/app/TransactionsScreen';
import AddTransactionScreen from '../screens/app/AddTransactionScreen';
import ProfileScreen from '../screens/app/ProfileScreen';

export type AppTabsParamList = {
  Dashboard: undefined;
  Transactions: { categoryFilter?: string } | undefined;
  Add: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<AppTabsParamList>();

export default function AppTabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Add" component={AddTransactionScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
