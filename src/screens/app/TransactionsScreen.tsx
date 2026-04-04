import React, { useCallback, useMemo, useRef, useState } from 'react';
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
import { useTheme } from '../../theme';
import { EmptyState, FilterBar, DEFAULT_FILTER_STATE } from '../../components';
import type { FilterState } from '../../components';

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

function monthStartEnd(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

// ------- types -------

type GroupedItem =
  | { kind: 'header'; date: string; key: string }
  | { kind: 'row'; transaction: Transaction; category: Category | undefined; key: string };

// ------- sub-components -------

interface TransactionRowProps {
  transaction: Transaction;
  category: Category | undefined;
  onPress: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
}

const TransactionRow = React.memo(function TransactionRow({ transaction, category, onPress, onDelete }: TransactionRowProps) {
  const swipeableRef = useRef<Swipeable>(null);
  const { colors } = useTheme();
  const isIncome = transaction.type === 'income';
  const amountColor = isIncome ? colors.income : colors.expense;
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
        style={[styles.row, { backgroundColor: colors.cardBg }]}
        onPress={() => onPress(transaction)}
        activeOpacity={0.7}
      >
        <View style={[styles.iconBubble, { backgroundColor: category?.color ?? colors.textMuted + '22' }]}>
          <Text style={styles.rowIcon}>{category?.icon ?? '📦'}</Text>
        </View>

        <View style={styles.rowMeta}>
          <Text style={[styles.rowCategory, { color: colors.text }]} numberOfLines={1}>
            {category?.name ?? 'Uncategorized'}
          </Text>
          {transaction.note ? (
            <Text style={[styles.rowNote, { color: colors.textMuted }]} numberOfLines={1}>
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
});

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

const SyncFooter = React.memo(function SyncFooter({ syncState, lastSyncedAt, isOnline, onRetry }: SyncFooterProps) {
  const { colors } = useTheme();

  if (syncState === 'error') {
    return (
      <View style={styles.syncFooter}>
        <Text style={[styles.syncFooterError, { color: colors.expense }]}>Sync failed</Text>
        <TouchableOpacity onPress={onRetry} accessibilityLabel="Retry sync">
          <Text style={[styles.syncFooterRetry, { color: colors.primary }]}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (syncState === 'syncing') {
    return (
      <View style={styles.syncFooter}>
        <Text style={[styles.syncFooterText, { color: colors.textMuted }]}>Syncing…</Text>
      </View>
    );
  }

  return (
    <View style={styles.syncFooter}>
      <Text style={[styles.syncFooterText, { color: isOnline ? colors.textMuted : '#F59E0B' }]}>
        {formatLastSynced(lastSyncedAt)}
      </Text>
    </View>
  );
});

// ------- screen -------

export default function TransactionsScreen() {
  const database = useDatabase();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const { syncState, lastSyncedAt, isOnline, runSync } = useSync(userId);
  const { colors } = useTheme();
  const route = useRoute<RouteProp<AppTabsParamList, 'Transactions'>>();
  const navigation = useNavigation<any>();

  // Seed filter from navigation param (from dashboard category tap)
  const [filters, setFilters] = useState<FilterState>(() => {
    const navCategoryFilter = route.params?.categoryFilter ?? null;
    return navCategoryFilter
      ? { ...DEFAULT_FILTER_STATE, categoryIds: [navCategoryFilter] }
      : DEFAULT_FILTER_STATE;
  });

  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [categoryMap, setCategoryMap] = React.useState<Record<string, Category>>({});

  // Subscribe to transactions via WatermelonDB observable
  React.useEffect(() => {
    if (!userId) return;

    const txCollection = database.get<Transaction>('transactions');
    const catCollection = database.get<Category>('categories');

    // Build query conditions from filter state
    const conditions: Q.Clause[] = [Q.where('user_id', userId)];

    if (filters.type !== 'all') {
      conditions.push(Q.where('type', filters.type));
    }

    if (filters.categoryIds.length > 0) {
      conditions.push(Q.where('category_id', Q.oneOf(filters.categoryIds)));
    }

    if (filters.month) {
      const { start, end } = monthStartEnd(filters.month.year, filters.month.month);
      conditions.push(Q.where('date', Q.gte(start)));
      conditions.push(Q.where('date', Q.lte(end)));
    }

    conditions.push(Q.sortBy('date', Q.desc));

    const txSubscription = txCollection
      .query(...conditions)
      .observe()
      .subscribe((txList) => setTransactions(txList));

    const catSubscription = catCollection
      .query(Q.where('user_id', userId))
      .observe()
      .subscribe((catList) => {
        setCategories(catList);
        const map: Record<string, Category> = {};
        catList.forEach((c) => { map[c.id] = c; });
        setCategoryMap(map);
      });

    return () => {
      txSubscription.unsubscribe();
      catSubscription.unsubscribe();
    };
  }, [userId, database, filters]);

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
          <Text style={[styles.dateHeaderText, { color: colors.textMuted }]}>{formatDateHeader(item.date)}</Text>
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
  }, [handleRowPress, handleDelete, colors.textMuted]);

  return (
    <View style={[styles.container, { backgroundColor: colors.pageBg }]}>
      {!isOnline ? (
        <View style={styles.offlineBanner} accessibilityRole="alert">
          <Text style={styles.offlineBannerText}>You're offline — showing local data</Text>
        </View>
      ) : null}

      <FilterBar
        filters={filters}
        categories={categories}
        onChange={setFilters}
      />

      <FlatList
        data={listData}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        contentContainerStyle={listData.length === 0 ? styles.emptyFill : styles.listContent}
        ListEmptyComponent={
          <EmptyState
            icon="💸"
            title="No transactions yet"
            subtitle="Start tracking by adding your first transaction."
            actionLabel="Add Transaction"
            onAction={() => navigation.navigate('Add')}
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={syncState === 'syncing'}
            onRefresh={runSync}
            tintColor={colors.primary}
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
        initialNumToRender={15}
        maxToRenderPerBatch={20}
        updateCellsBatchingPeriod={50}
        windowSize={10}
      />
    </View>
  );
}

// ------- styles -------

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Transaction row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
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
  },
  rowNote: {
    fontSize: 13,
    marginTop: 2,
  },
  rowAmount: {
    fontSize: 16,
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
  },
  syncFooterError: {
    fontSize: 12,
  },
  syncFooterRetry: {
    fontSize: 12,
    fontWeight: '700',
  },
});
