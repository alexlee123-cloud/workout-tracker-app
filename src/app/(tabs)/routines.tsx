import { useCallback, useState } from 'react';
import { StyleSheet, FlatList, Pressable } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { RoutineCard } from '@/components/routine-card';
import { Routine } from '@/lib/types';
import { getRoutines } from '@/lib/routines-api';
import { ScreenTop } from '@/constants/theme';

// Same pattern as the Exercises tab, for routines.
export default function RoutinesScreen() {
    const [routines, setRoutines] = useState<Routine[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        try {
            setError('');
            setRoutines(await getRoutines());
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not load routines');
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
            <ThemedText type="title">Routines</ThemedText>

            <Pressable style={styles.button} onPress={() => router.push('/create-routine')}>
                <ThemedText>+ New routine</ThemedText>
            </Pressable>

            <ThemedText style={styles.hint}>Tap one to edit or delete it.</ThemedText>

            <FlatList
                data={routines}
                keyExtractor={(item) => String(item.id)}
                renderItem={({ item }) => (
                    // Tap a card to edit (or delete) it: same form as "New", opened with the id.
                    <Pressable onPress={() => router.push({ pathname: '/create-routine', params: { id: String(item.id) } })}>
                        <RoutineCard routine={item} />
                    </Pressable>
                )}
                contentContainerStyle={{ paddingBottom: 120 }}
                refreshing={refreshing}
                onRefresh={onRefresh}
                ListEmptyComponent={
                    <ThemedText>{error || 'No routines yet. Tap "+ New routine" to make one.'}</ThemedText>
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
