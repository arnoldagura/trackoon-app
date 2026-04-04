import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { useDatabase } from '@nozbe/watermelondb/react';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Category } from '../../database/models/Category';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme';
import { Button } from '../../components';
import { TransactionType } from '../../types';
import type { AppStackParamList } from '../../navigation/RootNavigator';

// ------- Emoji palette -------

const EMOJI_OPTIONS = [
  // Income
  '💼', '💰', '💵', '🚀', '📈', '🎁', '➕', '🏆', '⭐', '💎',
  // Expense — food
  '🍔', '🍕', '☕', '🍎', '🛒',
  // Transport
  '🚗', '✈️', '🚌', '⛽', '🚲',
  // Home
  '🏠', '💡', '🔧', '🧹', '📦',
  // Health
  '❤️', '💊', '🏋️', '🧘', '🩺',
  // Entertainment
  '🎬', '🎮', '🎵', '📚', '🎨',
  // Shopping
  '🛍️', '👗', '💄', '📱', '🖥️',
  // Other
  '📊', '🗂️', '🌱', '🌍', '❓',
];

// ------- Color palette -------

const COLOR_OPTIONS = [
  '#10B981', '#059669', '#34D399', '#6EE7B7',
  '#EF4444', '#F97316', '#F59E0B', '#FBBF24',
  '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899',
  '#6B7280', '#374151', '#14B8A6', '#0EA5E9',
];

// ------- screen -------

type RouteParams = { categoryId?: string };

export default function EditCategoryScreen() {
  const database = useDatabase();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<{ EditCategory: RouteParams }, 'EditCategory'>>();

  const categoryId = route.params?.categoryId;
  const isEdit = !!categoryId;

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [icon, setIcon] = useState(EMOJI_OPTIONS[0]);
  const [color, setColor] = useState(COLOR_OPTIONS[0]);

  // Load existing category if editing
  useEffect(() => {
    if (!categoryId) return;
    database.get<Category>('categories').find(categoryId).then((cat) => {
      setName(cat.name);
      setType(cat.type);
      setIcon(cat.icon ?? EMOJI_OPTIONS[0]);
      setColor(cat.color ?? COLOR_OPTIONS[0]);
      setLoading(false);
    }).catch(() => {
      Alert.alert('Error', 'Category not found');
      navigation.goBack();
    });
  }, [categoryId, database, navigation]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Validation', 'Category name is required');
      return;
    }
    if (!userId) return;

    setSaving(true);
    try {
      await database.write(async () => {
        if (isEdit && categoryId) {
          const cat = await database.get<Category>('categories').find(categoryId);
          await cat.update((record) => {
            record.name = trimmed;
            record.type = type;
            record.icon = icon;
            record.color = color;
          });
        } else {
          await database.get<Category>('categories').create((record) => {
            record.userId = userId;
            record.name = trimmed;
            record.type = type;
            record.icon = icon;
            record.color = color;
          });
        }
      });
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!categoryId) return;
    Alert.alert(
      'Delete Category',
      `Delete "${name}"? Transactions will become uncategorized.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await database.write(async () => {
                const cat = await database.get<Category>('categories').find(categoryId);
                await cat.markAsDeleted();
              });
              navigation.goBack();
            } catch {
              Alert.alert('Error', 'Failed to delete category');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.pageBg }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.pageBg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Name */}
        <Text style={[styles.label, { color: colors.textMuted }]}>Name</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Freelance Work"
          placeholderTextColor={colors.textMuted}
          maxLength={40}
          returnKeyType="done"
          accessibilityLabel="Category name"
        />

        {/* Type */}
        <Text style={[styles.label, { color: colors.textMuted }]}>Type</Text>
        <View style={[styles.typeTabs, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          {(['income', 'expense'] as TransactionType[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[
                styles.typeTab,
                type === t && {
                  backgroundColor: t === 'income' ? colors.income : colors.expense,
                },
              ]}
              onPress={() => setType(t)}
              accessibilityLabel={`Set type to ${t}`}
              accessibilityState={{ selected: type === t }}
            >
              <Text style={[styles.typeTabText, { color: type === t ? colors.white : colors.textMuted }]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Icon picker */}
        <Text style={[styles.label, { color: colors.textMuted }]}>Icon</Text>
        <View style={[styles.iconPreviewRow]}>
          <View style={[styles.iconPreview, { backgroundColor: color + '22' }]}>
            <Text style={styles.iconPreviewEmoji}>{icon}</Text>
          </View>
          <Text style={[styles.iconPreviewLabel, { color: colors.textMuted }]}>Selected</Text>
        </View>
        <FlatList
          data={EMOJI_OPTIONS}
          keyExtractor={(e) => e}
          numColumns={8}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.emojiCell,
                item === icon && { backgroundColor: color + '22', borderRadius: 8 },
              ]}
              onPress={() => setIcon(item)}
              accessibilityLabel={`Select emoji ${item}`}
            >
              <Text style={styles.emojiCellText}>{item}</Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.emojiGrid}
        />

        {/* Color picker */}
        <Text style={[styles.label, { color: colors.textMuted }]}>Color</Text>
        <View style={styles.colorGrid}>
          {COLOR_OPTIONS.map((c) => (
            <TouchableOpacity
              key={c}
              style={[
                styles.colorSwatch,
                { backgroundColor: c },
                c === color && styles.colorSwatchSelected,
              ]}
              onPress={() => setColor(c)}
              accessibilityLabel={`Select color ${c}`}
              accessibilityState={{ selected: c === color }}
            />
          ))}
        </View>

        {/* Save */}
        <Button
          label={isEdit ? 'Save Changes' : 'Create Category'}
          onPress={handleSave}
          loading={saving}
          style={styles.saveButton}
        />

        {/* Delete (edit mode only) */}
        {isEdit && (
          <Button
            label="Delete Category"
            variant="danger"
            onPress={handleDelete}
            style={styles.deleteButton}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 16, paddingBottom: 40 },

  label: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 20,
  },

  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },

  typeTabs: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  typeTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  typeTabText: {
    fontSize: 14,
    fontWeight: '600',
  },

  iconPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  iconPreview: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPreviewEmoji: { fontSize: 24 },
  iconPreviewLabel: { fontSize: 13 },

  emojiGrid: { paddingVertical: 4 },
  emojiCell: {
    flex: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  emojiCellText: { fontSize: 22 },

  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 4,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  colorSwatchSelected: {
    transform: [{ scale: 1.25 }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },

  saveButton: { marginTop: 28 },
  deleteButton: { marginTop: 12 },
});
