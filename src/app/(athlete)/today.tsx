import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { ApiError, errorMessage } from '@/lib/api';
import { WorkoutLogCard } from '@/components/workout-log-card';
import { confirmAction } from '@/lib/confirm';
import { completeRoutine, deleteMyWorkout, friendlyLoadError, getMyWorkouts, getRoutineForDay, today } from '@/lib/athlete-api';
import { DAY_LABELS, toIsoDate } from '@/lib/days';
import { CompletedExerciseRequest, CompletedRoutine, Exercise, MeasureType, Routine } from '@/lib/types';
import { parseWeight, parseWholeNumber } from '@/lib/validate';
import { ScreenTop } from '@/constants/theme';

// What the athlete types for one set. Text, like the coach's form, turned into numbers on save.
type SetLog = { weight: string; amount: string };

// The athlete's main screen: today's routine with the coach's targets filled in.
// The athlete changes anything they did differently, then taps Complete.
export default function TodayScreen() {
    const [routine, setRoutine] = useState<Routine | null>(null);
    // logs[exerciseIndex][setIndex] = what they did on that set
    const [logs, setLogs] = useState<SetLog[][]>([]);
    const [message, setMessage] = useState('');   // rest day, errors, or "done"
    const [done, setDone] = useState(false);
    const [doneText, setDoneText] = useState('✓ Done for today. Nice work!');
    const [saving, setSaving] = useState(false);
    // Today's saved log, if there is one (then we show it instead of the form).
    const [todayLog, setTodayLog] = useState<CompletedRoutine | null>(null);

    const day = today();

    const load = useCallback(async () => {
        try {
            setMessage('');
            setDone(false);
            setTodayLog(null);
            // Already logged today? Then show that log. (If this check fails, just show the form.)
            getMyWorkouts()
                .then((workouts) => {
                    const mine = workouts.find((w) => w.completedOn === toIsoDate(new Date())) ?? null;
                    setTodayLog(mine);
                    if (mine) {
                        setDoneText("✓ You logged today's workout. Nice work!");
                        setDone(true);
                    }
                })
                .catch(() => {});
            const r = await getRoutineForDay(today());
            setRoutine(r);
            // Start each set at the coach's target.
            setLogs(r.exercises.map((exercise) => exercise.sets.map((set) => ({
                weight: set.weight ? String(set.weight) : '',
                amount: String(targetAmount(exercise.measureType, set) ?? ''),
            }))));
        } catch (e) {
            setRoutine(null);
            setMessage(friendlyLoadError(e));
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            load();
        }, [load])
    );

    // Change one box (weight or amount) of one set of one exercise.
    function update(exerciseIndex: number, setIndex: number, field: keyof SetLog, value: string) {
        setLogs(logs.map((sets, i) =>
            i !== exerciseIndex ? sets : sets.map((set, j) => (j === setIndex ? { ...set, [field]: value } : set))
        ));
    }

    function addSet(exerciseIndex: number) {
        setLogs(logs.map((sets, i) => (i === exerciseIndex ? [...sets, { weight: '', amount: '' }] : sets)));
    }

    // Checks what the athlete typed and builds what the server wants, or returns an error message.
    // An exercise with every set left blank is skipped; the server needs at least one exercise.
    function buildLog(r: Routine): CompletedExerciseRequest[] | string {
        const result: CompletedExerciseRequest[] = [];
        for (let i = 0; i < r.exercises.length; i++) {
            const exercise = r.exercises[i];
            const filled = (logs[i] ?? []).filter((set) => set.weight.trim() !== '' || set.amount.trim() !== '');
            if (filled.length === 0) continue;
            const completedSets = [];
            for (let j = 0; j < filled.length; j++) {
                const weight = parseWeight(filled[j].weight);
                const amount = exercise.measureType === 'REPS'
                    ? parseWholeNumber(filled[j].amount, 1, 200)
                    : parseWholeNumber(filled[j].amount, 1);
                const where = `${exercise.name}, set ${j + 1}`;
                if (weight === null) return `${where}: weight must be a number (or blank for 0).`;
                if (amount === null) {
                    return exercise.measureType === 'REPS'
                        ? `${where}: reps must be a whole number from 1 to 200.`
                        : `${where}: ${unitLabel(exercise.measureType)} must be a whole number, 1 or more.`;
                }
                completedSets.push({
                    weight,
                    reps: exercise.measureType === 'REPS' ? amount : null,
                    distance: exercise.measureType === 'DISTANCE' ? amount : null,
                    timeSeconds: exercise.measureType === 'TIME' ? amount : null,
                });
            }
            result.push({ exerciseId: exercise.id, completedSets });
        }
        if (result.length === 0) return 'Fill in at least one set before completing.';
        return result;
    }

    async function complete() {
        if (!routine) return;
        const completedExercises = buildLog(routine);
        if (typeof completedExercises === 'string') {
            setMessage(completedExercises);
            return;
        }
        try {
            setSaving(true);
            setMessage('');
            const saved = await completeRoutine({ routineId: routine.id, completedExercises });
            setDoneText('✓ Done for today. Nice work!');
            setDone(true);
            setTodayLog(saved.exercises ? saved : null);
        } catch (e) {
            if (e instanceof ApiError && e.status === 409 && /already been completed/i.test(e.message)) {
                // The server allows one log per day, and today's is already saved.
                setDoneText("✓ You already logged today's workout. See you next time!");
                setDone(true);
            } else {
                setMessage(errorMessage(e, 'Could not save'));
            }
        } finally {
            setSaving(false);
        }
    }

    // Deletes today's log so the athlete can fill it in again (e.g. they typed something wrong).
    async function redo() {
        if (!todayLog) return;
        const ok = await confirmAction('Redo today?', "Today's log will be deleted so you can log it again.", 'Delete and redo');
        if (!ok) return;
        try {
            setSaving(true);
            await deleteMyWorkout(todayLog.id);
            await load();
        } catch (e) {
            setMessage(errorMessage(e, 'Could not delete'));
        } finally {
            setSaving(false);
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                <ThemedText type="title">Today</ThemedText>
                <ThemedText style={styles.dim}>{DAY_LABELS[day]}</ThemedText>

                {todayLog ? (
                    <>
                        <ThemedText type="subtitle" style={styles.doneText}>{doneText}</ThemedText>
                        <WorkoutLogCard workout={todayLog} />
                        <Pressable style={styles.smallButton} onPress={redo} disabled={saving}>
                            <ThemedText>Made a mistake? Redo today&apos;s log</ThemedText>
                        </Pressable>
                    </>
                ) : null}

                {routine && !todayLog ? (
                    <>
                        <ThemedText type="subtitle">{routine.name}</ThemedText>
                        {routine.description ? <ThemedText style={styles.dim}>{routine.description}</ThemedText> : null}

                        {routine.exercises.map((exercise, i) => (
                            <ThemedView key={exercise.id} style={styles.card}>
                                <ThemedText type="subtitle">{exercise.name}</ThemedText>
                                <ThemedText style={styles.dim}>Target: {targetText(exercise)}</ThemedText>

                                {(logs[i] ?? []).map((set, j) => (
                                    <ThemedView key={j} style={styles.setRow}>
                                        <ThemedText style={styles.setLabel}>Set {j + 1}</ThemedText>
                                        <ThemedTextInput
                                            style={styles.input}
                                            value={set.weight}
                                            onChangeText={(text) => update(i, j, 'weight', text)}
                                            placeholder="lb"
                                            keyboardType="decimal-pad"
                                            editable={!done}
                                        />
                                        <ThemedTextInput
                                            style={styles.input}
                                            value={set.amount}
                                            onChangeText={(text) => update(i, j, 'amount', text)}
                                            placeholder={unitLabel(exercise.measureType)}
                                            keyboardType="number-pad"
                                            editable={!done}
                                        />
                                        <ThemedText style={styles.unit}>{unitLabel(exercise.measureType)}</ThemedText>
                                    </ThemedView>
                                ))}

                                {!done ? (
                                    <Pressable style={styles.smallButton} onPress={() => addSet(i)}>
                                        <ThemedText>+ Add set</ThemedText>
                                    </Pressable>
                                ) : null}
                            </ThemedView>
                        ))}

                        {done ? (
                            <ThemedText type="subtitle" style={styles.doneText}>{doneText}</ThemedText>
                        ) : (
                            <Pressable style={styles.button} onPress={complete} disabled={saving}>
                                <ThemedText>{saving ? 'Saving…' : 'Complete workout'}</ThemedText>
                            </Pressable>
                        )}
                    </>
                ) : null}

                {routine && !done && !todayLog ? (
                    <ThemedText style={styles.dim}>Leave every set of an exercise blank to skip it.</ThemedText>
                ) : null}
                {message ? <ThemedText style={routine ? styles.error : styles.info}>{message}</ThemedText> : null}
            </ScrollView>
        </ThemedView>
    );
}

// The coach's target number for one set: reps, feet, or seconds.
function targetAmount(measureType: MeasureType, set: Exercise['sets'][number]): number | null {
    if (measureType === 'REPS') return set.reps;
    if (measureType === 'DISTANCE') return set.distance;
    return set.timeSeconds;
}

function unitLabel(measureType: MeasureType): string {
    return measureType === 'REPS' ? 'reps' : measureType === 'DISTANCE' ? 'ft' : 'sec';
}

// "3 sets: 5 reps @ 225 lb, ..." in a compact form.
function targetText(exercise: Exercise): string {
    const parts = exercise.sets.map((set) => {
        const amount = targetAmount(exercise.measureType, set);
        const weight = set.weight ? ` @ ${set.weight} lb` : '';
        return `${amount ?? '?'} ${unitLabel(exercise.measureType)}${weight}`;
    });
    return parts.join(', ') || 'no sets';
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
    },
    container: {
        padding: 12,
        paddingTop: ScreenTop,
        paddingBottom: 140,   // room to scroll above the tab bar
        gap: 10,
    },
    dim: {
        opacity: 0.7,
    },
    card: {
        padding: 12,
        borderWidth: 1,
        borderColor: 'gray',
        borderRadius: 8,
        gap: 8,
    },
    setRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    setLabel: {
        width: 48,
    },
    input: {
        flex: 1,
        padding: 10,
    },
    error: {
        color: '#ef4444',
    },
    info: {
        fontSize: 18,
        opacity: 0.8,
    },
    unit: {
        width: 36,
        opacity: 0.7,
    },
    smallButton: {
        padding: 8,
        borderWidth: 1,
        borderColor: 'gray',
        borderRadius: 8,
        alignItems: 'center',
    },
    button: {
        backgroundColor: '#22c55e',
        padding: 14,
        borderRadius: 8,
        alignItems: 'center',
    },
    doneText: {
        color: '#22c55e',
        textAlign: 'center',
    },
});
