import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { LogIn, LogOut, Shield, UserCheck, X } from 'lucide-react-native';
import { Colors, Fonts } from '@/src/constants/theme';
import { firebaseOAuthClientId } from '@/src/lib/firebase';
import { useWorkspace } from './WorkspaceProvider';

WebBrowser.maybeCompleteAuthSession();

export function AuthModal() {
  const {
    user,
    authModalOpen,
    closeAuthModal,
    signInWithGooglePopup,
    signInWithGoogleIdToken,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    error,
    clearError,
  } = useWorkspace();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: firebaseOAuthClientId,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params?.id_token;
      if (idToken) {
        void signInWithGoogleIdToken(idToken);
      }
    }
  }, [response, signInWithGoogleIdToken]);

  const handleGooglePress = async () => {
    clearError();
    if (Platform.OS === 'web') {
      await signInWithGooglePopup();
      return;
    }
    await promptAsync();
  };

  const handleEmailSubmit = async () => {
    if (!email.trim() || !password || submitting) return;
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={authModalOpen}
      transparent
      animationType="fade"
      onRequestClose={closeAuthModal}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Shield size={18} color={Colors.sky} />
              <Text style={styles.title}>Aurelia Account</Text>
            </View>
            <Pressable
              onPress={closeAuthModal}
              accessibilityLabel="Close account modal"
              style={styles.closeBtn}
            >
              <X size={18} color={Colors.textMuted} />
            </Pressable>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {user ? (
            <View style={styles.signedInBox}>
              <View style={styles.accountBadge}>
                <UserCheck size={20} color={Colors.teal} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.accountName} numberOfLines={1}>
                    {user.displayName || 'Personal Account'}
                  </Text>
                  <Text style={styles.accountEmail} numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
              </View>
              <Text style={styles.caption}>
                Synced with Firebase Authentication and your PostgreSQL workspace.
              </Text>
              <Pressable
                onPress={() => {
                  void signOut();
                  closeAuthModal();
                }}
                style={styles.signOutBtn}
              >
                <LogOut size={16} color={Colors.text} />
                <Text style={styles.signOutText}>Sign out</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.form}>
              <Text style={styles.caption}>
                Sign in to sync targets, tasks, and private notes across web and
                mobile.
              </Text>

              <Pressable
                onPress={() => void handleGooglePress()}
                disabled={Platform.OS !== 'web' && !request}
                style={({ pressed }) => [
                  styles.googleBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <LogIn size={16} color={Colors.slate950} />
                <Text style={styles.googleBtnText}>Continue with Google</Text>
              </Pressable>

              <View style={styles.orRow}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>or with email</Text>
                <View style={styles.orLine} />
              </View>

              <View style={styles.modeSwitch}>
                <Pressable
                  onPress={() => setMode('signin')}
                  style={[
                    styles.modeTab,
                    mode === 'signin' && styles.modeTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeTabText,
                      mode === 'signin' && styles.modeTabTextActive,
                    ]}
                  >
                    Sign In
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setMode('signup')}
                  style={[
                    styles.modeTab,
                    mode === 'signup' && styles.modeTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeTabText,
                      mode === 'signup' && styles.modeTabTextActive,
                    ]}
                  >
                    Create Account
                  </Text>
                </Pressable>
              </View>

              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email address"
                placeholderTextColor={Colors.textDim}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={Colors.textDim}
                secureTextEntry
                style={styles.input}
              />

              <Pressable
                onPress={() => void handleEmailSubmit()}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  (pressed || submitting) && { opacity: 0.75 },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={Colors.slate950} />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {mode === 'signin' ? 'Sign In' : 'Create Account'}
                  </Text>
                )}
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.78)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: '#0B1122',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.glassBorderStrong,
    padding: 22,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: 19,
    color: Colors.text,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  caption: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
  },
  errorBox: {
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: '#FFE4E6',
  },
  signedInBox: {
    gap: 14,
  },
  accountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 14,
  },
  accountName: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
    color: Colors.text,
  },
  accountEmail: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.glassBorderStrong,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 12,
  },
  signOutText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.text,
  },
  form: {
    gap: 12,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.sky,
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 4,
  },
  googleBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.slate950,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.divider,
  },
  orText: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.textDim,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.divider,
    padding: 3,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeTabActive: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  modeTabText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
  },
  modeTabTextActive: {
    color: Colors.text,
  },
  input: {
    backgroundColor: Colors.glassInput,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.text,
  },
  primaryBtn: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 2,
  },
  primaryBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.slate950,
  },
});
