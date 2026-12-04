import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { checkEmail, checkInviteCode, checkText } from '@/lib/validate';
import { login, registerAthlete, registerCoach } from '@/lib/auth-api';
import { useAuth } from '@/lib/auth';
import { FormTop } from '@/constants/theme';

type AccountType = 'COACH' | 'ATHLETE';

// Sign up as a coach, or as an athlete with the invite code from a coach.
// After the account is made we log in right away, and the app shows the right tabs.
export default function SignUpScreen() {
    const { signIn } = useAuth();
    const [accountType, setAccountType] = useState<AccountType>('ATHLETE');
    const [displayName, setDisplayName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [inviteCode, setInviteCode] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    async function signUp() {
        const problem =
            (accountType === 'ATHLETE' ? checkInviteCode(inviteCode) : '') ||
            checkText(displayName, 'Your name', 100) ||
            checkEmail(email) ||
            (password.length < 8 || password.length > 128 ? 'Password must be 8 to 128 characters.' : '');
        if (problem) {
            setError(problem);
            return;
        }
        try {
            setSaving(true);
            setError('');
            const cleanEmail = email.trim().toLowerCase();
            const details = { email: cleanEmail, displayName: displayName.trim(), password };
            if (accountType === 'COACH') {
                await registerCoach(details);
            } else {
                await registerAthlete({ ...details, inviteCode: inviteCode.trim() });
            }
            const response = await login(cleanEmail, password);
            signIn(response.accessToken);
        } catch (e) {
            setError(errorMessage(e, 'Sign up failed'));
        } finally {
            setSaving(false);
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                <ThemedText>I am a...</ThemedText>
                <ThemedView style={styles.row}>
                    {(['ATHLETE', 'COACH'] as AccountType[]).map((type) => (
                        <Pressable
                            key={type}
                            style={[styles.chip, accountType === type && styles.chipSelected]}
                            onPress={() => setAccountType(type)}>
                            <ThemedText>{type === 'COACH' ? 'Coach' : 'Athlete'}</ThemedText>
                        </Pressable>
                    ))}
                </ThemedView>

                {accountType === 'ATHLETE' ? (
                    <ThemedTextInput
                        value={inviteCode}
                        onChangeText={setInviteCode}
                        placeholder="Invite code from your coach"
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                ) : null}

                <ThemedTextInput
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="Your name"
                />
                <ThemedTextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Email"
                    autoCapitalize="none"
                    keyboardType="email-address"
                />
                <ThemedTextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Password (8+ characters)"
                    secureTextEntry
                    autoCapitalize="none"
                />

                <Pressable style={styles.button} onPress={signUp} disabled={saving}>
                    <ThemedText>{saving ? 'Creating account…' : 'Sign up'}</ThemedText>
                </Pressable>

                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    container: {
        flexGrow: 1,
        padding: 24,
        paddingTop: FormTop,
        gap: 12,
    },
    row: {
        flexDirection: 'row',
        gap: 8,
    },
    chip: {
        borderWidth: 1,
        borderColor: 'gray',
        borderRadius: 8,
        paddingVertical: 10,
        paddingHorizontal: 18,
    },
    chipSelected: {
        backgroundColor: '#3b82f6',
    },
    error: {
        color: '#ef4444',
    },
    button: {
        backgroundColor: '#3b82f6',
        padding: 14,
        borderRadius: 8,
        alignItems: 'center',
    },
});
