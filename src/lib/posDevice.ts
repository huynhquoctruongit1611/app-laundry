import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';

export interface PosCredential {
  deviceId: string;
  secret: string;
}

// Giữ lại khi đăng xuất: đây là khoá của máy, không phải của tài khoản.
const KEY = 'pos_device_v1';

export async function getPosCredential(): Promise<PosCredential | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PosCredential) : null;
  } catch {
    return null;
  }
}

export const savePosCredential = (c: PosCredential) => AsyncStorage.setItem(KEY, JSON.stringify(c));
export const clearPosCredential = () => AsyncStorage.removeItem(KEY);

export async function isPosHardware(): Promise<boolean> {
  try {
    return (await DeviceInfo.getManufacturer()).toLowerCase().includes('sunmi');
  } catch {
    return false;
  }
}

export async function defaultPosName(): Promise<string> {
  try {
    return `${await DeviceInfo.getManufacturer()} ${await DeviceInfo.getModel()}`.trim();
  } catch {
    return 'Máy POS';
  }
}
