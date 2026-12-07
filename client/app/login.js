import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { colors, STORE_NAME } from '../src/theme';
import { useAuth } from '../src/context/AuthContext';
import { Button, Card, Input, Loading } from '../src/components/ui';
import BrandMark from '../src/components/BrandMark';
import { Text } from '../src/components/Typography';

export default function LoginScreen() {
  const { user, ready, login } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!ready) return <Loading />;
  if (user) return <Redirect href="/" />;

  const submit = async () => {
    const e = {};
    if (!username.trim()) e.username = 'Nama pengguna harus diisi.';
    if (!password) e.password = 'Kata sandi harus diisi.';
    setErrors(e);
    setError('');
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      await login(username, password);
      router.replace('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: 420 }}>
          <View style={{ alignItems: 'center', marginBottom: 20 }}>
            <BrandMark size={64} />
            <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 12 }}>{STORE_NAME}</Text>
            <Text style={{ color: colors.muted }}>Kasir dan pengelolaan stok</Text>
          </View>

          <Card style={{ padding: 20 }}>
            <Input label="Nama pengguna" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} error={errors.username} />
            <Input label="Kata sandi" value={password} onChangeText={setPassword} secureTextEntry error={errors.password} onSubmitEditing={submit} />
            {error ? <Text style={{ color: colors.danger, marginBottom: 12, fontWeight: '600' }}>{error}</Text> : null}
            <Button title="Masuk" onPress={submit} loading={loading} />
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
