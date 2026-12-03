import { useCallback, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { getMySchedule } from '@/lib/athlete-api';
import { useAuth } from '@/lib/auth';
import { getMe } from '@/lib/auth-api';
import { User } from '@/lib/types';

// The athlete's account: who they're logged in as, their schedule, and Log out.
export default function AccountScreen() {
    const { signOut } = useAuth();
    const [me, setMe] = useState<User | null>(null);
    const [scheduleName, setScheduleName] = useState<string | null>(null);
    const [error, setError] = useState('');

    useFocusEffect(
        useCallback(() => {
            getMe()
                .then((user) => {
                    setError('');
                    setMe(user);
                })
                .catch((e) => setError(errorMessage(e, 'Could not load your account')));
            // No schedule is normal (new group), so a failure here just shows "none yet".
            getMySchedule()
                .then((schedule) => setScheduleName(schedule.name))
                .catch(() => setScheduleName(null));
        }, [])
    );

    return (
        <ThemedView style={styles.container}>
            <ThemedText type="title">Account</ThemedText>
            {me ? (
                <ThemedView style={styles.card}>
                    <ThemedText type="subtitle">{me.displayName}</ThemedText>
                    <ThemedText style={styles.dim}>{me.email}</ThemedText>
                    <ThemedText style={styles.dim}>Athlete · Schedule: {scheduleName ?? 'none yet'}</ThemedText>
                </ThemedView>
            ) : null}
            {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
            <Pressable style={styles.button} onPress={() => signOut()}>
                <ThemedText>Log out</ThemedText>
            </Pressable>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 24, gap: 12, justifyContent: 'center' },
    card: { padding: 12, borderWidth: 1, borderColor: 'gray', borderRadius: 8, gap: 4 },
    dim: { opacity: 0.7 },
    error: { color: '#ef4444' },
    button: { backgroundColor: '#ef4444', padding: 14, borderRadius: 8, alignItems: 'center' },
});
