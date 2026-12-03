import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { errorMessage } from '@/lib/api';
import { confirmAction } from '@/lib/confirm';
import { createGroup, deleteGroup, getGroup, updateGroup } from '@/lib/groups-api';
import { getSchedules } from '@/lib/schedules-api';
import { Schedule } from '@/lib/types';
import { checkText } from '@/lib/validate';

// Create an athlete group: a name, a description, and (optionally) its weekly schedule.
// The server makes the invite code; it shows on the Groups list after saving.
// Opened with ?id=1 it edits group 1: change its active schedule, rename it, or delete it.
export default function CreateGroupScreen() {
    const params = useLocalSearchParams<{ id?: string }>();
    const editId = params.id ? Number(params.id) : null;

    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [schedules, setSchedules] = useState<Schedule[]>([]);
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
            }));
        }
        Promise.all(loads)
            .catch((e) => setError(errorMessage(e, 'Could not load')))
            .finally(() => setLoading(false));
    }, [editId]);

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
    container: { flexGrow: 1, padding: 16, paddingTop: 130, paddingBottom: 60, gap: 12 },
    hint: { opacity: 0.6 },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { borderWidth: 1, borderColor: 'gray', borderRadius: 8, padding: 10 },
    chipSelected: { backgroundColor: '#3b82f6' },
    button: { backgroundColor: '#3b82f6', padding: 14, borderRadius: 8, alignItems: 'center' },
    deleteButton: { backgroundColor: '#ef4444', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 24 },
    busy: { opacity: 0.6 },
    error: { color: '#ef4444' },
});
