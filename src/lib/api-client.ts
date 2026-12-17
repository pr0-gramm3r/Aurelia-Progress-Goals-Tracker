import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Resolves the base URL for Expo Router API routes (`/api/*`).
 * - Web uses same-origin relative URLs.
 * - Native uses `EXPO_PUBLIC_API_URL` (required for standalone/preview APKs),
 *   or derives the local Expo dev server host from `Constants.expoConfig.hostUri`.
 */
export function getApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const configuredBase = process.env.EXPO_PUBLIC_API_URL?.trim();

  if (configuredBase) {
    return `${configuredBase.replace(/\/+$/, '')}${normalizedPath}`;
  }

  if (Platform.OS === 'web') {
    return normalizedPath;
  }

  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const cleanHost = hostUri.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    return `http://${cleanHost}${normalizedPath}`;
  }

  throw new Error(
    'Backend API URL is not configured. Set EXPO_PUBLIC_API_URL to your HTTPS server URL in eas.json and rebuild the APK.'
  );
}
