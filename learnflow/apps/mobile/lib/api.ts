import { Platform } from 'react-native';
import { LearnFlowClient } from '@learnflow/api-client';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const LOCALHOST = Platform.select({
    android: '10.0.2.2',
    ios: 'localhost',
    default: 'localhost',
});

// Tunnel URL for physical device testing (localtunnel)
// const API_URL = `https://proud-waves-enjoy.loca.lt`;
const API_URL = `http://${LOCALHOST}:8000`;

export const BASE_URL = API_URL;
export const apiClient = new LearnFlowClient(API_URL);

const DEVICE_ID_KEY = 'learnflow_device_id';

export async function getDeviceId(): Promise<string> {
    let deviceId = await SecureStore.getItemAsync(DEVICE_ID_KEY);
    if (!deviceId) {
        deviceId = Crypto.randomUUID();
        await SecureStore.setItemAsync(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
}
