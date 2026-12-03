import {useState} from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { checkEmail } from '@/lib/validate';
import { login } from '@/lib/auth-api';
import { useAuth } from '@/lib/auth';
import { router } from 'expo-router';

export default function LoginScreen(){
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const {signIn } = useAuth();
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    return (
        <ThemedView style={styles.container}>
            <ThemedText type = "title">Workout Tracker</ThemedText>

            <ThemedTextInput
                value = {email}
                onChangeText={setEmail}
                placeholder="Email"
                autoCapitalize="none"
                keyboardType="email-address"
            />

            <ThemedTextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry
                autoCapitalize="none"
            />

            <Pressable
                style={[styles.button, busy && styles.busy]}
                disabled={busy}
                onPress={async () => {
                    const problem = checkEmail(email) || (password === '' ? 'Enter your password.' : '');
                    if (problem) {
                        setError(problem);
                        return;
                    }
                    try {
                        setBusy(true);
                        setError('');
                        const response = await login(email.trim().toLowerCase(), password);
                        signIn(response.accessToken);
                    } catch (e) {
                        setError(errorMessage(e, 'Login failed'));
                    } finally {
                        setBusy(false);
                    }
                }}>
                <ThemedText>{busy ? 'Logging in…' : 'Log In'}</ThemedText>
            </Pressable>

            {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

            <Pressable onPress={() => router.push('/signup')}>
                <ThemedText style={styles.link}>New here? Sign up</ThemedText>
            </Pressable>

        </ThemedView>
    );

}

const styles = StyleSheet.create({
    container: {
        flex: 1,                  // fill the whole screen
        padding: 24,
        gap: 12,                  // space between each item
        justifyContent: 'center',
    },
    busy: {
        opacity: 0.6,
    },
    error: {
        color: '#ef4444',
    },
    button: {
        backgroundColor: '#3b82f6', // a medium blue, close to the Expo icon's blue
        padding: 14,
        borderRadius: 8,
        alignItems: 'center',     // centers the text inside the button
    },
    link: {
        color: '#60a5fa',
        textAlign: 'center',
        marginTop: 8,
    },
});
