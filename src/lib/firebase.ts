import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  GoogleAuthProvider,
  type Auth,
} from 'firebase/auth';
import * as FirebaseAuthModule from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app: FirebaseApp = getApps().length
  ? getApps()[0]
  : initializeApp(firebaseConfig);

function createFirebaseAuth(firebaseApp: FirebaseApp): Auth {
  if (Platform.OS === 'web') {
    return getAuth(firebaseApp);
  }

  try {
    const maybeGetReactNativePersistence = (
      FirebaseAuthModule as unknown as {
        getReactNativePersistence?: (storage: typeof AsyncStorage) => unknown;
      }
    ).getReactNativePersistence;

    if (maybeGetReactNativePersistence) {
      return initializeAuth(firebaseApp, {
        // @ts-expect-error firebase/auth react-native persistence typing
        persistence: maybeGetReactNativePersistence(AsyncStorage),
      });
    }
  } catch {
    // Already initialized (e.g. Fast Refresh)
  }

  return getAuth(firebaseApp);
}

export const auth = createFirebaseAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
export const firebaseOAuthClientId = firebaseConfig.oAuthClientId;
