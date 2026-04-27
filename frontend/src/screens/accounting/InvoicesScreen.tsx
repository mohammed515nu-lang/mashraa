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

export function InvoicesScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createInvoicesStyles(colors), [colors]);
  const invoiceReports = useStore((s) => s.invoiceReports);
  const refreshInvoiceReports = useStore((s) => s.refreshInvoiceReports);
  const deleteAccountingReport = useStore((s) => s.deleteAccountingReport);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadInvoices = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      await refreshInvoiceReports();
    } catch (err) {
      setLoadError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [refreshInvoiceReports]);

  useFocusEffect(
    useCallback(() => {
      void loadInvoices();
    }, [loadInvoices])
  );

  const onDelete = (id: string) => {
    Alert.alert('حذف الفاتورة', 'هل تريد حذف هذه الفاتورة؟', [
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
        title="الفواتير"
        leftAction={
          <Pressable
            accessibilityRole="button"
            onPress={() => pushStackRoute('NewInvoice')}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="add" size={28} color={colors.text} />
          </Pressable>
        }
      />
      {loading && invoiceReports.length === 0 ? (
        <ApiStateView mode="loading" title="جاري تحميل الفواتير..." />
      ) : loadError && invoiceReports.length === 0 ? (
        <ApiStateView mode="error" title="تعذر تحميل الفواتير" subtitle={loadError} onRetry={() => void loadInvoices()} />
      ) : invoiceReports.length === 0 ? (
        <View>
          <ApiStateView mode="empty" title="لا توجد فواتير" />
          <Pressable
            accessibilityRole="button"
            onPress={() => pushStackRoute('NewInvoice')}
            {...pressableRipple(colors.primaryTint12)}
            style={styles.cta}
          >
            <Text style={styles.ctaText}>فاتورة جديدة</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.listWrap} keyboardShouldPersistTaps="handled">
          {invoiceReports.map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta}>الرقم: {item.reportNumber ?? item.id}</Text>
              <Text style={styles.cardMeta}>الحالة: {item.status ?? 'completed'}</Text>
              <Text style={styles.cardMeta}>
                المبلغ: {typeof (item.data as any)?.amount === 'number' ? (item.data as any).amount.toLocaleString() : '-'} ل.س
              </Text>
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

function createInvoicesStyles(colors: AppPalette) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  listWrap: { padding: space.lg, gap: space.sm, paddingBottom: space.xl },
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
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  empty: { color: colors.textMuted, fontSize: 16, fontWeight: '700', marginTop: space.lg },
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
