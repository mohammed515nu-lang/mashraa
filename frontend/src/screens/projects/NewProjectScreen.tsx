import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getApiErrorMessage } from '../../api/http';
import { aiAPI } from '../../api/services';
import { TopBar } from '../../components/TopBar';
import { useStore } from '../../store/useStore';
import { useAppTheme, pressableRipple, radius, space, touch } from '../../theme';
import type { AppPalette } from '../../theme/palettes';

export function NewProjectScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createNewProjectStyles(colors), [colors]);
  const createProject = useStore((s) => s.createProject);
  const [projectName, setProjectName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expectedEndDate, setExpectedEndDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [estimating, setEstimating] = useState(false);

  const save = async () => {
    if (saving) return;
    const normalizedName = projectName.trim();
    if (!normalizedName) {
      Alert.alert('بيانات ناقصة', 'الرجاء إدخال اسم المشروع.');
      return;
    }
    const normalizedLocation = location.trim();
    if (!normalizedLocation) {
      Alert.alert('بيانات ناقصة', 'الرجاء إدخال موقع المشروع قبل الإنشاء.');
      return;
    }
    const numericBudget = Number(budget.trim());
    const parsedBudget = Number.isFinite(numericBudget) && numericBudget > 0 ? numericBudget : undefined;

    try {
      setSaving(true);
      await createProject({
        name: normalizedName,
        location: normalizedLocation,
        description: description.trim() || undefined,
        budget: parsedBudget,
        startDate: startDate.trim() || undefined,
        expectedEndDate: expectedEndDate.trim() || undefined,
        status: 'pending',
      });
      Alert.alert('تم', 'تم إنشاء المشروع وحفظه على الخادم.');
      router.back();
    } catch (err) {
      Alert.alert('تعذر إنشاء المشروع', getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const estimateProject = async () => {
    if (estimating) return;
    const normalizedName = projectName.trim() || 'مشروع جديد';
    const normalizedLocation = location.trim() || 'غير محدد';
    const normalizedBudget = budget.trim() || 'غير محدد';
    try {
      setEstimating(true);
      const prompt = `أعطني تقدير تكلفة وخطة صرف أولية لمشروع باسم "${normalizedName}" في "${normalizedLocation}" بميزانية "${normalizedBudget}" وتاريخ بدء "${startDate || 'غير محدد'}" وانتهاء متوقع "${expectedEndDate || 'غير محدد'}".`;
      const res = await aiAPI.ask(prompt);
      Alert.alert('تقدير مبدئي من بنيان AI', res.answer);
    } catch (err) {
      Alert.alert('تعذر التقدير', getApiErrorMessage(err));
    } finally {
      setEstimating(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <TopBar title="مشروع جديد" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={styles.card}>
          <Text style={styles.label}>
            اسم المشروع <Text style={styles.star}>*</Text>
          </Text>
          <TextInput
            placeholder="مثال: مشروع فيلا الياسمين"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            value={projectName}
            onChangeText={setProjectName}
            textAlign="right"
          />
          <Text style={styles.label}>وصف المشروع</Text>
          <TextInput
            placeholder="وصف مختصر عن المشروع..."
            placeholderTextColor={colors.placeholder}
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            textAlign="right"
            multiline
          />
          <Text style={styles.label}>
            موقع المشروع <Text style={styles.star}>*</Text>
          </Text>
          <View style={styles.inputRow}>
            <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
            <TextInput
              placeholder="المدينة / المنطقة"
              placeholderTextColor={colors.placeholder}
              style={[styles.input, styles.inputFlex]}
              value={location}
              onChangeText={setLocation}
              textAlign="right"
            />
          </View>
          <Text style={styles.label}>الميزانية (ل.س)</Text>
          <TextInput
            placeholder="0"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            value={budget}
            onChangeText={setBudget}
            keyboardType="decimal-pad"
            textAlign="right"
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => void estimateProject()}
            disabled={estimating}
            {...pressableRipple(colors.primaryTint12)}
            style={[styles.estimate, estimating && styles.createBtnDisabled]}
          >
            <Ionicons name="calculator-outline" size={20} color={colors.onPrimary} style={{ marginLeft: space.sm }} />
            <Text style={styles.estimateText}>{estimating ? 'جاري التقدير...' : 'تقدير التكلفة'}</Text>
          </Pressable>
          <Text style={styles.label}>تاريخ البدء</Text>
          <TextInput
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            value={startDate}
            onChangeText={setStartDate}
            textAlign="right"
          />
          <Text style={styles.label}>تاريخ الانتهاء المتوقع</Text>
          <TextInput
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            value={expectedEndDate}
            onChangeText={setExpectedEndDate}
            textAlign="right"
          />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={save}
          disabled={saving}
          {...pressableRipple(colors.primaryTint18)}
          style={[styles.createBtn, saving && styles.createBtnDisabled]}
        >
          <Ionicons name="checkmark-circle-outline" size={22} color={colors.onPrimary} style={{ marginLeft: space.sm }} />
          <Text style={styles.createBtnText}>{saving ? 'جاري الإنشاء...' : 'إنشاء المشروع'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function createNewProjectStyles(colors: AppPalette) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingHorizontal: space.lg, paddingBottom: space.xxl },
  card: {
    backgroundColor: colors.surfaceMid,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    padding: space.lg,
  },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '700', textAlign: 'right', marginBottom: space.sm },
  star: { color: colors.text },
  input: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    color: colors.textSecondary,
    marginBottom: space.md,
    minHeight: touch.minHeight,
  },
  inputRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    paddingHorizontal: space.md,
    marginBottom: space.md,
    minHeight: touch.minHeight,
  },
  inputFlex: { flex: 1, borderWidth: 0, marginBottom: 0, minHeight: undefined },
  textArea: { minHeight: 90, textAlignVertical: 'top' },
  estimate: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: space.md,
    marginBottom: space.md,
    minHeight: touch.minHeight,
  },
  estimateText: { color: colors.onPrimary, fontWeight: '900', fontSize: 15 },
  footer: { padding: space.lg, paddingBottom: space.xl, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  createBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: space.md + 2,
    minHeight: touch.minHeight + 4,
  },
  createBtnDisabled: { opacity: 0.65 },
  createBtnText: { color: colors.onPrimary, fontWeight: '900', fontSize: 16 },
});
}
