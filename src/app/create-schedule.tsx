import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { confirmAction } from '@/lib/confirm';
import { DAYS, DAY_LABELS } from '@/lib/days';
import { getRoutines } from '@/lib/routines-api';
import { createSchedule, deleteSchedule, getSchedule, updateSchedule } from '@/lib/schedules-api';
import { DayOfWeek, Routine } from '@/lib/types';
import { checkText } from '@/lib/validate';
import { FormTop } from '@/constants/theme';

// The schedule builder: a name, a description, and a routine for each weekday.
// Tap a day to open its choices, then pick a routine or Rest. The schedule repeats every week.
// Opened with ?id=2 it edits schedule 2 instead (and can delete it).
export default function CreateScheduleScreen() {
    const params = useLocalSearchParams<{ id?: string }>();
    const editId = params.id ? Number(params.id) : null;

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [routines, setRoutines] = useState<Routine[]>([]);
    // Which routine (by id) goes on which day. A day that's missing is a rest day.
    const [routineIdsByDay, setRoutineIdsByDay] = useState<Partial<Record<DayOfWeek, number>>>({});
    // Optional start/end dates. The form doesn't edit them, but keeps them so saving doesn't erase them.
    const [dates, setDates] = useState<{ startDate: string | null; endDate: string | null }>({ startDate: null, endDate: null });
    const [openDay, setOpenDay] = useState<DayOfWeek | null>(null);   // the day whose choices are showing
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loads: Promise<unknown>[] = [getRoutines().then(setRoutines)];
        if (editId !== null) {
            loads.push(getSchedule(editId).then((schedule) => {
                setName(schedule.name);
                setDescription(schedule.description);
                setDates({ startDate: schedule.startDate ?? null, endDate: schedule.endDate ?? null });
                // The server sends whole routines per day; the form only needs their ids.
                const ids: Partial<Record<DayOfWeek, number>> = {};
                for (const day of DAYS) {
                    const routine = schedule.routinesByDay[day];
                    if (routine) ids[day] = routine.id;
                }
                setRoutineIdsByDay(ids);
            }));
        }
        Promise.all(loads)
            .catch((e) => setError(errorMessage(e, 'Could not load')))
            .finally(() => setLoading(false));
    }, [editId]);

    // Put a routine on a day, or pass null to make it a rest day.
    function pick(day: DayOfWeek, routineId: number | null) {
        const copy = { ...routineIdsByDay };
        if (routineId === null) {
            delete copy[day];
        } else {
            copy[day] = routineId;
        }
        setRoutineIdsByDay(copy);
        setOpenDay(null);
    }

    function routineName(id: number | undefined) {
        return routines.find((routine) => routine.id === id)?.name ?? 'Rest';
    }

    async function save() {
        const problem = checkText(name, 'Name', 100) || checkText(description, 'Description', 500)
            || (Object.keys(routineIdsByDay).length === 0 ? 'Put a routine on at least one day.' : '');
        if (problem) return setError(problem);

        const body = { name: name.trim(), description: description.trim(), routineIdsByDay, ...dates };
        try {
            setSaving(true);
            setError('');
            if (editId === null) {
                await createSchedule(body);
            } else {
                await updateSchedule(editId, body);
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
        const ok = await confirmAction('Delete schedule?', `"${name}" will be deleted.`);
        if (!ok) return;
        try {
            setSaving(true);
            setError('');
            await deleteSchedule(editId);
            router.back();
        } catch (e) {
            setError(errorMessage(e, 'Could not delete'));   // e.g. a group still uses it
        } finally {
            setSaving(false);
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <Stack.Screen options={{ title: editId === null ? 'New schedule' : 'Edit schedule' }} />
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                {loading ? <ThemedText>Loading…</ThemedText> : null}

                <ThemedTextInput value={name} onChangeText={setName} placeholder="Name (e.g. Off-season)" maxLength={100} />
                <ThemedTextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Description"
                    maxLength={500}
                />

                <ThemedText type="subtitle">Week</ThemedText>
                {!loading && routines.length === 0 && !error ? (
                    <ThemedText style={styles.hint}>Make a routine first, then come back.</ThemedText>
                ) : null}

                {DAYS.map((day) => (
                    <ThemedView key={day} style={styles.dayBlock}>
                        <Pressable
                            style={styles.dayRow}
                            onPress={() => setOpenDay(openDay === day ? null : day)}>
                            <ThemedText style={styles.dayLabel}>{DAY_LABELS[day]}</ThemedText>
                            <ThemedText style={routineIdsByDay[day] ? styles.grow : [styles.grow, styles.hint]}>
                                {routineName(routineIdsByDay[day])}
                            </ThemedText>
                            <ThemedText>{openDay === day ? '▲' : '▼'}</ThemedText>
                        </Pressable>

                        {openDay === day ? (
                            <ThemedView style={styles.choices}>
                                <Pressable
                                    style={[styles.chip, !routineIdsByDay[day] && styles.chipSelected]}
                                    onPress={() => pick(day, null)}>
                                    <ThemedText>Rest</ThemedText>
                                </Pressable>
                                {routines.map((routine) => (
                                    <Pressable
                                        key={routine.id}
                                        style={[styles.chip, routineIdsByDay[day] === routine.id && styles.chipSelected]}
                                        onPress={() => pick(day, routine.id)}>
                                        <ThemedText>{routine.name}</ThemedText>
                                    </Pressable>
                                ))}
                            </ThemedView>
                        ) : null}
                    </ThemedView>
                ))}

                <Pressable style={[styles.button, saving && styles.busy]} onPress={save} disabled={saving || loading}>
                    <ThemedText>{saving ? 'Saving…' : 'Save'}</ThemedText>
                </Pressable>

                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

                {editId !== null ? (
                    <Pressable style={[styles.deleteButton, saving && styles.busy]} onPress={deleteThis} disabled={saving || loading}>
                        <ThemedText>Delete schedule</ThemedText>
                    </Pressable>
                ) : null}
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    container: { flexGrow: 1, padding: 16, paddingTop: FormTop, paddingBottom: 60, gap: 12 },
    hint: { opacity: 0.5 },
    dayBlock: { borderWidth: 1, borderColor: 'gray', borderRadius: 8 },
    dayRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
    dayLabel: { width: 40, fontWeight: 'bold' },
    grow: { flex: 1 },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
    chip: { borderWidth: 1, borderColor: 'gray', borderRadius: 8, padding: 10 },
    chipSelected: { backgroundColor: '#3b82f6' },
    button: { backgroundColor: '#3b82f6', padding: 14, borderRadius: 8, alignItems: 'center' },
    deleteButton: { backgroundColor: '#ef4444', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 24 },
    busy: { opacity: 0.6 },
    error: { color: '#ef4444' },
});
