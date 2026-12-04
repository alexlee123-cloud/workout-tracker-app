import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { getAthletes } from '@/lib/athletes-api';
import { useAuth } from '@/lib/auth';
import { getMe } from '@/lib/auth-api';
import { Athlete } from '@/lib/types';
import { ScreenTop } from '@/constants/theme';

// Coach Home: a welcome, and every athlete who joined with one of your invite codes.
// Tap an athlete to see their group and their progress on each exercise.
export default function HomeScreen() {
    const { signOut } = useAuth();
    const [name, setName] = useState('');
    const [athletes, setAthletes] = useState<Athlete[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        try {
            setError('');
            const [me, list] = await Promise.all([getMe(), getAthletes()]);
            setName(me.displayName);
            setAthletes([...list].sort((a, b) => a.displayName.localeCompare(b.displayName)));
        } catch (e) {
            setError(errorMessage(e, 'Could not load your athletes'));
        } finally {
            setLoaded(true);
        }
    }, []);

    // Reload whenever Home comes back into view (e.g. after removing someone from a group).
    useFocusEffect(
        useCallback(() => {
            load();
        }, [load])
    );

    async function onRefresh() {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    }

    return (
        <ThemedView style={styles.screen}>
            <ScrollView
                contentContainerStyle={styles.container}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
                <ThemedText type="title">{name ? `Hi, ${name}` : 'Coach Home'}</ThemedText>
                <ThemedText style={styles.dim}>
                    Build exercises, put them in routines, put routines on a weekly schedule,
                    then give a group that schedule. Athletes join a group with its invite code.
                </ThemedText>

                <ThemedText type="subtitle">Your athletes ({athletes.length})</ThemedText>
                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
                {loaded && !error && athletes.length === 0 ? (
                    <ThemedText style={styles.dim}>
                        No athletes yet. Share a group&apos;s invite code from the Groups tab.
                    </ThemedText>
                ) : null}

                {athletes.map((athlete) => (
                    <Pressable
                        key={athlete.id}
                        style={styles.card}
                        onPress={() => router.push({ pathname: '/athlete-detail', params: { id: String(athlete.id) } })}>
                        <ThemedText type="subtitle" style={styles.cardTitle}>{athlete.displayName}</ThemedText>
                        <ThemedText style={styles.dim}>
                            {athlete.athleteGroup ? `Group: ${athlete.athleteGroup.name}` : 'Not in a group'}
                        </ThemedText>
                    </Pressable>
                ))}

                <Pressable style={styles.outline} onPress={() => router.push('/change-password')}>
                    <ThemedText>Change password</ThemedText>
                </Pressable>

                {/* signOut() flips isLoggedIn to false, and the root layout swaps in the login screen. */}
                <Pressable style={styles.logout} onPress={() => signOut()}>
                    <ThemedText>Log out</ThemedText>
                </Pressable>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    container: { padding: 16, paddingTop: ScreenTop, paddingBottom: 140, gap: 10 },
    dim: { opacity: 0.7 },
    error: { color: '#ef4444' },
    card: { padding: 12, borderWidth: 1, borderColor: 'gray', borderRadius: 8, gap: 2 },
    cardTitle: { fontSize: 18 },
    outline: { padding: 14, borderWidth: 1, borderColor: 'gray', borderRadius: 8, alignItems: 'center', marginTop: 24 },
    logout: { backgroundColor: '#ef4444', padding: 14, borderRadius: 8, alignItems: 'center' },
});
