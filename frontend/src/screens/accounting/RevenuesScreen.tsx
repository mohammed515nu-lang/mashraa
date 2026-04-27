import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ApiStateView } from '../../components/ApiStateView';
import { TopBar } from '../../components/TopBar';
import { getApiErrorMessage } from '../../api/http';
import { pushStackRoute } from '../../navigation/href';
import { useStore } from '../../store/useStore';
import { useAppTheme, pressableRipple, radius, space, touch } from '../../theme';
import type { AppPalette } from '../../theme/palettes';

export function RevenuesScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createRevenuesStyles(colors), [colors]);
  const revenueReports = useStore((s) => s.revenueReports);
  const refreshRevenueReports = useStore((s) => s.refreshRevenueReports);
  const deleteAccountingReport = useStore((s) => s.deleteAccountingReport);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const totalRevenue = revenueReports.reduce((sum, r) => {
    const amount = (r.data as any)?.amount;
    return sum + (typeof amount === 'number' ? amount : 0);
  }, 0);

  const loadRevenues = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      await refreshRevenueReports();
    } catch (err) {
      setLoadError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [refreshRevenueReports]);

  useFocusEffect(
    useCallback(() => {
      void loadRevenues();
    }, [loadRevenues])
  );

  const onDelete = (id: string) => {
    Alert.alert('حذف الإيراد', 'هل تريد حذف هذا الإيراد؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await deleteAccountingReport(id);
            } catch (err) {
              Alert.alert('تعذر الحذف', getApiErrorMessage(err));
            }
          })();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <TopBar
        title="الإيرادات"
        leftAction={
          <Pressable onPress={() => pushStackRoute('AddRevenue')} hitSlop={12}>
            <Ionicons name="add" size={28} color={colors.text} />
          </Pressable>
        }
      />
      <View style={styles.summary}>
        <Text style={styles.sumLabel}>إجمالي الإيرادات</Text>
        <View style={styles.sumRow}>
          <Text style={styles.sumVal}>{totalRevenue.toLocaleString()} ل.س</Text>
          <Ionicons name="trending-up" size={18} color={colors.success} style={{ marginRight: space.sm }} />
        </View>
      </View>
      {loading && revenueReports.length === 0 ? (
        <ApiStateView mode="loading" title="جاري تحميل الإيرادات..." />
      ) : loadError && revenueReports.length === 0 ? (
        <ApiStateView mode="error" title="تعذر تحميل الإيرادات" subtitle={loadError} onRetry={() => void loadRevenues()} />
      ) : revenueReports.length === 0 ? (
        <View>
          <ApiStateView mode="empty" title="لا توجد إيرادات" />
          <Pressable
            accessibilityRole="button"
            onPress={() => pushStackRoute('AddRevenue')}
            {...pressableRipple(colors.primaryTint12)}
            style={styles.cta}
          >
            <Text style={styles.ctaText}>إضافة إيراد</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listWrap} keyboardShouldPersistTaps="handled">
          {revenueReports.map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta}>العميل: {(item.data as any)?.clientName ?? '-'}</Text>
              <Text style={styles.cardMeta}>
                المبلغ: {typeof (item.data as any)?.amount === 'number' ? (item.data as any).amount.toLocaleString() : '-'} ل.س
              </Text>
              <Text style={styles.cardMeta}>الحالة: {(item.data as any)?.received ? 'مستلم' : 'معلق'}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => onDelete(item.id)}
                {...pressableRipple(colors.primaryTint12)}
                style={styles.deleteBtn}
              >
                <Text style={styles.deleteTxt}>حذف</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function createRevenuesStyles(colors: AppPalette) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  listWrap: { paddingHorizontal: space.lg, paddingBottom: space.xl, gap: space.sm },
  card: {
    backgroundColor: colors.surfaceMid,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    padding: space.md,
  },
  cardTitle: { color: colors.text, fontWeight: '900', textAlign: 'right', marginBottom: space.xs },
  cardMeta: { color: colors.textMuted, textAlign: 'right' },
  deleteBtn: {
    marginTop: space.sm,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  deleteTxt: { color: colors.danger, fontWeight: '800' },
  summary: {
    marginHorizontal: space.lg,
    backgroundColor: colors.surfaceMid,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    padding: space.lg,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.md,
  },
  sumRow: { flexDirection: 'row-reverse', alignItems: 'center' },
  sumVal: { color: colors.success, fontWeight: '900', fontSize: 18 },
  sumLabel: { color: colors.textMuted, fontWeight: '700', textAlign: 'right' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  empty: { color: colors.textMuted, marginTop: space.lg, fontWeight: '700' },
  cta: {
    marginTop: space.xl,
    backgroundColor: colors.primary,
    paddingHorizontal: space.xxl,
    paddingVertical: space.md,
    borderRadius: radius.lg,
    minHeight: touch.minHeight,
    justifyContent: 'center',
  },
  ctaText: { color: colors.onPrimary, fontWeight: '900', fontSize: 16 },
});
}
