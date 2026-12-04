import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { formatIsoDate } from '@/lib/days';
import { CompletedRoutine, MeasureType } from '@/lib/types';

type Values = { weight: number | null; reps: number | null; distance: number | null; timeSeconds: number | null };

// "5 reps @ 225 lb"
export function setSummary(measureType: MeasureType, set: Values): string {
    const amount = measureType === 'REPS' ? set.reps : measureType === 'DISTANCE' ? set.distance : set.timeSeconds;
    const unit = measureType === 'REPS' ? 'reps' : measureType === 'DISTANCE' ? 'ft' : 'sec';
    const weight = set.weight ? ` @ ${Number(set.weight)} lb` : '';
    return `${amount ?? '?'} ${unit}${weight}`;
}

type Props = {
    workout: CompletedRoutine;
    onDelete?: () => void;   // shows a Delete link when given
};

// One logged workout: the day, the routine, and for each exercise what was done vs. the plan.
export function WorkoutLogCard({ workout, onDelete }: Props) {
    return (
        <ThemedView style={styles.card}>
            <ThemedView style={styles.header}>
                <ThemedText style={styles.title}>
                    {formatIsoDate(workout.completedOn)} · {workout.name}
                </ThemedText>
                {onDelete ? (
                    <Pressable onPress={onDelete}>
                        <ThemedText style={styles.delete}>Delete</ThemedText>
                    </Pressable>
                ) : null}
            </ThemedView>
            {workout.exercises.map((exercise) => (
                <ThemedView key={exercise.id} style={styles.exercise}>
                    <ThemedText>{exercise.name}</ThemedText>
                    <ThemedText style={styles.dim}>
                        Did: {exercise.sets.map((set) => setSummary(exercise.measureType, set)).join(', ') || 'nothing'}
                    </ThemedText>
                    {exercise.plannedSets?.length ? (
                        <ThemedText style={styles.dim}>
                            Plan: {exercise.plannedSets.map((set) => setSummary(exercise.measureType, set)).join(', ')}
                        </ThemedText>
                    ) : null}
                </ThemedView>
            ))}
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    card: { padding: 12, borderWidth: 1, borderColor: 'gray', borderRadius: 8, gap: 8 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { flex: 1, fontWeight: 'bold' },
    delete: { color: '#ef4444' },
    exercise: { gap: 2 },
    dim: { opacity: 0.7 },
});
