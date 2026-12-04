import { useCallback, useState } from 'react';
import { StyleSheet, FlatList, Pressable } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ScheduleCard } from '@/components/schedule-card';
import { Schedule } from '@/lib/types';
import { getSchedules } from '@/lib/schedules-api';
import { ScreenTop } from '@/constants/theme';

// Same pattern as the Exercises tab, for weekly schedules.
export default function SchedulesScreen() {
    const [schedules, setSchedules] = useState<Schedule[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        try {
            setError('');
            setSchedules(await getSchedules());
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not load schedules');
        }
    }, []);

    // Reload every time this tab comes into view.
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
        <ThemedView style={styles.container}>
            <ThemedText type="title">Schedules</ThemedText>

            <Pressable style={styles.button} onPress={() => router.push('/create-schedule')}>
                <ThemedText>+ New schedule</ThemedText>
            </Pressable>

            <ThemedText style={styles.hint}>Tap one to edit or delete it.</ThemedText>

            <FlatList
                data={schedules}
                keyExtractor={(item) => String(item.id)}
                renderItem={({ item }) => (
                    // Tap a card to edit (or delete) it: same form as "New", opened with the id.
                    <Pressable onPress={() => router.push({ pathname: '/create-schedule', params: { id: String(item.id) } })}>
                        <ScheduleCard schedule={item} />
                    </Pressable>
                )}
                contentContainerStyle={{ paddingBottom: 120 }}
                refreshing={refreshing}
                onRefresh={onRefresh}
                ListEmptyComponent={
                    <ThemedText>{error || 'No schedules yet. Tap "+ New schedule" to make one.'}</ThemedText>
                }
            />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    hint: {
        opacity: 0.6,
        marginBottom: 8,
    },
    container: {
        flex: 1,
        paddingTop: ScreenTop,
        padding: 12,
    },
    button: {
        backgroundColor: '#3b82f6',
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        marginVertical: 12,
    },
});
