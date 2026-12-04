import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Linking,
  ScrollView,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius } from '@/constants/Theme';
import { Post } from '@/features/posts/PostManager';
import { getApiBase } from '@/utils/apiBase';
import { formatPrice } from '@/utils/posts';
import { PAYPAL_ME_HANDLE, buildPayPalMeUrl } from '@/services/paypal';

interface PayPalCheckoutModalProps {
  visible: boolean;
  post: Post;
  user: { id: string; fullName?: string; email?: string };
  onClose: () => void;
  onSuccess: () => void;
}

type CheckoutStep = 'form' | 'awaiting_paypal' | 'success';

export default function PayPalCheckoutModal({
  visible,
  post,
  user,
  onClose,
  onSuccess,
}: PayPalCheckoutModalProps) {
  const { colors } = useTheme();
  const [payerName, setPayerName] = useState((user.fullName || '').trim());
  const [payerEmail, setPayerEmail] = useState((user.email || '').trim());
  const [receiptRef, setReceiptRef] = useState('');
  const [step, setStep] = useState<CheckoutStep>('form');
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [payUrl, setPayUrl] = useState<string>(buildPayPalMeUrl(post.price || 0));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setPayerName((user.fullName || '').trim());
      setPayerEmail((user.email || '').trim());
      setReceiptRef('');
      setStep('form');
      setPendingOrderId(null);
      setPayUrl(buildPayPalMeUrl(post.price || 0));
      setError('');
      setLoading(false);
    }
  }, [visible, user.email, user.fullName, post.price]);

  const validateEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleOpenPayPal = async () => {
    if (!payerName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!validateEmail(payerEmail)) {
      setError('Please enter a valid PayPal email address.');
      return;
    }

    setError('');
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const res = await fetch(`${getApiBase()}/api/payments/paypal/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: post.id,
          userId: user.id,
          payerEmail: payerEmail.trim(),
          payerName: payerName.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Unable to start PayPal checkout.');
      }

      const targetUrl = data.approvalUrl;
      if (!targetUrl) {
        throw new Error('PayPal did not return a checkout approval link.');
      }
      setPendingOrderId(data.orderId);
      setPayUrl(targetUrl);
      setStep('awaiting_paypal');

      await Linking.openURL(targetUrl);
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err.message || 'Could not open PayPal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!pendingOrderId) return;
    setError('');
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const captureRes = await fetch(`${getApiBase()}/api/payments/paypal/capture-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: pendingOrderId,
          postId: post.id,
          userId: user.id,
          payerEmail: payerEmail.trim(),
          payerName: payerName.trim(),
          note: receiptRef.trim() || `Paid via paypal.me/${PAYPAL_ME_HANDLE}`,
        }),
      });

      const captureData = await captureRes.json();
      if (!captureRes.ok || !captureData.success) {
        throw new Error(captureData.error || 'Could not confirm PayPal payment.');
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStep('success');
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1000);
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err.message || 'Payment verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={loading ? undefined : onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
          style={styles.keyboardWrap}
          pointerEvents="box-none"
        >
          <View
            style={[
              styles.sheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.header}>
              <View style={styles.paypalBadgeRow}>
                <View style={styles.paypalBadge}>
                  <Text style={styles.paypalBadgeText}>PayPal</Text>
                </View>
                <Text style={[styles.handleText, { color: colors.textSecondary }]}>
                  paypal.me/{PAYPAL_ME_HANDLE}
                </Text>
              </View>
              <Pressable
                onPress={onClose}
                disabled={loading}
                hitSlop={10}
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <Feather name="x" size={18} color={colors.text} />
              </Pressable>
            </View>

            {step === 'success' ? (
              <View style={styles.centerState}>
                <View style={styles.successCircle}>
                  <Feather name="check" size={28} color="#059669" />
                </View>
                <Text style={[styles.stateTitle, { color: colors.text }]}>Payment Confirmed</Text>
                <Text style={[styles.stateSub, { color: colors.textSecondary }]}>
                  Unlocking "{post.title}" for your account...
                </Text>
              </View>
            ) : step === 'awaiting_paypal' ? (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.centerStateCompact}>
                  <View style={styles.pendingCircle}>
                    <Feather name="external-link" size={24} color="#003087" />
                  </View>
                  <Text style={[styles.stateTitle, { color: colors.text }]}>
                    Approve Payment on PayPal
                  </Text>
                  <Text style={[styles.stateSub, { color: colors.textSecondary }]}>
                    Complete your {formatPrice(post.price)} USD PayPal checkout in the browser, then tap below to verify with PayPal and unlock this post.
                  </Text>
                </View>

                {error ? <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text> : null}

                <Pressable
                  onPress={handleConfirmPayment}
                  disabled={loading}
                  style={[styles.primaryBtn, { marginTop: 18 }]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Feather name="shield" size={16} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>Verify PayPal Payment & Unlock</Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => Linking.openURL(payUrl)}
                  style={{ marginTop: 14, alignItems: 'center', padding: 6 }}
                >
                  <Text style={[styles.reopenLink, { color: colors.accent }]}>
                    Re-open PayPal Checkout
                  </Text>
                </Pressable>
              </ScrollView>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {/* Order Summary Card */}
                <View
                  style={[
                    styles.summaryCard,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                      UNLOCK FULL POST
                    </Text>
                    <Text style={[styles.summaryTitle, { color: colors.text }]} numberOfLines={2}>
                      {post.title}
                    </Text>
                    <Text style={[styles.summaryAuthor, { color: colors.textSecondary }]}>
                      By {post.author}
                    </Text>
                  </View>
                  <View style={styles.priceBox}>
                    <Text style={[styles.priceAmount, { color: colors.text }]}>
                      {formatPrice(post.price)}
                    </Text>
                    <Text style={[styles.priceCurrency, { color: colors.textSecondary }]}>USD</Text>
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Full Name *</Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="Your full name"
                  placeholderTextColor={colors.textSecondary}
                  value={payerName}
                  onChangeText={(t) => {
                    setPayerName(t);
                    if (error) setError('');
                  }}
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  Your PayPal Email *
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="you@example.com"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={payerEmail}
                  onChangeText={(t) => {
                    setPayerEmail(t);
                    if (error) setError('');
                  }}
                />

                {error ? <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text> : null}

                <View style={styles.securityNote}>
                  <Feather name="shield" size={14} color={colors.textSecondary} />
                  <Text style={[styles.securityText, { color: colors.textSecondary }]}>
                    Opens PayPal (paypal.me/{PAYPAL_ME_HANDLE}) for a one-time {formatPrice(post.price)} USD payment. Global & Indonesia supported.
                  </Text>
                </View>

                <Pressable
                  onPress={handleOpenPayPal}
                  disabled={loading}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    pressed && { opacity: 0.92 },
                    loading && { opacity: 0.7 },
                  ]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <Feather name="external-link" size={15} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>
                        Pay {formatPrice(post.price)} on PayPal
                      </Text>
                    </>
                  )}
                </Pressable>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  keyboardWrap: {
    justifyContent: 'flex-end',
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: 34,
    maxHeight: '88%',
    borderTopWidth: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  paypalBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paypalBadge: {
    backgroundColor: '#003087',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.card,
  },
  paypalBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.3,
  },
  handleText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: borderRadius.card,
    padding: 14,
    marginBottom: 14,
    gap: 12,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginBottom: 3,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  summaryAuthor: {
    fontSize: 12,
    marginTop: 2,
  },
  priceBox: {
    alignItems: 'flex-end',
  },
  priceAmount: {
    fontSize: 20,
    fontWeight: '800',
  },
  priceCurrency: {
    fontSize: 11,
    fontWeight: '700',
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  input: {
    borderWidth: 1,
    borderRadius: borderRadius.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    marginBottom: 16,
  },
  securityText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#003087',
    paddingVertical: 15,
    borderRadius: borderRadius.card,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  centerState: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  centerStateCompact: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  successCircle: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.card,
    backgroundColor: 'rgba(16,185,129,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  pendingCircle: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.card,
    backgroundColor: 'rgba(59,130,246,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(59,130,246,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  stateTitle: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 6,
  },
  stateSub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  reopenLink: {
    color: '#003087',
    fontSize: 14,
    fontWeight: '700',
  },
});
