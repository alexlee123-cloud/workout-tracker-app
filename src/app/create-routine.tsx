import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { confirmAction } from '@/lib/confirm';
import { getExercises } from '@/lib/exercises-api';
import { createRoutine, deleteRoutine, getRoutine, updateRoutine } from '@/lib/routines-api';
import { Exercise } from '@/lib/types';
import { checkText } from '@/lib/validate';
import { FormTop } from '@/constants/theme';

// The routine builder: a name, a description, and exercises picked in order.
// Tap an exercise in "Your exercises" to add it to the end of the routine.
// In the routine, ↑ moves an exercise earlier and ✕ takes it out.
// Opened with ?id=3 it edits routine 3 instead (and can delete it).
export default function CreateRoutineScreen() {
    const params = useLocalSearchParams<{ id?: string }>();
    const editId = params.id ? Number(params.id) : null;
    const wide = useWindowDimensions().width >= 900;

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [library, setLibrary] = useState<Exercise[]>([]);   // all the coach's exercises
    const [picked, setPicked] = useState<Exercise[]>([]);     // the routine, in order
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);

    // Load the coach's exercises (and, when editing, the routine) once.
    useEffect(() => {
        const loads: Promise<unknown>[] = [getExercises().then(setLibrary)];
        if (editId !== null) {
            loads.push(getRoutine(editId).then((routine) => {
                setName(routine.name);
                setDescription(routine.description);
                setPicked(routine.exercises);
            }));
        }
        Promise.all(loads)
            .catch((e) => setError(errorMessage(e, 'Could not load')))
            .finally(() => setLoading(false));
    }, [editId]);

    // The server doesn't allow the same exercise twice, so hide ones already picked.
    const available = library.filter((exercise) => !picked.some((p) => p.id === exercise.id));

    function add(exercise: Exercise) {
        setPicked([...picked, exercise]);
    }

    function remove(index: number) {
        setPicked(picked.filter((_, i) => i !== index));
    }

    // Swap an exercise with the one above it.
    function moveUp(index: number) {
        if (index === 0) return;
        const copy = [...picked];
        [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]];
        setPicked(copy);
    }

    async function save() {
        const problem = checkText(name, 'Name', 100) || checkText(description, 'Description', 500)
            || (picked.length === 0 ? 'Add at least one exercise.' : '');
        if (problem) return setError(problem);

        const body = {
            name: name.trim(),
            description: description.trim(),
            exerciseIds: picked.map((exercise) => exercise.id),
        };
        try {
            setSaving(true);
            setError('');
            if (editId === null) {
                await createRoutine(body);
            } else {
                await updateRoutine(editId, body);
            }
            router.back();
        } catch (e) {
            setError(errorMessage(e, 'Could not save'));
        } finally {
            setSaving(false);
        }
    }

    async function deleteThis() {
        if (editId === null) return;
        const ok = await confirmAction('Delete routine?', `"${name}" will be deleted.`);
        if (!ok) return;
        try {
            setSaving(true);
            setError('');
            await deleteRoutine(editId);
            router.back();
        } catch (e) {
            setError(errorMessage(e, 'Could not delete'));   // e.g. still used by a schedule
        } finally {
            setSaving(false);
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <Stack.Screen options={{ title: editId === null ? 'New routine' : 'Edit routine' }} />
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                {loading ? <ThemedText>Loading…</ThemedText> : null}

                <ThemedTextInput value={name} onChangeText={setName} placeholder="Name (e.g. Leg Day)" maxLength={100} />
                <ThemedTextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Description"
                    maxLength={500}
                />

                {/* Wide screen (web): the routine on the left, your exercises on the right. */}
                <ThemedView style={wide ? styles.columns : styles.stack}>
                    <ThemedView style={wide ? styles.column : styles.stack}>
                        <ThemedText type="subtitle">Routine ({picked.length})</ThemedText>
                        {picked.length === 0 ? (
                            <ThemedText style={styles.hint}>Tap an exercise under "Your exercises" to add it, in order.</ThemedText>
                        ) : null}
                        {picked.map((exercise, index) => (
                            <ThemedView key={exercise.id} style={styles.pickedRow}>
                                <ThemedText style={styles.grow}>
                                    {index + 1}. {exercise.name}
                                </ThemedText>
                                <Pressable style={styles.smallButton} onPress={() => moveUp(index)}>
                                    <ThemedText>↑</ThemedText>
                                </Pressable>
                                <Pressable style={styles.smallButton} onPress={() => remove(index)}>
                                    <ThemedText>✕</ThemedText>
                                </Pressable>
                            </ThemedView>
                        ))}
                    </ThemedView>
                    <ThemedView style={wide ? styles.column : styles.stack}>
                        <ThemedText type="subtitle">Your exercises</ThemedText>
                        {available.map((exercise) => (
                            <Pressable key={exercise.id} style={styles.libraryRow} onPress={() => add(exercise)}>
                                <ThemedText>+ {exercise.name}</ThemedText>
                            </Pressable>
                        ))}
                        {!loading && library.length === 0 ? (
                            <ThemedText style={styles.hint}>You have no exercises yet. Make some in the Exercises tab first.</ThemedText>
                        ) : null}
                        {library.length > 0 && available.length === 0 ? (
                            <ThemedText style={styles.hint}>All your exercises are in this routine.</ThemedText>
                        ) : null}
                    </ThemedView>
                </ThemedView>

                <Pressable style={[styles.button, saving && styles.busy]} onPress={save} disabled={saving || loading}>
                    <ThemedText>{saving ? 'Saving…' : 'Save'}</ThemedText>
                </Pressable>

                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

                {editId !== null ? (
                    <Pressable style={[styles.deleteButton, saving && styles.busy]} onPress={deleteThis} disabled={saving || loading}>
                        <ThemedText>Delete routine</ThemedText>
                    </Pressable>
                ) : null}
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    columns: { flexDirection: 'row', gap: 24, alignItems: 'flex-start' },
    column: { flex: 1, minWidth: 0, gap: 12 },
    stack: { gap: 12 },
    container: { flexGrow: 1, padding: 16, paddingTop: FormTop, paddingBottom: 60, gap: 12 },
    hint: { opacity: 0.6 },
    pickedRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: '#3b82f6',
        borderRadius: 8,
    },
    grow: { flex: 1 },
    smallButton: { paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'gray', borderRadius: 6 },
    libraryRow: { padding: 12, borderWidth: 1, borderColor: 'gray', borderRadius: 8 },
    button: { backgroundColor: '#3b82f6', padding: 14, borderRadius: 8, alignItems: 'center' },
    deleteButton: { backgroundColor: '#ef4444', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 24 },
    busy: { opacity: 0.6 },
    error: { color: '#ef4444' },
});
