import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getApiErrorMessage } from '../../api/http';
import { ApiStateView } from '../../components/ApiStateView';
import { navigateFromRoot } from '../../navigation/rootNavigation';
import { useStore } from '../../store/useStore';
import { useAppTheme, pressableRipple, radius, space, touch } from '../../theme';
import type { AppPalette } from '../../theme/palettes';

export function ProjectsScreen() {
  const router = useRouter();
  const role = useStore((s) => s.user?.role);
  const projects = useStore((s) => s.projects);
  const refreshProjects = useStore((s) => s.refreshProjects);
  const deleteProject = useStore((s) => s.deleteProject);
  const isClient = role === 'client';
  const { colors } = useAppTheme();
  const styles = useMemo(() => createProjectsStyles(colors), [colors]);
  const hasProjects = projects.length > 0;
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      await refreshProjects();
    } catch (err) {
      setLoadError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [refreshProjects]);

  useFocusEffect(
    useCallback(() => {
      void loadProjects();
    }, [loadProjects])
  );

  const onDelete = (projectId: string) => {
    Alert.alert('حذف المشروع', 'هل أنت متأكد من حذف المشروع؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await deleteProject(projectId);
              Alert.alert('تم', 'تم حذف المشروع بنجاح.');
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
      <View style={styles.root}>
        <Text style={styles.pageTitle}>{isClient ? 'مشاريعي' : 'مشاريع العمل'}</Text>
        {loading && !hasProjects ? (
          <ApiStateView mode="loading" title="جاري تحميل المشاريع..." />
        ) : loadError && !hasProjects ? (
          <ApiStateView mode="error" title="تعذر تحميل المشاريع" subtitle={loadError} onRetry={() => void loadProjects()} />
        ) : hasProjects ? (
          <ScrollView contentContainerStyle={styles.listWrap} keyboardShouldPersistTaps="handled">
            {projects.map((project) => (
              <View key={project.id} style={styles.projectCard}>
                <View style={styles.projectHeader}>
                  <Ionicons name="folder-open-outline" size={20} color={colors.primary} />
                  <Text style={styles.projectTitle}>{project.name}</Text>
                </View>
                <Text style={styles.projectMeta}>المدينة: {project.location ?? '-'}</Text>
                {project.description ? <Text style={styles.projectMeta}>الوصف: {project.description}</Text> : null}
                <Text style={styles.projectMeta}>
                  الحالة:{' '}
                  {project.status === 'pending'
                    ? 'قيد الانتظار'
                    : project.status === 'in-progress'
                      ? 'قيد التنفيذ'
                      : project.status === 'completed'
                        ? 'مكتمل'
                        : 'ملغي'}
                </Text>
                {typeof project.budget === 'number' ? (
                  <Text style={styles.projectMeta}>الميزانية: {project.budget.toLocaleString()} ل.س</Text>
                ) : null}
                {project.startDate ? <Text style={styles.projectMeta}>البدء: {project.startDate.slice(0, 10)}</Text> : null}
                {project.expectedEndDate ? (
                  <Text style={styles.projectMeta}>الانتهاء المتوقع: {project.expectedEndDate.slice(0, 10)}</Text>
                ) : null}
                <View style={styles.actionsRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => onDelete(project.id)}
                    {...pressableRipple(colors.primaryTint12)}
                    style={[styles.actionBtn, styles.deleteBtn]}
                  >
                    <Text style={styles.actionText}>حذف</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/edit-project/${project.id}` as any)}
                    {...pressableRipple(colors.primaryTint12)}
                    style={styles.actionBtn}
                  >
                    <Text style={styles.actionText}>تعديل</Text>
                  </Pressable>
                </View>
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => navigateFromRoot('NewProject')}
              {...pressableRipple(colors.primaryTint12)}
              style={[styles.cta, styles.secondaryCta]}
            >
              <Text style={styles.ctaText}>إنشاء مشروع آخر</Text>
            </Pressable>
          </ScrollView>
        ) : (
          <View>
            <ApiStateView
              mode="empty"
              title={isClient ? 'لا مشاريع مسجلة بعد' : 'لا مشاريع بعد'}
              subtitle={
                isClient
                  ? 'ابدأ بربط مشروع مع مقاول أو تابع العروض من المحادثات.'
                  : 'أنشئ مشروعاً لتتبّع الميزانية والمواعيد والمواد.'
              }
            />
            {isClient ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => navigateFromRoot('DiscoverUsers')}
                {...pressableRipple(colors.primaryTint12)}
                style={styles.cta}
              >
                <Text style={styles.ctaText}>البحث عن مقاولين</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => navigateFromRoot('NewProject')}
                {...pressableRipple(colors.primaryTint12)}
                style={styles.cta}
              >
                <Text style={styles.ctaText}>مشروع جديد</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function createProjectsStyles(colors: AppPalette) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  root: { flex: 1, paddingHorizontal: space.lg },
  pageTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'right',
    marginBottom: space.lg,
    marginTop: space.sm,
  },
  listWrap: { gap: space.sm, paddingBottom: space.xl },
  projectCard: {
    backgroundColor: colors.surfaceMid,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    padding: space.md,
  },
  projectHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.sm, marginBottom: space.xs },
  projectTitle: { color: colors.text, fontWeight: '900', fontSize: 16, flex: 1, textAlign: 'right' },
  projectMeta: { color: colors.textMuted, textAlign: 'right', marginTop: 2 },
  actionsRow: { flexDirection: 'row-reverse', gap: space.sm, marginTop: space.sm },
  actionBtn: {
    flex: 1,
    minHeight: touch.minHeight - 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderMuted,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceMid,
  },
  deleteBtn: { borderColor: colors.reportValue },
  actionText: { color: colors.text, fontWeight: '800' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: space.xxl * 2 },
  emptyTitle: { color: colors.textMuted, fontSize: 17, fontWeight: '800', marginTop: space.lg },
  emptySub: { color: colors.placeholder, textAlign: 'center', marginTop: space.sm, paddingHorizontal: space.xl },
  cta: {
    marginTop: space.xl,
    backgroundColor: colors.primary,
    paddingHorizontal: space.xxl,
    paddingVertical: space.md,
    borderRadius: radius.lg,
    minHeight: touch.minHeight,
    justifyContent: 'center',
  },
  secondaryCta: { marginTop: space.md },
  ctaText: { color: colors.onPrimary, fontWeight: '900', fontSize: 16 },
});
}
