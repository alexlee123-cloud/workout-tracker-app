import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WorkoutLogCard } from '@/components/workout-log-card';
import { ScreenTop } from '@/constants/theme';
import { errorMessage } from '@/lib/api';
import { deleteMyWorkout, getMyWorkouts } from '@/lib/athlete-api';
import { confirmAction } from '@/lib/confirm';
import { CompletedRoutine } from '@/lib/types';

// The athlete's workout history: every logged workout, newest first,
// with what they did next to what the coach planned.
export default function HistoryScreen() {
    const [workouts, setWorkouts] = useState<CompletedRoutine[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        try {
            setError('');
            setWorkouts(await getMyWorkouts());
        } catch (e) {
            setError(errorMessage(e, 'Could not load your history'));
        } finally {
            setLoaded(true);
        }
    }, []);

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

    async function remove(workout: CompletedRoutine) {
        const ok = await confirmAction('Delete this workout?', `${workout.name} on ${workout.completedOn} will be deleted.`);
        if (!ok) return;
        try {
            await deleteMyWorkout(workout.id);
            await load();
        } catch (e) {
            setError(errorMessage(e, 'Could not delete'));
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <ScrollView
                contentContainerStyle={styles.container}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
                <ThemedText type="title">History</ThemedText>
                <ThemedText style={styles.dim}>
                    {workouts.length} {workouts.length === 1 ? 'workout' : 'workouts'} logged
                </ThemedText>
                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
                {loaded && !error && workouts.length === 0 ? (
                    <ThemedText style={styles.dim}>Nothing yet. Finish a workout on the Today tab and it shows up here.</ThemedText>
                ) : null}
                {workouts.map((workout) => (
                    <WorkoutLogCard key={workout.id} workout={workout} onDelete={() => remove(workout)} />
                ))}
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    container: { padding: 12, paddingTop: ScreenTop, paddingBottom: 140, gap: 10 },
    dim: { opacity: 0.7 },
    error: { color: '#ef4444' },
});
