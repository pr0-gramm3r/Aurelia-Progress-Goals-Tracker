import React, { useState } from 'react';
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
import { KeyRound, LogOut, Shield, UserCheck, X } from 'lucide-react-native';
import { Colors, Fonts } from '@/src/constants/theme';
import { useWorkspace } from './WorkspaceProvider';

export function AuthModal() {
  const {
    user,
    authModalOpen,
    closeAuthModal,
    signInWithName,
    changePassword,
    signOut,
    error,
    clearError,
  } = useWorkspace();

  // Sign-in state
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Change password state
  const [showChangePw, setShowChangePw] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwFeedback, setPwFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);
  const [changingPw, setChangingPw] = useState(false);

  const handleLoginSubmit = async () => {
    if (!name.trim() || !password || submitting) return;
    clearError();
    setSubmitting(true);
    try {
      const ok = await signInWithName(name, password);
      if (ok) {
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async () => {
    if (changingPw) return;
    setPwFeedback(null);

    if (!currentPassword || !newPassword) {
      setPwFeedback({
        type: 'error',
        text: 'Please fill in your current and new password.',
      });
      return;
    }
    if (newPassword.length < 4) {
      setPwFeedback({
        type: 'error',
        text: 'New password must be at least 4 characters.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwFeedback({
        type: 'error',
        text: 'New passwords do not match.',
      });
      return;
    }

    setChangingPw(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      if (!res.ok) {
        setPwFeedback({
          type: 'error',
          text: res.error || 'Could not update password.',
        });
      } else {
        setPwFeedback({
          type: 'success',
          text: 'Password updated successfully.',
        });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } finally {
      setChangingPw(false);
    }
  };

  const handleClose = () => {
    setPwFeedback(null);
    setShowChangePw(false);
    clearError();
    closeAuthModal();
  };

  return (
    <Modal
      visible={authModalOpen}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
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
              onPress={handleClose}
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
                    {user.displayName || user.uid}
                  </Text>
                  <Text style={styles.accountEmail} numberOfLines={1}>
                    Account ID: @{user.uid}
                  </Text>
                </View>
              </View>

              <Text style={styles.caption}>
                All targets, tasks, and private notes are saved to @{user.uid}
                &apos;s PostgreSQL workspace.
              </Text>

              {!showChangePw ? (
                <Pressable
                  onPress={() => {
                    setPwFeedback(null);
                    setShowChangePw(true);
                  }}
                  style={styles.secondaryActionBtn}
                >
                  <KeyRound size={15} color={Colors.sky} />
                  <Text style={styles.secondaryActionText}>
                    Change Password
                  </Text>
                </Pressable>
              ) : (
                <View style={styles.changePwBox}>
                  <View style={styles.changePwHeader}>
                    <Text style={styles.changePwTitle}>Change Password</Text>
                    <Pressable
                      onPress={() => {
                        setShowChangePw(false);
                        setPwFeedback(null);
                      }}
                    >
                      <Text style={styles.cancelLink}>Cancel</Text>
                    </Pressable>
                  </View>

                  {pwFeedback ? (
                    <View
                      style={
                        pwFeedback.type === 'error'
                          ? styles.errorBox
                          : styles.successBox
                      }
                    >
                      <Text
                        style={
                          pwFeedback.type === 'error'
                            ? styles.errorText
                            : styles.successText
                        }
                      >
                        {pwFeedback.text}
                      </Text>
                    </View>
                  ) : null}

                  <TextInput
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    placeholder="Current password"
                    placeholderTextColor={Colors.textDim}
                    secureTextEntry
                    style={styles.input}
                  />
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="New password"
                    placeholderTextColor={Colors.textDim}
                    secureTextEntry
                    style={styles.input}
                  />
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm new password"
                    placeholderTextColor={Colors.textDim}
                    secureTextEntry
                    style={styles.input}
                  />

                  <Pressable
                    onPress={() => void handleChangePassword()}
                    disabled={changingPw}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      (pressed || changingPw) && { opacity: 0.75 },
                    ]}
                  >
                    {changingPw ? (
                      <ActivityIndicator size="small" color={Colors.slate950} />
                    ) : (
                      <Text style={styles.primaryBtnText}>Update Password</Text>
                    )}
                  </Pressable>
                </View>
              )}

              <Pressable
                onPress={() => {
                  void signOut();
                  handleClose();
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
                Sign in with your personal account name and password.
              </Text>

              <View style={styles.quickPickRow}>
                {(['ayush', 'divyanshu'] as const).map((acct) => {
                  const active = name.trim().toLowerCase() === acct;
                  return (
                    <Pressable
                      key={acct}
                      onPress={() => {
                        clearError();
                        setName(acct);
                      }}
                      style={[
                        styles.quickPickChip,
                        active && styles.quickPickChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.quickPickText,
                          active && styles.quickPickTextActive,
                        ]}
                      >
                        {acct.charAt(0).toUpperCase() + acct.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Name (ayush or divyanshu)"
                placeholderTextColor={Colors.textDim}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={Colors.textDim}
                secureTextEntry
                onSubmitEditing={() => void handleLoginSubmit()}
                style={styles.input}
              />

              <Pressable
                onPress={() => void handleLoginSubmit()}
                disabled={submitting || !name.trim() || !password}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  (!name.trim() || !password || submitting) && {
                    opacity: 0.6,
                  },
                  pressed && { opacity: 0.85 },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={Colors.slate950} />
                ) : (
                  <Text style={styles.primaryBtnText}>Sign In</Text>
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
    marginBottom: 8,
  },
  errorText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: '#FFE4E6',
  },
  successBox: {
    backgroundColor: 'rgba(20, 184, 166, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.35)',
    borderRadius: 12,
    padding: 12,
  },
  successText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: '#CCFBF1',
  },
  signedInBox: {
    gap: 12,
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
    fontFamily: Fonts.mono,
    fontSize: 12,
    color: Colors.teal,
    marginTop: 2,
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.30)',
    backgroundColor: 'rgba(56, 189, 248, 0.10)',
    paddingVertical: 11,
  },
  secondaryActionText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.sky,
  },
  changePwBox: {
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 14,
  },
  changePwHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changePwTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
    color: Colors.text,
  },
  cancelLink: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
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
  quickPickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickPickChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  quickPickChipActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
    borderColor: Colors.sky,
  },
  quickPickText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.textMuted,
  },
  quickPickTextActive: {
    color: '#FFFFFF',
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
    backgroundColor: Colors.sky,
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
