import React, { useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { useDatabase } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { useNavigation } from '@react-navigation/native';
import { Category } from '../../database/models/Category';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme';
import { TransactionType } from '../../types';

// ------- row -------

interface CategoryRowProps {
  category: Category;
  onEdit: (c: Category) => void;
  onDelete: (c: Category) => void;
}

function CategoryRow({ category, onEdit, onDelete }: CategoryRowProps) {
  const { colors } = useTheme();
  const swipeRef = useRef<Swipeable>(null);

  const renderRightActions = () => (
    <TouchableOpacity
      style={styles.deleteAction}
      onPress={() => {
        swipeRef.current?.close();
        onDelete(category);
      }}
      accessibilityLabel={`Delete ${category.name}`}
    >
      <Text style={styles.deleteActionText}>Delete</Text>
    </TouchableOpacity>
  );

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRightActions}
      rightThreshold={40}
      overshootRight={false}
    >
      <TouchableOpacity
        style={[styles.row, { backgroundColor: colors.cardBg }]}
        onPress={() => onEdit(category)}
        activeOpacity={0.7}
        accessibilityLabel={`Edit ${category.name}`}
      >
        <View style={[styles.iconBubble, { backgroundColor: (category.color ?? colors.textMuted) + '22' }]}>
          <Text style={styles.rowIcon}>{category.icon ?? '📦'}</Text>
        </View>
        <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>
          {category.name}
        </Text>
        <Text style={[styles.rowChevron, { color: colors.textMuted }]}>›</Text>
      </TouchableOpacity>
    </Swipeable>
  );
}

// ------- section header -------

function SectionHeader({ label }: { label: string }) {
  const { colors, fontSize, fontWeight } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionHeaderText, { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }]}>
        {label}
      </Text>
    </View>
  );
}

// ------- screen -------

type ListItem =
  | { kind: 'header'; label: string; key: string }
  | { kind: 'category'; category: Category; key: string };

export default function CategoriesScreen() {
  const database = useDatabase();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const { colors } = useTheme();
  const navigation = useNavigation<any>();

  const [categories, setCategories] = useState<Category[]>([]);

  React.useEffect(() => {
    if (!userId) return;
    const sub = database
      .get<Category>('categories')
      .query(Q.where('user_id', userId))
      .observe()
      .subscribe(setCategories);
    return () => sub.unsubscribe();
  }, [userId, database]);

  const handleEdit = (category: Category) => {
    navigation.navigate('EditCategory', { categoryId: category.id });
  };

  const handleDelete = (category: Category) => {
    Alert.alert(
      'Delete Category',
      `Delete "${category.name}"? Transactions in this category will become uncategorized.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await database.write(async () => {
                await category.markAsDeleted();
              });
            } catch {
              Alert.alert('Error', 'Failed to delete category');
            }
          },
        },
      ]
    );
  };

  const income = categories.filter((c) => c.type === 'income');
  const expense = categories.filter((c) => c.type === 'expense');

  const listData: ListItem[] = [
    { kind: 'header', label: 'INCOME', key: 'h-income' },
    ...income.map((c) => ({ kind: 'category' as const, category: c, key: c.id })),
    { kind: 'header', label: 'EXPENSE', key: 'h-expense' },
    ...expense.map((c) => ({ kind: 'category' as const, category: c, key: c.id })),
  ];

  const renderItem = ({ item }: { item: ListItem }) => {
    if (item.kind === 'header') {
      return <SectionHeader label={item.label} />;
    }
    return (
      <CategoryRow
        category={item.category}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.pageBg }]}>
      <FlatList
        data={listData}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>No categories yet</Text>
          </View>
        }
      />
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => navigation.navigate('EditCategory', {})}
        accessibilityLabel="Add category"
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: 96 },

  sectionHeader: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 6,
  },
  sectionHeaderText: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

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
  rowIcon: { fontSize: 20 },
  rowName: { flex: 1, fontSize: 15, fontWeight: '500' },
  rowChevron: { fontSize: 20 },

  deleteAction: {
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
  },
  deleteActionText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  empty: { padding: 48, alignItems: 'center' },
  emptyText: { fontSize: 15 },

  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 32 },
});
