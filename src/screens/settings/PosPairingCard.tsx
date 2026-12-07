import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { authApi } from '@/api/auth.api';
import { extractError } from '@/api/client';
import {
  clearPosCredential,
  defaultPosName,
  getPosCredential,
  isPosHardware,
  savePosCredential,
  type PosCredential,
} from '@/lib/posDevice';
import { formatDateTime } from '@/lib/utils';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';

export function PosPairingCard() {
  const qc = useQueryClient();
  const [isPos, setIsPos] = useState(false);
  const [cred, setCred] = useState<PosCredential | null>(null);

  useEffect(() => {
    isPosHardware().then(setIsPos);
    getPosCredential().then(setCred);
  }, []);

  const devicesQuery = useQuery({ queryKey: ['pos-devices'], queryFn: authApi.posDevices });

  const pair = useMutation({
    mutationFn: async () => {
      const next = await authApi.pairPosDevice(await defaultPosName());
      await savePosCredential(next);
      return next;
    },
    onSuccess: (next) => {
      setCred(next);
      qc.invalidateQueries({ queryKey: ['pos-devices'] });
      Toast.show({ type: 'success', text1: 'Đã ghép máy POS', text2: 'Lần sau đăng nhập chỉ cần chọn cửa hàng' });
    },
    onError: (err) => Toast.show({ type: 'error', text1: extractError(err).message }),
  });

  const revoke = useMutation({
    mutationFn: async (id: string) => {
      await authApi.revokePosDevice(id);
      if (cred?.deviceId === id) await clearPosCredential();
      return id;
    },
    onSuccess: (id) => {
      if (cred?.deviceId === id) setCred(null);
      qc.invalidateQueries({ queryKey: ['pos-devices'] });
      Toast.show({ type: 'success', text1: 'Đã gỡ máy POS' });
    },
    onError: (err) => Toast.show({ type: 'error', text1: extractError(err).message }),
  });

  const confirmRevoke = (id: string, name: string) =>
    Alert.alert('Gỡ máy POS?', `${name} sẽ phải đăng nhập lại bằng email.`, [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Gỡ', style: 'destructive', onPress: () => revoke.mutate(id) },
    ]);

  const devices = devicesQuery.data ?? [];

  return (
    <Card>
      <CardHeader><CardTitle>Máy POS đăng nhập nhanh</CardTitle></CardHeader>
      <CardContent style={{ gap: spacing.md }}>
        <Text style={styles.hint}>
          Máy POS đã ghép sẽ đăng nhập bằng cách chọn cửa hàng, vào bằng tài khoản nhân viên của tiệm đó.
          Danh sách cửa hàng gồm tiệm này và các tiệm đã liên kết.
        </Text>
        {isPos ? (
          cred ? (
            <View style={styles.status}>
              <Icon name="check-circle" size={20} color={colors.success} />
              <Text style={styles.statusText}>Máy này đã được ghép</Text>
            </View>
          ) : (
            <Button
              onPress={() => pair.mutate()}
              loading={pair.isPending}
              leftIcon={<Icon name="link-variant" size={18} color="#fff" />}
            >
              Ghép máy này
            </Button>
          )
        ) : (
          <Text style={styles.hint}>Chỉ ghép được khi mở Cài đặt trên máy POS Sunmi.</Text>
        )}

        {devices.length > 0 && (
          <View style={{ gap: spacing.sm }}>
            <Text style={styles.label}>Máy đã ghép</Text>
            {devices.map((d) => (
              <View key={d.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {d.name}
                    {cred?.deviceId === d.id ? ' (máy này)' : ''}
                  </Text>
                  <Text style={styles.hint}>
                    {d.lastUsedAt ? `Đăng nhập gần nhất ${formatDateTime(d.lastUsedAt)}` : `Ghép lúc ${formatDateTime(d.createdAt)}`}
                  </Text>
                </View>
                <Pressable hitSlop={8} disabled={revoke.isPending} onPress={() => confirmRevoke(d.id, d.name)}>
                  <Text style={styles.revoke}>Gỡ</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </CardContent>
    </Card>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: 13, color: colors.textMuted },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusText: { fontSize: 15, fontWeight: '700', color: colors.success },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
  },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  revoke: { color: colors.danger, fontWeight: '700', fontSize: 15 },
});
