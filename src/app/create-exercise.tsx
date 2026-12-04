import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { confirmAction } from '@/lib/confirm';
import { createExercise, deleteExercise, getExercise, updateExercise } from '@/lib/exercises-api';
import { ExerciseSet, ExerciseSetRequest, MeasureType } from '@/lib/types';
import { checkText, parseWeight, parseWholeNumber } from '@/lib/validate';
import { FormTop } from '@/constants/theme';

// What the coach types for one set. `notes` isn't shown, but we keep it so editing doesn't erase it.
type SetInput = { weight: string; amount: string; notes: string | null };

const EMPTY_SET: SetInput = { weight: '', amount: '', notes: null };

// The exercise form. Opened with no id it makes a new exercise;
// opened with ?id=5 (tap an exercise in the list) it edits exercise 5 and can delete it.
export default function CreateExerciseScreen() {
    const params = useLocalSearchParams<{ id?: string }>();
    const editId = params.id ? Number(params.id) : null;

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [measureType, setMeasureType] = useState<MeasureType>('REPS');
    const [barbell, setBarbell] = useState(false);
    const [sets, setSets] = useState<SetInput[]>([EMPTY_SET]);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(editId !== null);

    const amountLabel = measureType === 'REPS' ? 'Reps' : measureType === 'DISTANCE' ? 'Distance (ft)' : 'Time (sec)';

    // Editing: fill the form with the saved exercise.
    useEffect(() => {
        if (editId === null) return;
        getExercise(editId)
            .then((exercise) => {
                setName(exercise.name);
                setDescription(exercise.description);
                setMeasureType(exercise.measureType);
                setBarbell(exercise.barbellExercise);
                setSets(exercise.sets.map((set) => ({
                    weight: set.weight ? String(set.weight) : '',
                    amount: String(amountOf(exercise.measureType, set) ?? ''),
                    notes: set.notes,
                })));
            })
            .catch((e) => setError(errorMessage(e, 'Could not load this exercise')))
            .finally(() => setLoading(false));
    }, [editId]);

    function updateSet(index: number, field: 'weight' | 'amount', value: string) {
        setSets(sets.map((set, i) => (i === index ? { ...set, [field]: value } : set)));
    }

    function removeSet(index: number) {
        setSets(sets.filter((_, i) => i !== index));
    }

    // Checks the form and builds what the server wants. Returns an error message instead if something's off.
    function buildSets(): ExerciseSetRequest[] | string {
        if (sets.length === 0) return 'Add at least one set.';
        const result: ExerciseSetRequest[] = [];
        for (let i = 0; i < sets.length; i++) {
            const weight = parseWeight(sets[i].weight);
            if (weight === null) return `Set ${i + 1}: weight must be a number (lb), or leave it blank for 0.`;
            const amount = measureType === 'REPS'
                ? parseWholeNumber(sets[i].amount, 1, 200)
                : parseWholeNumber(sets[i].amount, 1);
            if (amount === null) {
                return measureType === 'REPS'
                    ? `Set ${i + 1}: reps must be a whole number from 1 to 200.`
                    : `Set ${i + 1}: ${amountLabel.toLowerCase()} must be a whole number, 1 or more.`;
            }
            result.push({
                weight,
                reps: measureType === 'REPS' ? amount : null,
                distance: measureType === 'DISTANCE' ? amount : null,
                timeSeconds: measureType === 'TIME' ? amount : null,
                notes: sets[i].notes,
            });
        }
        return result;
    }

    async function save() {
        const problem = checkText(name, 'Name', 100) || checkText(description, 'Description', 500);
        if (problem) return setError(problem);
        const builtSets = buildSets();
        if (typeof builtSets === 'string') return setError(builtSets);

        const body = {
            name: name.trim(),
            description: description.trim(),
            barbellExercise: barbell,
            measureType,
            sets: builtSets,
        };
        try {
            setSaving(true);
            setError('');
            if (editId === null) {
                await createExercise(body);
            } else {
                await updateExercise(editId, body);
            }
            router.back();   // back to the Exercises list, which reloads itself
        } catch (e) {
            setError(errorMessage(e, 'Could not save'));
        } finally {
            setSaving(false);
        }
    }

    async function remove() {
        if (editId === null) return;
        const ok = await confirmAction('Delete exercise?', `"${name}" will be removed from your library.`);
        if (!ok) return;
        try {
            setSaving(true);
            setError('');
            await deleteExercise(editId);
            router.back();
        } catch (e) {
            // e.g. "Exercise 4 is still used by routines: Leg Day"
            setError(errorMessage(e, 'Could not delete'));
        } finally {
            setSaving(false);
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <Stack.Screen options={{ title: editId === null ? 'New exercise' : 'Edit exercise' }} />
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                {loading ? <ThemedText>Loading…</ThemedText> : null}

                <ThemedTextInput value={name} onChangeText={setName} placeholder="Name (e.g. Back Squat)" maxLength={100} />
                <ThemedTextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Description (e.g. Heavy squat day)"
                    maxLength={500}
                />
                {editId !== null ? (
                    <ThemedText style={styles.hint}>
                        Athlete progress is tracked by exercise name, so renaming starts a fresh history.
                    </ThemedText>
                ) : null}

                <ThemedText>Measured by</ThemedText>
                <ThemedView style={styles.row}>
                    {(['REPS', 'DISTANCE', 'TIME'] as MeasureType[]).map((type) => (
                        <Pressable
                            key={type}
                            style={[styles.chip, measureType === type && styles.chipSelected]}
                            onPress={() => setMeasureType(type)}>
                            <ThemedText>{type === 'REPS' ? 'Reps' : type === 'DISTANCE' ? 'Distance' : 'Time'}</ThemedText>
                        </Pressable>
                    ))}
                </ThemedView>

                <ThemedView style={[styles.row, styles.center]}>
                    <ThemedText style={styles.grow}>Barbell exercise</ThemedText>
                    <Switch value={barbell} onValueChange={setBarbell} />
                </ThemedView>

                <ThemedText type="subtitle">Sets</ThemedText>
                {sets.map((set, index) => (
                    <ThemedView key={index} style={[styles.row, styles.center]}>
                        <ThemedText style={styles.setLabel}>Set {index + 1}</ThemedText>
                        <ThemedTextInput
                            style={styles.grow}
                            value={set.weight}
                            onChangeText={(text) => updateSet(index, 'weight', text)}
                            placeholder="lb"
                            keyboardType="decimal-pad"
                        />
                        <ThemedTextInput
                            style={styles.grow}
                            value={set.amount}
                            onChangeText={(text) => updateSet(index, 'amount', text)}
                            placeholder={amountLabel}
                            keyboardType="number-pad"
                        />
                        <Pressable style={styles.smallButton} onPress={() => removeSet(index)}>
                            <ThemedText>✕</ThemedText>
                        </Pressable>
                    </ThemedView>
                ))}

                <Pressable
                    style={styles.chip}
                    onPress={() => setSets([...sets, sets.length ? { ...sets[sets.length - 1] } : EMPTY_SET])}>
                    <ThemedText style={styles.centerText}>+ Add set (copies the last one)</ThemedText>
                </Pressable>

                <Pressable style={[styles.button, saving && styles.busy]} onPress={save} disabled={saving || loading}>
                    <ThemedText>{saving ? 'Saving…' : 'Save'}</ThemedText>
                </Pressable>

                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

                {editId !== null ? (
                    <Pressable style={[styles.deleteButton, saving && styles.busy]} onPress={remove} disabled={saving || loading}>
                        <ThemedText>Delete exercise</ThemedText>
                    </Pressable>
                ) : null}
            </ScrollView>
        </ThemedView>
    );
}

// The saved number for one set: reps, feet, or seconds, depending on the type.
function amountOf(measureType: MeasureType, set: ExerciseSet): number | null {
    if (measureType === 'REPS') return set.reps;
    if (measureType === 'DISTANCE') return set.distance;
    return set.timeSeconds;
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    container: { flexGrow: 1, padding: 16, paddingTop: FormTop, paddingBottom: 60, gap: 12 },
    row: { flexDirection: 'row', gap: 8 },
    center: { alignItems: 'center' },
    grow: { flex: 1 },
    setLabel: { width: 48 },
    hint: { opacity: 0.6 },
    chip: { borderWidth: 1, borderColor: 'gray', borderRadius: 8, padding: 10 },
    chipSelected: { backgroundColor: '#3b82f6' },
    centerText: { textAlign: 'center' },
    smallButton: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: 'gray', borderRadius: 6 },
    button: { backgroundColor: '#3b82f6', padding: 14, borderRadius: 8, alignItems: 'center' },
    deleteButton: { backgroundColor: '#ef4444', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 24 },
    busy: { opacity: 0.6 },
    error: { color: '#ef4444' },
});
