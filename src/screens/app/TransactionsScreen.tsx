import React, { useCallback, useMemo, useRef } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { useDatabase } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Transaction } from '../../database/models/Transaction';
import { Category } from '../../database/models/Category';
import { useAuthStore } from '../../store/authStore';
import { useSync } from '../../hooks/useSync';
import type { AppTabsParamList } from '../../navigation/AppTabs';

// ------- helpers -------

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

function formatDateHeader(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (dateStr === today.toISOString().slice(0, 10)) return 'Today';
  if (dateStr === yesterday.toISOString().slice(0, 10)) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

// ------- types -------

type GroupedItem =
  | { kind: 'header'; date: string; key: string }
  | { kind: 'row'; transaction: Transaction; category: Category | undefined; key: string };

// ------- sub-components -------

function EmptyState() {
  const navigation = useNavigation<any>();
  return (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>💸</Text>
      <Text style={styles.emptyTitle}>No transactions yet</Text>
      <Text style={styles.emptySubtitle}>
        Start tracking by adding your first transaction.
      </Text>
      <TouchableOpacity
        style={styles.emptyButton}
        onPress={() => navigation.navigate('Add')}
      >
        <Text style={styles.emptyButtonText}>Add Transaction</Text>
      </TouchableOpacity>
    </View>
  );
}

interface TransactionRowProps {
  transaction: Transaction;
  category: Category | undefined;
  onPress: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

function TransactionRow({ transaction, category, onPress, onDelete }: TransactionRowProps) {
  const swipeableRef = useRef<Swipeable>(null);
  const isIncome = transaction.type === 'income';
  const amountColor = isIncome ? COLORS.income : COLORS.expense;
  const sign = isIncome ? '+' : '-';

  const renderRightActions = () => (
    <TouchableOpacity
      style={styles.deleteAction}
      onPress={() => {
        swipeableRef.current?.close();
        onDelete(transaction);
      }}
      accessibilityLabel="Delete transaction"
    >
      <Text style={styles.deleteActionText}>Delete</Text>
    </TouchableOpacity>
  );

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      rightThreshold={40}
      overshootRight={false}
    >
      <TouchableOpacity
        style={styles.row}
        onPress={() => onPress(transaction)}
        activeOpacity={0.7}
      >
        <View style={[styles.iconBubble, { backgroundColor: category?.color ?? COLORS.muted + '22' }]}>
          <Text style={styles.rowIcon}>{category?.icon ?? '📦'}</Text>
        </View>

        <View style={styles.rowMeta}>
          <Text style={styles.rowCategory} numberOfLines={1}>
            {category?.name ?? 'Uncategorized'}
          </Text>
          {transaction.note ? (
            <Text style={styles.rowNote} numberOfLines={1}>
              {transaction.note}
            </Text>
          ) : null}
        </View>

        <Text style={[styles.rowAmount, { color: amountColor }]}>
          {sign}{formatCurrency(transaction.amount)}
        </Text>
      </TouchableOpacity>
    </Swipeable>
  );
}

// ------- sync footer -------

function formatLastSynced(date: Date | null): string {
  if (!date) return 'Never synced';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Synced just now';
  if (diffMin === 1) return 'Synced 1 minute ago';
  if (diffMin < 60) return `Synced ${diffMin} minutes ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr === 1) return 'Synced 1 hour ago';
  return `Synced ${diffHr} hours ago`;
}

interface SyncFooterProps {
  syncState: 'idle' | 'syncing' | 'error';
  lastSyncedAt: Date | null;
  isOnline: boolean;
  onRetry: () => void;
}

function SyncFooter({ syncState, lastSyncedAt, isOnline, onRetry }: SyncFooterProps) {
  if (syncState === 'error') {
    return (
      <View style={styles.syncFooter}>
        <Text style={styles.syncFooterError}>Sync failed</Text>
        <TouchableOpacity onPress={onRetry} accessibilityLabel="Retry sync">
          <Text style={styles.syncFooterRetry}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (syncState === 'syncing') {
    return (
      <View style={styles.syncFooter}>
        <Text style={styles.syncFooterText}>Syncing…</Text>
      </View>
    );
  }

  return (
    <View style={styles.syncFooter}>
      <Text style={[styles.syncFooterText, !isOnline && styles.syncFooterOffline]}>
        {formatLastSynced(lastSyncedAt)}
      </Text>
    </View>
  );
}

// ------- screen -------

export default function TransactionsScreen() {
  const database = useDatabase();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const { syncState, lastSyncedAt, isOnline, runSync } = useSync(userId);
  const route = useRoute<RouteProp<AppTabsParamList, 'Transactions'>>();
  const categoryFilter = route.params?.categoryFilter ?? null;

  const navigation = useNavigation<any>();

  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [categoryMap, setCategoryMap] = React.useState<Record<string, Category>>({});

  // Subscribe to transactions via WatermelonDB observable
  React.useEffect(() => {
    if (!userId) return;

    const txCollection = database.get<Transaction>('transactions');
    const catCollection = database.get<Category>('categories');

    const baseConditions = categoryFilter
      ? [Q.where('user_id', userId), Q.where('category_id', categoryFilter), Q.sortBy('date', Q.desc)]
      : [Q.where('user_id', userId), Q.sortBy('date', Q.desc)];

    const txSubscription = txCollection
      .query(...baseConditions)
      .observe()
      .subscribe((txList) => setTransactions(txList));

    const catSubscription = catCollection
      .query(Q.where('user_id', userId))
      .observe()
      .subscribe((catList) => {
        const map: Record<string, Category> = {};
        catList.forEach((c) => { map[c.id] = c; });
        setCategoryMap(map);
      });

    return () => {
      txSubscription.unsubscribe();
      catSubscription.unsubscribe();
    };
  }, [userId, database]);

  // Group transactions by date
  const listData = useMemo<GroupedItem[]>(() => {
    if (transactions.length === 0) return [];

    const groups: Record<string, Transaction[]> = {};
    transactions.forEach((tx) => {
      if (!groups[tx.date]) groups[tx.date] = [];
      groups[tx.date].push(tx);
    });

    const sorted = Object.keys(groups).sort((a, b) => (a > b ? -1 : 1));
    const items: GroupedItem[] = [];

    sorted.forEach((date) => {
      items.push({ kind: 'header', date, key: `header-${date}` });
      groups[date].forEach((tx) => {
        items.push({ kind: 'row', transaction: tx, category: categoryMap[tx.categoryId], key: tx.id });
      });
    });

    return items;
  }, [transactions, categoryMap]);

  const handleRowPress = useCallback((tx: Transaction) => {
    navigation.navigate('EditTransaction', { transactionId: tx.id });
  }, [navigation]);

  const handleDelete = useCallback((tx: Transaction) => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await database.write(async () => {
                await tx.markAsDeleted();
              });
            } catch {
              Alert.alert('Error', 'Failed to delete transaction');
            }
          },
        },
      ]
    );
  }, [database]);

  const renderItem = useCallback(({ item }: { item: GroupedItem }) => {
    if (item.kind === 'header') {
      return (
        <View style={styles.dateHeader}>
          <Text style={styles.dateHeaderText}>{formatDateHeader(item.date)}</Text>
        </View>
      );
    }
    return (
      <TransactionRow
        transaction={item.transaction}
        category={item.category}
        onPress={handleRowPress}
        onDelete={handleDelete}
      />
    );
  }, [handleRowPress, handleDelete]);

  return (
    <View style={styles.container}>
      {!isOnline ? (
        <View style={styles.offlineBanner} accessibilityRole="alert">
          <Text style={styles.offlineBannerText}>You're offline — showing local data</Text>
        </View>
      ) : null}
      {categoryFilter ? (
        <TouchableOpacity
          style={styles.filterBanner}
          onPress={() => navigation.setParams({ categoryFilter: undefined })}
          accessibilityLabel="Clear category filter"
        >
          <Text style={styles.filterBannerText}>Filtered by category</Text>
          <Text style={styles.filterBannerClear}>✕ Clear</Text>
        </TouchableOpacity>
      ) : null}
      <FlatList
        data={listData}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        contentContainerStyle={listData.length === 0 ? styles.emptyFill : styles.listContent}
        ListEmptyComponent={<EmptyState />}
        refreshControl={
          <RefreshControl
            refreshing={syncState === 'syncing'}
            onRefresh={runSync}
            tintColor={COLORS.primary}
          />
        }
        ListFooterComponent={
          listData.length > 0 ? (
            <SyncFooter
              syncState={syncState}
              lastSyncedAt={lastSyncedAt}
              isOnline={isOnline}
              onRetry={runSync}
            />
          ) : null
        }
        removeClippedSubviews
        maxToRenderPerBatch={20}
        windowSize={10}
      />
    </View>
  );
}

// ------- styles -------

const COLORS = {
  primary: '#6366F1',
  income: '#10B981',
  expense: '#EF4444',
  text: '#111827',
  muted: '#6B7280',
  cardBg: '#FFFFFF',
  pageBg: '#F3F4F6',
  border: '#E5E7EB',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.pageBg,
  },
  listContent: {
    paddingBottom: 32,
  },
  emptyFill: {
    flexGrow: 1,
  },

  // Date header
  dateHeader: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 6,
  },
  dateHeaderText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Transaction row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowIcon: {
    fontSize: 20,
  },
  rowMeta: {
    flex: 1,
    marginRight: 8,
  },
  rowCategory: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  rowNote: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 2,
  },
  rowAmount: {
    fontSize: 16,
    fontWeight: '700',
  },

  // Filter banner
  filterBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.primary + '18',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primary + '33',
  },
  filterBannerText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '500',
  },
  filterBannerClear: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '700',
  },

  // Swipe delete action
  deleteAction: {
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
  },
  deleteActionText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },

  // Offline banner
  offlineBanner: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
  },
  offlineBannerText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  // Sync footer
  syncFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  syncFooterText: {
    fontSize: 12,
    color: COLORS.muted,
  },
  syncFooterOffline: {
    color: '#F59E0B',
  },
  syncFooterError: {
    fontSize: 12,
    color: COLORS.expense,
  },
  syncFooterRetry: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: '700',
  },

  // Empty state
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
  },
  emptyButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
