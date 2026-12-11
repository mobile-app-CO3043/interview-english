import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthSession, login, register } from './auth';

type Props = {
  onAuthenticated: (session: AuthSession) => Promise<void>;
  onContinueAsGuest: () => void;
};

export default function AuthScreen({ onAuthenticated, onContinueAsGuest }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (submitting) return;
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (password.length < 8) {
      setError('Mật khẩu cần ít nhất 8 ký tự.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const session = await (mode === 'login'
        ? login(normalizedEmail, password)
        : register(normalizedEmail, password));
      await onAuthenticated(session);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể đăng nhập.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={s.brand}>Interview English</Text>
        <Text accessibilityRole="header" style={s.title}>
          {mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
        </Text>
        <Text style={s.description}>
          Đăng nhập để đồng bộ tiến độ luyện tập giữa các thiết bị.
        </Text>
        <View style={s.form}>
          <Text style={s.label}>Email</Text>
          <TextInput
            accessibilityLabel="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="ban@example.com"
            style={s.input}
          />
          <Text style={s.label}>Mật khẩu</Text>
          <TextInput
            accessibilityLabel="Mật khẩu"
            autoCapitalize="none"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="Ít nhất 8 ký tự"
            style={s.input}
          />
          {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: submitting }}
            disabled={submitting}
            onPress={() => void submit()}
            style={[s.primary, submitting && s.disabled]}
          >
            {submitting
              ? <ActivityIndicator color="#FFF" />
              : <Text style={s.primaryText}>
                {mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
              </Text>}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={submitting}
            onPress={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
            style={s.switch}
          >
            <Text style={s.switchText}>
              {mode === 'login' ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
            </Text>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onContinueAsGuest}
          style={s.guest}
        >
          <Text style={s.guestText}>Tiếp tục không cần tài khoản</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  brand: { color: '#4F46E5', fontSize: 24, fontWeight: '800' },
  title: { color: '#1E293B', fontSize: 28, fontWeight: '800', marginTop: 32 },
  description: { color: '#475569', fontSize: 15, lineHeight: 22, marginTop: 8 },
  form: { backgroundColor: '#FFF', borderRadius: 18, gap: 10, marginTop: 24, padding: 20 },
  label: { color: '#334155', fontSize: 14, fontWeight: '700' },
  input: {
    borderColor: '#CBD5E1',
    borderRadius: 12,
    borderWidth: 1,
    color: '#1E293B',
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  primary: {
    alignItems: 'center',
    backgroundColor: '#312E81',
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 52,
  },
  primaryText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  disabled: { opacity: 0.6 },
  switch: { alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  switchText: { color: '#4338CA', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  error: { color: '#B91C1C', fontSize: 14, lineHeight: 20 },
  guest: {
    alignItems: 'center',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 16,
    minHeight: 52,
  },
  guestText: { color: '#334155', fontSize: 15, fontWeight: '700' },
});
