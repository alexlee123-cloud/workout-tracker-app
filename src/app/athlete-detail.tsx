import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { getAthletes, getCompletedSets, getProgress, removeFromGroup } from '@/lib/athletes-api';
import { confirmAction } from '@/lib/confirm';
import { getExercises } from '@/lib/exercises-api';
import { Athlete, CompletedSet, Exercise, ExerciseProgress, MeasureType } from '@/lib/types';
import { FormTop } from '@/constants/theme';

// One logged session: the date and averages, plus the sets they actually did.
type Session = { progress: ExerciseProgress; sets: CompletedSet[] };

// One athlete, opened from coach Home with ?id=7.
// Shows their group (with a button to remove them from it), then their history for
// whichever exercise the coach picks: each session's date, averages, and every set.
export default function AthleteDetailScreen() {
    const params = useLocalSearchParams<{ id: string }>();
    const athleteId = Number(params.id);

    const [athlete, setAthlete] = useState<Athlete | null>(null);
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [picked, setPicked] = useState<string | null>(null);     // exercise NAME (history is matched by name)
    const [sessions, setSessions] = useState<Session[] | null>(null);
    const [error, setError] = useState('');
    const [historyError, setHistoryError] = useState('');
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            setError('');
            const [all, library] = await Promise.all([getAthletes(), getExercises()]);
            const found = all.find((a) => a.id === athleteId) ?? null;
            setAthlete(found);
            if (!found) setError('This athlete was not found.');
            setExercises([...library].sort((a, b) => a.name.localeCompare(b.name)));
        } catch (e) {
            setError(errorMessage(e, 'Could not load this athlete'));
        }
    }, [athleteId]);

    useFocusEffect(
        useCallback(() => {
            load();
        }, [load])
    );

    // When the coach picks an exercise, load both lists and pair them up session by session.
    // The server returns both oldest-first in the same order; we show newest first.
    useEffect(() => {
        if (!picked) return;
        setSessions(null);
        setHistoryError('');
        Promise.all([getProgress(athleteId, picked), getCompletedSets(athleteId, picked)])
            .then(([progress, completed]) => {
                const paired = progress.map((p, i) => ({ progress: p, sets: completed[i]?.sets ?? [] }));
                setSessions(paired.reverse());
            })
            .catch((e) => setHistoryError(errorMessage(e, 'Could not load history')));
    }, [athleteId, picked]);

    async function remove() {
        if (!athlete?.athleteGroup) return;
        const ok = await confirmAction(
            'Remove from group?',
            `${athlete.displayName} will leave "${athlete.athleteGroup.name}" and stop seeing its schedule. ` +
                'The app cannot add them back yet.',
            'Remove',
        );
        if (!ok) return;
        try {
            setBusy(true);
            setError('');
            await removeFromGroup(athlete.id);
            await load();
        } catch (e) {
            setError(errorMessage(e, 'Could not remove'));
        } finally {
            setBusy(false);
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <Stack.Screen options={{ title: athlete?.displayName ?? 'Athlete' }} />
            <ScrollView contentContainerStyle={styles.container}>
                {athlete ? (
                    <>
                        <ThemedText type="title">{athlete.displayName}</ThemedText>
                        <ThemedText selectable style={styles.dim}>{athlete.email}</ThemedText>

                        <ThemedView style={styles.card}>
                            <ThemedText>
                                Group: {athlete.athleteGroup ? athlete.athleteGroup.name : 'none'}
                            </ThemedText>
                            <ThemedText style={styles.dim}>
                                Schedule: {athlete.athleteGroup?.activeSchedule?.name ?? 'none'}
                            </ThemedText>
                            {athlete.athleteGroup ? (
                                <Pressable style={[styles.removeButton, busy && styles.busy]} onPress={remove} disabled={busy}>
                                    <ThemedText>Remove from group</ThemedText>
                                </Pressable>
                            ) : null}
                        </ThemedView>
                    </>
                ) : null}
                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

                <ThemedText type="subtitle">Progress</ThemedText>
                <ThemedText style={styles.dim}>Pick an exercise to see every time they logged it.</ThemedText>
                <ThemedView style={styles.choices}>
                    {exercises.map((exercise) => (
                        <Pressable
                            key={exercise.id}
                            style={[styles.chip, picked === exercise.name && styles.chipSelected]}
                            onPress={() => setPicked(exercise.name)}>
                            <ThemedText>{exercise.name}</ThemedText>
                        </Pressable>
                    ))}
                </ThemedView>

                {historyError ? <ThemedText style={styles.error}>{historyError}</ThemedText> : null}
                {picked && sessions === null && !historyError ? <ThemedText>Loading…</ThemedText> : null}
                {sessions && sessions.length === 0 ? (
                    <ThemedText style={styles.dim}>No logged sessions of {picked} yet.</ThemedText>
                ) : null}
                {sessions && sessions.length > 1 ? (
                    <ThemedText>{trendText(sessions)}</ThemedText>
                ) : null}

                {sessions?.map(({ progress, sets }, i) => (
                    <ThemedView key={i} style={styles.card}>
                        <ThemedText style={styles.bold}>{formatDate(progress.completedAt)}</ThemedText>
                        <ThemedText style={styles.dim}>Average: {averageText(progress)}</ThemedText>
                        {sets.map((set) => (
                            <ThemedText key={set.id}>
                                Set {set.setNumber}: {setText(progress.measureType, set)}
                            </ThemedText>
                        ))}
                    </ThemedView>
                ))}
            </ScrollView>
        </ThemedView>
    );
}

function unit(measureType: MeasureType): string {
    return measureType === 'REPS' ? 'reps' : measureType === 'DISTANCE' ? 'ft' : 'sec';
}

function amountOf(measureType: MeasureType, values: { reps: number | null; distance: number | null; timeSeconds: number | null }) {
    if (measureType === 'REPS') return values.reps;
    if (measureType === 'DISTANCE') return values.distance;
    return values.timeSeconds;
}

// "5 reps @ 225 lb"
function setText(measureType: MeasureType, set: CompletedSet): string {
    const weight = set.weight ? ` @ ${Number(set.weight)} lb` : '';
    return `${amountOf(measureType, set) ?? '?'} ${unit(measureType)}${weight}`;
}

function averageText(p: ExerciseProgress): string {
    const amount = amountOf(p.measureType, { reps: p.averagedReps, distance: p.averagedDistance, timeSeconds: p.averagedTimeSeconds });
    const weight = p.averagedWeight ? ` @ ${Number(p.averagedWeight)} lb` : '';
    return `${amount ?? '?'} ${unit(p.measureType)}${weight}`;
}

// Compares the first logged session with the latest one. sessions are newest first.
function trendText(sessions: Session[]): string {
    const first = sessions[sessions.length - 1].progress;
    const latest = sessions[0].progress;
    if (first.averagedWeight && latest.averagedWeight) {
        return `Average weight: ${Number(first.averagedWeight)} lb → ${Number(latest.averagedWeight)} lb over ${sessions.length} sessions`;
    }
    return `First: ${averageText(first)} → latest: ${averageText(latest)} (${sessions.length} sessions)`;
}

function formatDate(iso: string): string {
    const date = new Date(iso);
    return isNaN(date.getTime()) ? iso : date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    container: { padding: 16, paddingTop: FormTop, paddingBottom: 60, gap: 10 },
    dim: { opacity: 0.7 },
    error: { color: '#ef4444' },
    card: { padding: 12, borderWidth: 1, borderColor: 'gray', borderRadius: 8, gap: 4 },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { borderWidth: 1, borderColor: 'gray', borderRadius: 8, padding: 10 },
    chipSelected: { backgroundColor: '#3b82f6' },
    removeButton: { marginTop: 8, padding: 10, borderWidth: 1, borderColor: '#ef4444', borderRadius: 8, alignItems: 'center' },
    busy: { opacity: 0.6 },
    bold: { fontWeight: 'bold' },
});
