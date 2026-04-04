import React, { useState } from 'react';
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Category } from '../database/models/Category';
import { useTheme } from '../theme';

// ------- types -------

export type TypeFilter = 'all' | 'income' | 'expense';

export interface MonthFilter {
  year: number;
  month: number; // 1-12
}

export interface FilterState {
  type: TypeFilter;
  categoryIds: string[];
  month: MonthFilter | null;
}

export const DEFAULT_FILTER_STATE: FilterState = {
  type: 'all',
  categoryIds: [],
  month: null,
};

// ------- helpers -------

function monthLabel(m: MonthFilter): string {
  const date = new Date(m.year, m.month - 1, 1);
  return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function buildMonthOptions(): MonthFilter[] {
  const options: MonthFilter[] = [];
  const now = new Date();
  for (let i = 0; i < 13; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    options.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
  }
  return options;
}

// ------- CategoryFilterModal -------

interface CategoryFilterModalProps {
  visible: boolean;
  categories: Category[];
  selected: string[];
  onDone: (ids: string[]) => void;
  onClose: () => void;
}

export function CategoryFilterModal({
  visible,
  categories,
  selected,
  onDone,
  onClose,
}: CategoryFilterModalProps) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState<string[]>(selected);

  // Sync draft when modal opens with new selection
  React.useEffect(() => {
    if (visible) setDraft(selected);
  }, [visible, selected]);

  const toggle = (id: string) => {
    setDraft((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalSheet, { backgroundColor: colors.cardBg }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Cancel category filter">
              <Text style={[styles.modalHeaderBtn, { color: colors.textMuted }]}>Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Filter by Category</Text>
            <TouchableOpacity
              onPress={() => onDone(draft)}
              accessibilityLabel="Apply category filter"
            >
              <Text style={[styles.modalHeaderBtn, { color: colors.primary }]}>Done</Text>
            </TouchableOpacity>
          </View>

          {categories.length === 0 ? (
            <View style={styles.modalEmpty}>
              <Text style={[styles.modalEmptyText, { color: colors.textMuted }]}>
                No categories yet
              </Text>
            </View>
          ) : (
            <FlatList
              data={categories}
              keyExtractor={(c) => c.id}
              renderItem={({ item }) => {
                const checked = draft.includes(item.id);
                return (
                  <TouchableOpacity
                    style={[
                      styles.categoryRow,
                      { borderBottomColor: colors.border },
                      checked && { backgroundColor: colors.primary + '10' },
                    ]}
                    onPress={() => toggle(item.id)}
                    accessibilityLabel={`${checked ? 'Deselect' : 'Select'} ${item.name}`}
                    accessibilityState={{ selected: checked }}
                  >
                    <View
                      style={[
                        styles.categoryIcon,
                        { backgroundColor: item.color ?? colors.textMuted + '33' },
                      ]}
                    >
                      <Text style={styles.categoryIconText}>{item.icon ?? '📦'}</Text>
                    </View>
                    <Text
                      style={[
                        styles.categoryName,
                        { color: colors.text },
                        checked && { color: colors.primary, fontWeight: '600' },
                      ]}
                    >
                      {item.name}
                    </Text>
                    {checked && (
                      <Text style={[styles.checkmark, { color: colors.primary }]}>✓</Text>
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

// ------- MonthPickerModal -------

interface MonthPickerModalProps {
  visible: boolean;
  selected: MonthFilter | null;
  onSelect: (m: MonthFilter | null) => void;
  onClose: () => void;
}

export function MonthPickerModal({
  visible,
  selected,
  onSelect,
  onClose,
}: MonthPickerModalProps) {
  const { colors } = useTheme();
  const options = buildMonthOptions();

  const isSelected = (m: MonthFilter) =>
    selected?.year === m.year && selected?.month === m.month;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalSheet, { backgroundColor: colors.cardBg }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Cancel month filter">
              <Text style={[styles.modalHeaderBtn, { color: colors.textMuted }]}>Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Filter by Month</Text>
            <View style={styles.modalHeaderBtn} />
          </View>

          <TouchableOpacity
            style={[
              styles.monthRow,
              { borderBottomColor: colors.border },
              !selected && { backgroundColor: colors.primary + '10' },
            ]}
            onPress={() => { onSelect(null); onClose(); }}
            accessibilityLabel="All time"
            accessibilityState={{ selected: !selected }}
          >
            <Text
              style={[
                styles.monthLabel,
                { color: colors.text },
                !selected && { color: colors.primary, fontWeight: '600' },
              ]}
            >
              All time
            </Text>
            {!selected && (
              <Text style={[styles.checkmark, { color: colors.primary }]}>✓</Text>
            )}
          </TouchableOpacity>

          <FlatList
            data={options}
            keyExtractor={(m) => `${m.year}-${m.month}`}
            renderItem={({ item }) => {
              const sel = isSelected(item);
              return (
                <TouchableOpacity
                  style={[
                    styles.monthRow,
                    { borderBottomColor: colors.border },
                    sel && { backgroundColor: colors.primary + '10' },
                  ]}
                  onPress={() => { onSelect(item); onClose(); }}
                  accessibilityLabel={monthLabel(item)}
                  accessibilityState={{ selected: sel }}
                >
                  <Text
                    style={[
                      styles.monthLabel,
                      { color: colors.text },
                      sel && { color: colors.primary, fontWeight: '600' },
                    ]}
                  >
                    {monthLabel(item)}
                  </Text>
                  {sel && (
                    <Text style={[styles.checkmark, { color: colors.primary }]}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

// ------- FilterBar -------

interface FilterBarProps {
  filters: FilterState;
  categories: Category[];
  onChange: (next: FilterState) => void;
}

export function FilterBar({ filters, categories, onChange }: FilterBarProps) {
  const { colors } = useTheme();
  const [showCatModal, setShowCatModal] = useState(false);
  const [showMonthModal, setShowMonthModal] = useState(false);

  const setType = (type: TypeFilter) => onChange({ ...filters, type });

  const applyCategoryFilter = (ids: string[]) => {
    onChange({ ...filters, categoryIds: ids });
    setShowCatModal(false);
  };

  const clearCategory = (id: string) => {
    onChange({ ...filters, categoryIds: filters.categoryIds.filter((x) => x !== id) });
  };

  const clearMonth = () => onChange({ ...filters, month: null });

  const activeCategories = categories.filter((c) => filters.categoryIds.includes(c.id));
  const hasChips = activeCategories.length > 0 || filters.month !== null;

  const typeOptions: { label: string; value: TypeFilter }[] = [
    { label: 'All', value: 'all' },
    { label: 'Income', value: 'income' },
    { label: 'Expense', value: 'expense' },
  ];

  return (
    <>
      <View style={[styles.filterBar, { backgroundColor: colors.cardBg, borderBottomColor: colors.border }]}>
        {/* Type tabs */}
        <View style={[styles.typeTabs, { backgroundColor: colors.pageBg }]}>
          {typeOptions.map(({ label, value }) => {
            const active = filters.type === value;
            return (
              <TouchableOpacity
                key={value}
                style={[
                  styles.typeTab,
                  active && { backgroundColor: colors.primary },
                ]}
                onPress={() => setType(value)}
                accessibilityLabel={`Show ${label} transactions`}
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.typeTabText,
                    { color: active ? colors.white : colors.textMuted },
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Icon buttons row */}
        <View style={styles.filterButtons}>
          <TouchableOpacity
            style={[
              styles.filterBtn,
              { borderColor: filters.categoryIds.length > 0 ? colors.primary : colors.border },
              filters.categoryIds.length > 0 && { backgroundColor: colors.primary + '10' },
            ]}
            onPress={() => setShowCatModal(true)}
            accessibilityLabel="Filter by category"
          >
            <Text
              style={[
                styles.filterBtnText,
                { color: filters.categoryIds.length > 0 ? colors.primary : colors.textMuted },
              ]}
            >
              Category{filters.categoryIds.length > 0 ? ` (${filters.categoryIds.length})` : ''}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterBtn,
              { borderColor: filters.month ? colors.primary : colors.border },
              filters.month && { backgroundColor: colors.primary + '10' },
            ]}
            onPress={() => setShowMonthModal(true)}
            accessibilityLabel="Filter by month"
          >
            <Text
              style={[
                styles.filterBtnText,
                { color: filters.month ? colors.primary : colors.textMuted },
              ]}
            >
              {filters.month ? monthLabel(filters.month) : 'Month'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Active filter chips */}
        {hasChips && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {filters.month && (
              <TouchableOpacity
                style={[styles.chip, { backgroundColor: colors.primary + '18', borderColor: colors.primary + '44' }]}
                onPress={clearMonth}
                accessibilityLabel={`Remove month filter: ${monthLabel(filters.month)}`}
              >
                <Text style={[styles.chipText, { color: colors.primary }]}>
                  {monthLabel(filters.month)} ✕
                </Text>
              </TouchableOpacity>
            )}
            {activeCategories.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.chip, { backgroundColor: (c.color ?? colors.primary) + '18', borderColor: (c.color ?? colors.primary) + '44' }]}
                onPress={() => clearCategory(c.id)}
                accessibilityLabel={`Remove category filter: ${c.name}`}
              >
                <Text style={[styles.chipText, { color: c.color ?? colors.primary }]}>
                  {c.icon} {c.name} ✕
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      <CategoryFilterModal
        visible={showCatModal}
        categories={categories}
        selected={filters.categoryIds}
        onDone={applyCategoryFilter}
        onClose={() => setShowCatModal(false)}
      />

      <MonthPickerModal
        visible={showMonthModal}
        selected={filters.month}
        onSelect={(m) => onChange({ ...filters, month: m })}
        onClose={() => setShowMonthModal(false)}
      />
    </>
  );
}

// ------- styles -------

const styles = StyleSheet.create({
  // Filter bar
  filterBar: {
    paddingTop: 10,
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  typeTabs: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
    marginBottom: 8,
  },
  typeTab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  typeTabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  filterBtn: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterBtnText: {
    fontSize: 12,
    fontWeight: '500',
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingTop: 6,
  },
  chip: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
  },

  // Modal shared
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '70%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalHeaderBtn: {
    fontSize: 14,
    fontWeight: '600',
    minWidth: 55,
    textAlign: 'center',
  },
  modalEmpty: {
    padding: 32,
    alignItems: 'center',
  },
  modalEmptyText: {
    fontSize: 14,
  },

  // Category rows
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  categoryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  categoryIconText: {
    fontSize: 18,
  },
  categoryName: {
    flex: 1,
    fontSize: 15,
  },
  checkmark: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },

  // Month rows
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    justifyContent: 'space-between',
  },
  monthLabel: {
    fontSize: 15,
  },
});
