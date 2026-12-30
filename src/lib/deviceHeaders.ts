import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';
import { defaultPosName } from '@/lib/posDevice';

// Giữ lại khi đăng xuất để đăng nhập lại không bị tính là máy mới.
const KEY = 'device_id_v1';

let cached: Promise<Record<string, string>> | null = null;

async function build(): Promise<Record<string, string>> {
  let id = await AsyncStorage.getItem(KEY);
  if (!id) {
    id = `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    await AsyncStorage.setItem(KEY, id);
  }
  return {
    'X-Device-Id': id,
    'X-Device-Name': encodeURIComponent(await defaultPosName()),
    'X-App-Version': DeviceInfo.getVersion(),
  };
}

/** Header cho server biết máy nào đang gọi. Lỗi thì trả rỗng, không chặn request. */
export function deviceHeaders(): Promise<Record<string, string>> {
  cached ??= build().catch(() => {
    cached = null;
    return {};
  });
  return cached;
}
