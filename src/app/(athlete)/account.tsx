import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { ScreenTop } from '@/constants/theme';
import { errorMessage } from '@/lib/api';
import { getMySchedule, joinGroup } from '@/lib/athlete-api';
import { useAuth } from '@/lib/auth';
import { getMe } from '@/lib/auth-api';
import { User } from '@/lib/types';
import { checkInviteCode } from '@/lib/validate';

// The athlete's account: who they're logged in as, their schedule, joining a group
// with an invite code, changing their password, and Log out.
export default function AccountScreen() {
    const { signOut } = useAuth();
    const [me, setMe] = useState<User | null>(null);
    const [scheduleName, setScheduleName] = useState<string | null>(null);
    const [code, setCode] = useState('');
    const [joinMessage, setJoinMessage] = useState('');
    const [joining, setJoining] = useState(false);
    const [error, setError] = useState('');

    const loadSchedule = useCallback(() => {
        // No schedule is normal (new or removed from a group), so a failure here just shows "none yet".
        getMySchedule()
            .then((schedule) => setScheduleName(schedule.name))
            .catch(() => setScheduleName(null));
    }, []);

    useFocusEffect(
        useCallback(() => {
            getMe()
                .then((user) => {
                    setError('');
                    setMe(user);
                })
                .catch((e) => setError(errorMessage(e, 'Could not load your account')));
            loadSchedule();
        }, [loadSchedule])
    );

    async function join() {
        const problem = checkInviteCode(code);
        if (problem) {
            setJoinMessage(problem);
            return;
        }
        try {
            setJoining(true);
            setJoinMessage('');
            const group = await joinGroup(code.trim());
            setCode('');
            setJoinMessage(`✓ You're now in "${group.name}".`);
            loadSchedule();
        } catch (e) {
            setJoinMessage(errorMessage(e, 'Could not join'));
        } finally {
            setJoining(false);
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                <ThemedText type="title">Account</ThemedText>
                {me ? (
                    <ThemedView style={styles.card}>
                        <ThemedText type="subtitle">{me.displayName}</ThemedText>
                        <ThemedText style={styles.dim}>{me.email}</ThemedText>
                        <ThemedText style={styles.dim}>Athlete · Schedule: {scheduleName ?? 'none yet'}</ThemedText>
                    </ThemedView>
                ) : null}
                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

                <ThemedText type="subtitle">Join a group</ThemedText>
                <ThemedText style={styles.dim}>
                    Removed from your group, or switching groups? Paste the invite code from your coach.
                </ThemedText>
                <ThemedTextInput
                    value={code}
                    onChangeText={setCode}
                    placeholder="Invite code"
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                <Pressable style={[styles.button, joining && styles.busy]} onPress={join} disabled={joining}>
                    <ThemedText>{joining ? 'Joining…' : 'Join group'}</ThemedText>
                </Pressable>
                {joinMessage ? (
                    <ThemedText style={joinMessage.startsWith('✓') ? styles.ok : styles.error}>{joinMessage}</ThemedText>
                ) : null}

                <Pressable style={styles.outlineButton} onPress={() => router.push('/change-password')}>
                    <ThemedText>Change password</ThemedText>
                </Pressable>
                <Pressable style={styles.logout} onPress={() => signOut()}>
                    <ThemedText>Log out</ThemedText>
                </Pressable>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    container: { padding: 24, paddingTop: ScreenTop, paddingBottom: 140, gap: 12 },
    card: { padding: 12, borderWidth: 1, borderColor: 'gray', borderRadius: 8, gap: 4 },
    dim: { opacity: 0.7 },
    error: { color: '#ef4444' },
    ok: { color: '#22c55e' },
    button: { backgroundColor: '#3b82f6', padding: 14, borderRadius: 8, alignItems: 'center' },
    busy: { opacity: 0.6 },
    outlineButton: { padding: 14, borderWidth: 1, borderColor: 'gray', borderRadius: 8, alignItems: 'center', marginTop: 24 },
    logout: { backgroundColor: '#ef4444', padding: 14, borderRadius: 8, alignItems: 'center' },
});
