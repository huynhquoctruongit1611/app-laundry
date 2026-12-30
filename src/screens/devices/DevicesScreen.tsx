import React from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { authApi, type LoginSession } from '@/api/auth.api';
import { extractError } from '@/api/client';
import { formatDateTime } from '@/lib/utils';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

const METHOD_LABEL: Record<LoginSession['method'], string> = {
  PASSWORD: 'Email + mật khẩu',
  POS: 'Chọn cửa hàng trên POS',
  SWITCH: 'Đổi tiệm',
  LEGACY: 'Đăng nhập từ trước',
};

const STATUS: Record<LoginSession['status'], { label: string; color: string }> = {
  ACTIVE: { label: 'Đang đăng nhập', color: colors.success },
  EXPIRED: { label: 'Hết hạn', color: colors.textMuted },
  LOGGED_OUT: { label: 'Đã đăng xuất', color: colors.textMuted },
  REVOKED: { label: 'Bị đăng xuất từ xa', color: colors.danger },
};

export function DevicesScreen() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ['auth', 'sessions'], queryFn: authApi.sessions });
  const revoke = useMutation({
    mutationFn: authApi.revokeSession,
    onSuccess: () => {
      Toast.show({ type: 'success', text1: 'Đã đăng xuất thiết bị' });
      qc.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
    onError: (err) => Toast.show({ type: 'error', text1: extractError(err).message }),
  });

  const confirmRevoke = (s: LoginSession) =>
    Alert.alert('Đăng xuất thiết bị?', `${s.deviceName} sẽ bị đăng xuất khỏi tài khoản ${s.userName}.`, [
      { text: 'Đóng', style: 'cancel' },
      { text: 'Đăng xuất', style: 'destructive', onPress: () => revoke.mutate(s.id) },
    ]);

  const renderItem = ({ item: s }: { item: LoginSession }) => (
    <Card>
      <CardContent style={styles.item}>
        <Text style={styles.name}>
          {s.deviceName}
          {s.isCurrent ? <Text style={{ color: colors.primary }}> (máy này)</Text> : null}
        </Text>
        <Text style={styles.account}>
          {s.userName} ({s.role === 'ADMIN' ? 'Quản lý' : 'Nhân viên'}) · {s.userEmail}
        </Text>
        <Text style={styles.muted}>Dùng gần nhất: {formatDateTime(s.lastSeenAt)}</Text>
        <Text style={styles.muted}>
          Đăng nhập: {formatDateTime(s.createdAt)} · {METHOD_LABEL[s.method]}
        </Text>
        {(s.ip || s.appVersion) && (
          <Text style={styles.muted}>
            {[s.ip && `IP ${s.ip}`, s.appVersion && `App ${s.appVersion}`].filter(Boolean).join(' · ')}
          </Text>
        )}
        <View style={styles.footer}>
          <Text style={[styles.status, { color: STATUS[s.status].color }]}>{STATUS[s.status].label}</Text>
          {s.status === 'ACTIVE' && !s.isCurrent && (
            <Button size="sm" variant="outline" disabled={revoke.isPending} onPress={() => confirmRevoke(s)}>
              Đăng xuất
            </Button>
          )}
        </View>
      </CardContent>
    </Card>
  );

  return (
    <FlatList
      style={styles.container}
      data={query.data ?? []}
      keyExtractor={(s) => s.id}
      renderItem={renderItem}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => query.refetch()}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
      ListEmptyComponent={
        query.isLoading ? (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} />
        ) : query.isError ? (
          <EmptyState title="Không tải được danh sách" description={extractError(query.error).message} />
        ) : (
          <EmptyState title="Chưa có thiết bị nào" />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.md, gap: spacing.sm, flexGrow: 1 },
  item: { padding: spacing.md, gap: 4 },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  account: { fontSize: 14, fontWeight: '600', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  status: { fontSize: 13, fontWeight: '700' },
});
