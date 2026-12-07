import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { authApi } from '@/api/auth.api';
import { extractError } from '@/api/client';
import { useAuth } from '@/hooks/useAuth';
import { clearPosCredential, type PosCredential } from '@/lib/posDevice';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';

interface Props {
  cred: PosCredential;
  onUseEmail: () => void;
  onUnpaired: (message: string) => void;
}

export function PosShopPicker({ cred, onUseEmail, onUnpaired }: Props) {
  const { loginPos } = useAuth();
  const [pendingShopId, setPendingShopId] = useState<string | null>(null);
  const shopsQuery = useQuery({
    queryKey: ['pos', 'shops', cred.deviceId],
    queryFn: async () => {
      try {
        return await authApi.posShops(cred);
      } catch (err) {
        const e = extractError(err);
        if (e.status === 401) {
          await clearPosCredential();
          onUnpaired(e.message);
        }
        throw err;
      }
    },
    retry: (count, err) => extractError(err).status !== 401 && count < 2,
  });

  async function pick(shopId: string) {
    setPendingShopId(shopId);
    try {
      await loginPos(cred, shopId);
      Toast.show({ type: 'success', text1: 'Đăng nhập thành công' });
    } catch (err) {
      Toast.show({ type: 'error', text1: extractError(err).message });
    } finally {
      setPendingShopId(null);
    }
  }

  return (
    <View style={{ gap: spacing.md }}>
      <Text style={styles.title}>Chọn cửa hàng</Text>
      {shopsQuery.isLoading ? (
        <ActivityIndicator color={colors.primary} />
      ) : shopsQuery.isError ? (
        <View style={{ gap: spacing.sm, alignItems: 'center' }}>
          <Text style={styles.error}>{extractError(shopsQuery.error).message}</Text>
          <Pressable onPress={() => shopsQuery.refetch()} hitSlop={8}>
            <Text style={styles.link}>Thử lại</Text>
          </Pressable>
        </View>
      ) : (
        shopsQuery.data?.map((s) => (
          <Pressable
            key={s.shopId}
            style={({ pressed }) => [styles.shopBtn, pressed && { opacity: 0.85 }]}
            disabled={!!pendingShopId}
            onPress={() => pick(s.shopId)}
          >
            <Icon name="storefront" size={28} color="#fff" />
            <Text style={styles.shopName} numberOfLines={1}>{s.shopName}</Text>
            {pendingShopId === s.shopId ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Icon name="chevron-right" size={26} color="#fff" />
            )}
          </Pressable>
        ))
      )}
      <Pressable onPress={onUseEmail} hitSlop={8} style={{ alignSelf: 'center', marginTop: spacing.sm }}>
        <Text style={styles.link}>Đăng nhập bằng email</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' },
  error: { color: colors.danger, fontSize: 14, textAlign: 'center' },
  link: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  shopBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    minHeight: 72, paddingHorizontal: spacing.lg,
    backgroundColor: colors.primary, borderRadius: radius.lg,
  },
  shopName: { flex: 1, fontSize: 20, fontWeight: '800', color: '#fff' },
});
