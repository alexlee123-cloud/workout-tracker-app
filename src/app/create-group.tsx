import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { confirmAction } from '@/lib/confirm';
import { getGroupAthletes, removeFromGroup } from '@/lib/athletes-api';
import { formatIsoDate, toIsoDate } from '@/lib/days';
import { createGroup, deleteGroup, getAttendance, getGroup, regenerateInviteCode, updateGroup } from '@/lib/groups-api';
import { getSchedules } from '@/lib/schedules-api';
import { Athlete, GroupAttendance, Schedule } from '@/lib/types';
import { checkText } from '@/lib/validate';
import { FormTop } from '@/constants/theme';

// Create an athlete group: a name, a description, and (optionally) its weekly schedule.
// The server makes the invite code; it shows on the Groups list after saving.
// Opened with ?id=1 it edits group 1: change its active schedule, rename it, see who's in it,
// remove athletes, see who logged a workout on a given day, get a new invite code,
// or delete it (only once it's empty).
export default function CreateGroupScreen() {
    const params = useLocalSearchParams<{ id?: string }>();
    const editId = params.id ? Number(params.id) : null;

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [schedules, setSchedules] = useState<Schedule[]>([]);
    const [members, setMembers] = useState<Athlete[]>([]);   // athletes in this group (edit only)
    const [inviteCode, setInviteCode] = useState('');
    const [day, setDay] = useState(() => new Date());          // the day shown under Attendance
    const [attendance, setAttendance] = useState<GroupAttendance[] | null>(null);
    const [scheduleId, setScheduleId] = useState<number | null>(null);   // null = no schedule
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loads: Promise<unknown>[] = [getSchedules().then(setSchedules)];
        if (editId !== null) {
            loads.push(getGroup(editId).then((group) => {
                setName(group.name);
                setDescription(group.description);
                setScheduleId(group.activeSchedule?.id ?? null);
                setInviteCode(group.inviteCode);
            }));
            loads.push(getGroupAthletes(editId).then(setMembers));
        }
        Promise.all(loads)
            .catch((e) => setError(errorMessage(e, 'Could not load')))
            .finally(() => setLoading(false));
    }, [editId]);

    // Reload attendance whenever the chosen day changes (or a member is removed).
    useEffect(() => {
        if (editId === null) return;
        setAttendance(null);
        getAttendance(editId, toIsoDate(day))
            .then(setAttendance)
            .catch((e) => setError(errorMessage(e, 'Could not load attendance')));
    }, [editId, day, members.length]);

    function shiftDay(days: number) {
        const next = new Date(day);
        next.setDate(next.getDate() + days);
        setDay(next);
    }

    async function newInviteCode() {
        if (editId === null) return;
        const ok = await confirmAction(
            'Make a new invite code?',
            'The current code stops working. Athletes already in the group stay in it.',
            'New code',
        );
        if (!ok) return;
        try {
            setSaving(true);
            setError('');
            const group = await regenerateInviteCode(editId);
            setInviteCode(group.inviteCode);
        } catch (e) {
            setError(errorMessage(e, 'Could not make a new code'));
        } finally {
            setSaving(false);
        }
    }

    async function save() {
        const problem = checkText(name, 'Name', 100) || checkText(description, 'Description', 500);
        if (problem) return setError(problem);

        const body = { name: name.trim(), description: description.trim(), scheduleId };
        try {
            setSaving(true);
            setError('');
            if (editId === null) {
                await createGroup(body);
            } else {
                await updateGroup(editId, body);
            }
            router.back();
        } catch (e) {
            setError(errorMessage(e, 'Could not save'));
        } finally {
            setSaving(false);
        }
    }

    async function removeMember(athlete: Athlete) {
        const ok = await confirmAction(
            'Remove from group?',
            `${athlete.displayName} will stop seeing this group's schedule. You can put them back from their page on Home.`,
            'Remove',
        );
        if (!ok || editId === null) return;
        try {
            setSaving(true);
            setError('');
            await removeFromGroup(athlete.id);
            setMembers(await getGroupAthletes(editId));
        } catch (e) {
            setError(errorMessage(e, 'Could not remove'));
        } finally {
            setSaving(false);
        }
    }

    async function deleteThis() {
        if (editId === null) return;
        const ok = await confirmAction('Delete group?', `"${name}" and its invite code will stop working.`);
        if (!ok) return;
        try {
            setSaving(true);
            setError('');
            await deleteGroup(editId);
            router.back();
        } catch (e) {
            setError(errorMessage(e, 'Could not delete'));   // e.g. athletes are still in it
        } finally {
            setSaving(false);
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <Stack.Screen options={{ title: editId === null ? 'New group' : 'Edit group' }} />
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                {loading ? <ThemedText>Loading…</ThemedText> : null}

                <ThemedTextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Name (e.g. Varsity Lifting)"
                    maxLength={100}
                />
                <ThemedTextInput
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Description"
                    maxLength={500}
                />

                <ThemedText type="subtitle">Active schedule</ThemedText>
                <ThemedText style={styles.hint}>Athletes in this group follow this schedule every week.</ThemedText>
                <ThemedView style={styles.choices}>
                    <Pressable
                        style={[styles.chip, scheduleId === null && styles.chipSelected]}
                        onPress={() => setScheduleId(null)}>
                        <ThemedText>None</ThemedText>
                    </Pressable>
                    {schedules.map((schedule) => (
                        <Pressable
                            key={schedule.id}
                            style={[styles.chip, scheduleId === schedule.id && styles.chipSelected]}
                            onPress={() => setScheduleId(schedule.id)}>
                            <ThemedText>{schedule.name}</ThemedText>
                        </Pressable>
                    ))}
                </ThemedView>

                <Pressable style={[styles.button, saving && styles.busy]} onPress={save} disabled={saving || loading}>
                    <ThemedText>{saving ? 'Saving…' : 'Save'}</ThemedText>
                </Pressable>

                {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

                {editId !== null ? (
                    <>
                        <ThemedText type="subtitle">Athletes ({members.length})</ThemedText>
                        {members.length === 0 && !loading ? (
                            <ThemedText style={styles.hint}>Nobody has joined yet. Share the invite code from the Groups list.</ThemedText>
                        ) : null}
                        {members.map((athlete) => (
                            <ThemedView key={athlete.id} style={styles.memberRow}>
                                <ThemedView style={styles.grow}>
                                    <ThemedText>{athlete.displayName}</ThemedText>
                                    <ThemedText style={styles.hint}>{athlete.email}</ThemedText>
                                </ThemedView>
                                <Pressable style={styles.removeButton} onPress={() => removeMember(athlete)} disabled={saving}>
                                    <ThemedText>Remove</ThemedText>
                                </Pressable>
                            </ThemedView>
                        ))}

                        <ThemedText type="subtitle">Attendance</ThemedText>
                        <ThemedView style={styles.dayPicker}>
                            <Pressable style={styles.smallButton} onPress={() => shiftDay(-1)}>
                                <ThemedText>‹</ThemedText>
                            </Pressable>
                            <ThemedText style={styles.dayText}>
                                {toIsoDate(day) === toIsoDate(new Date()) ? 'Today, ' : ''}
                                {formatIsoDate(toIsoDate(day))}
                            </ThemedText>
                            <Pressable style={styles.smallButton} onPress={() => shiftDay(1)}>
                                <ThemedText>›</ThemedText>
                            </Pressable>
                        </ThemedView>
                        {attendance === null ? <ThemedText style={styles.hint}>Loading…</ThemedText> : null}
                        {attendance?.length === 0 ? <ThemedText style={styles.hint}>No athletes in this group.</ThemedText> : null}
                        {attendance?.map((row) => (
                            <ThemedView key={row.athleteId} style={styles.memberRow}>
                                <ThemedText style={styles.grow}>{row.displayName}</ThemedText>
                                <ThemedText style={row.completedRoutine ? styles.doneText : styles.hint}>
                                    {row.completedRoutine ? `✓ ${row.completedRoutine.name}` : 'Not logged'}
                                </ThemedText>
                            </ThemedView>
                        ))}

                        <ThemedText type="subtitle">Invite code</ThemedText>
                        <ThemedText selectable style={styles.code}>{inviteCode}</ThemedText>
                        <Pressable style={[styles.outlineButton, saving && styles.busy]} onPress={newInviteCode} disabled={saving}>
                            <ThemedText>Make a new invite code</ThemedText>
                        </Pressable>
                    </>
                ) : null}

                {editId !== null ? (
                    <Pressable style={[styles.deleteButton, saving && styles.busy]} onPress={deleteThis} disabled={saving || loading}>
                        <ThemedText>Delete group</ThemedText>
                    </Pressable>
                ) : null}
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    container: { flexGrow: 1, padding: 16, paddingTop: FormTop, paddingBottom: 60, gap: 12 },
    hint: { opacity: 0.6 },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { borderWidth: 1, borderColor: 'gray', borderRadius: 8, padding: 10 },
    chipSelected: { backgroundColor: '#3b82f6' },
    button: { backgroundColor: '#3b82f6', padding: 14, borderRadius: 8, alignItems: 'center' },
    deleteButton: { backgroundColor: '#ef4444', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 24 },
    busy: { opacity: 0.6 },
    error: { color: '#ef4444' },
    memberRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderWidth: 1, borderColor: 'gray', borderRadius: 8 },
    grow: { flex: 1 },
    dayPicker: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    dayText: { flex: 1, textAlign: 'center' },
    smallButton: { paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: 'gray', borderRadius: 6 },
    doneText: { color: '#22c55e' },
    code: { fontFamily: 'Courier', fontSize: 13 },
    outlineButton: { padding: 10, borderWidth: 1, borderColor: '#3b82f6', borderRadius: 8, alignItems: 'center' },
    removeButton: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: '#ef4444', borderRadius: 6 },
});
