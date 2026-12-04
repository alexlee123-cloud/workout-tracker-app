import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { setSummary, WorkoutLogCard } from '@/components/workout-log-card';
import { FormTop } from '@/constants/theme';
import { errorMessage } from '@/lib/api';
import {
    assignToGroup,
    deleteAthleteWorkout,
    getAthletes,
    getAthleteWorkouts,
    getCompletedSets,
    getLoggedExercises,
    getProgress,
    removeFromGroup,
} from '@/lib/athletes-api';
import { confirmAction } from '@/lib/confirm';
import { getGroups } from '@/lib/groups-api';
import { Athlete, AthleteGroup, CompletedRoutine, CompletedSet, ExerciseProgress } from '@/lib/types';

// One logged session: the date and averages, plus the sets they actually did.
type Session = { progress: ExerciseProgress; sets: CompletedSet[] };

// How many workouts to show before "Show all".
const RECENT = 5;

// One athlete, opened from coach Home with ?id=7.
// - Group: move them to another group, remove them, or put them back in one.
// - Workouts: every workout they logged (what they did vs. the plan).
// - Progress: pick an exercise to see each session's date, averages, and sets.
// On a wide screen (web) Workouts and Progress sit side by side.
export default function AthleteDetailScreen() {
    const params = useLocalSearchParams<{ id: string }>();
    const athleteId = Number(params.id);
    const { width } = useWindowDimensions();
    const wide = width >= 900;

    const [athlete, setAthlete] = useState<Athlete | null>(null);
    const [groups, setGroups] = useState<AthleteGroup[]>([]);
    const [workouts, setWorkouts] = useState<CompletedRoutine[]>([]);
    const [showAll, setShowAll] = useState(false);
    const [logged, setLogged] = useState<string[]>([]);            // exercise names they've logged
    const [picked, setPicked] = useState<string | null>(null);
    const [sessions, setSessions] = useState<Session[] | null>(null);
    const [error, setError] = useState('');
    const [historyError, setHistoryError] = useState('');
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            setError('');
            const [all, groupList, workoutList, names] = await Promise.all([
                getAthletes(),
                getGroups(),
                getAthleteWorkouts(athleteId),
                getLoggedExercises(athleteId),
            ]);
            const found = all.find((a) => a.id === athleteId) ?? null;
            setAthlete(found);
            if (!found) setError('This athlete was not found.');
            setGroups(groupList);
            setWorkouts(workoutList);
            setLogged([...names].sort((a, b) => a.localeCompare(b)));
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

    async function run(action: () => Promise<unknown>, fallback: string) {
        try {
            setBusy(true);
            setError('');
            await action();
            await load();
        } catch (e) {
            setError(errorMessage(e, fallback));
        } finally {
            setBusy(false);
        }
    }

    async function remove() {
        if (!athlete?.athleteGroup) return;
        const ok = await confirmAction(
            'Remove from group?',
            `${athlete.displayName} will leave "${athlete.athleteGroup.name}" and stop seeing its schedule. ` +
                'You can put them in a group again later.',
            'Remove',
        );
        if (ok) await run(() => removeFromGroup(athlete.id), 'Could not remove');
    }

    async function moveTo(group: AthleteGroup) {
        if (!athlete) return;
        await run(() => assignToGroup(athlete.id, group.id), 'Could not change group');
    }

    async function deleteWorkout(workout: CompletedRoutine) {
        const ok = await confirmAction('Delete this workout?', `${workout.name} on ${workout.completedOn} will be deleted.`);
        if (ok) await run(() => deleteAthleteWorkout(athleteId, workout.id), 'Could not delete');
    }

    const otherGroups = groups.filter((g) => g.id !== athlete?.athleteGroup?.id);
    const shownWorkouts = showAll ? workouts : workouts.slice(0, RECENT);

    const workoutsSection = (
        <ThemedView style={styles.section}>
            <ThemedText type="subtitle">Workouts ({workouts.length})</ThemedText>
            {workouts.length === 0 ? <ThemedText style={styles.dim}>No workouts logged yet.</ThemedText> : null}
            {shownWorkouts.map((workout) => (
                <WorkoutLogCard key={workout.id} workout={workout} onDelete={() => deleteWorkout(workout)} />
            ))}
            {workouts.length > RECENT ? (
                <Pressable onPress={() => setShowAll(!showAll)}>
                    <ThemedText style={styles.link}>{showAll ? 'Show fewer' : `Show all ${workouts.length}`}</ThemedText>
                </Pressable>
            ) : null}
        </ThemedView>
    );

    const progressSection = (
        <ThemedView style={styles.section}>
            <ThemedText type="subtitle">Progress</ThemedText>
            {logged.length === 0 ? (
                <ThemedText style={styles.dim}>Progress shows up once they log a workout.</ThemedText>
            ) : (
                <ThemedText style={styles.dim}>Pick an exercise to see every time they logged it.</ThemedText>
            )}
            <ThemedView style={styles.choices}>
                {logged.map((name) => (
                    <Pressable
                        key={name}
                        style={[styles.chip, picked === name && styles.chipSelected]}
                        onPress={() => setPicked(name)}>
                        <ThemedText>{name}</ThemedText>
                    </Pressable>
                ))}
            </ThemedView>

            {historyError ? <ThemedText style={styles.error}>{historyError}</ThemedText> : null}
            {picked && sessions === null && !historyError ? <ThemedText>Loading…</ThemedText> : null}
            {sessions && sessions.length > 1 ? <ThemedText>{trendText(sessions)}</ThemedText> : null}
            {sessions?.map(({ progress, sets }, i) => (
                <ThemedView key={i} style={styles.card}>
                    <ThemedText style={styles.bold}>{formatDate(progress.completedAt)}</ThemedText>
                    <ThemedText style={styles.dim}>Average: {averageText(progress)}</ThemedText>
                    {sets.map((set) => (
                        <ThemedText key={set.id}>
                            Set {set.setNumber}: {setSummary(progress.measureType, set)}
                        </ThemedText>
                    ))}
                </ThemedView>
            ))}
        </ThemedView>
    );

    return (
        <ThemedView style={styles.screen}>
            <Stack.Screen options={{ title: athlete?.displayName ?? 'Athlete' }} />
            <ScrollView contentContainerStyle={styles.container}>
                {athlete ? (
                    <>
                        <ThemedText type="title">{athlete.displayName}</ThemedText>
                        <ThemedText selectable style={styles.dim}>{athlete.email}</ThemedText>

                        <ThemedView style={styles.card}>
                            <ThemedText>Group: {athlete.athleteGroup ? athlete.athleteGroup.name : 'none'}</ThemedText>
                            <ThemedText style={styles.dim}>
                                Schedule: {athlete.athleteGroup?.activeSchedule?.name ?? 'none'}
                            </ThemedText>
                            {otherGroups.length > 0 ? (
                                <>
                                    <ThemedText style={styles.dim}>
                                        {athlete.athleteGroup ? 'Move to:' : 'Put in a group:'}
                                    </ThemedText>
                                    <ThemedView style={styles.choices}>
                                        {otherGroups.map((group) => (
                                            <Pressable
                                                key={group.id}
                                                style={[styles.chip, busy && styles.busy]}
                                                disabled={busy}
                                                onPress={() => moveTo(group)}>
                                                <ThemedText>{group.name}</ThemedText>
                                            </Pressable>
                                        ))}
                                    </ThemedView>
                                </>
                            ) : null}
                            {athlete.athleteGroup ? (
                                <Pressable style={[styles.removeButton, busy && styles.busy]} onPress={remove} disabled={busy}>
                                    <ThemedText>Remove from group</ThemedText>
                                </Pressable>
                            ) : null}
                        </ThemedView>
                    </>
                ) : null}
                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

                {wide ? (
                    <ThemedView style={styles.columns}>
                        <ThemedView style={styles.column}>{workoutsSection}</ThemedView>
                        <ThemedView style={styles.column}>{progressSection}</ThemedView>
                    </ThemedView>
                ) : (
                    <>
                        {workoutsSection}
                        {progressSection}
                    </>
                )}
            </ScrollView>
        </ThemedView>
    );
}

function averageText(p: ExerciseProgress): string {
    return setSummary(p.measureType, {
        weight: p.averagedWeight,
        reps: p.averagedReps,
        distance: p.averagedDistance,
        timeSeconds: p.averagedTimeSeconds,
    });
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
    section: { gap: 10 },
    columns: { flexDirection: 'row', gap: 24, alignItems: 'flex-start' },
    column: { flex: 1, minWidth: 0 },
    dim: { opacity: 0.7 },
    error: { color: '#ef4444' },
    link: { color: '#60a5fa' },
    card: { padding: 12, borderWidth: 1, borderColor: 'gray', borderRadius: 8, gap: 4 },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { borderWidth: 1, borderColor: 'gray', borderRadius: 8, padding: 10 },
    chipSelected: { backgroundColor: '#3b82f6' },
    removeButton: { marginTop: 8, padding: 10, borderWidth: 1, borderColor: '#ef4444', borderRadius: 8, alignItems: 'center' },
    busy: { opacity: 0.6 },
    bold: { fontWeight: 'bold' },
});
