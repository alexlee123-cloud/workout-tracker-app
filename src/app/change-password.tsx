import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedTextInput } from '@/components/themed-text-input';
import { ThemedView } from '@/components/themed-view';
import { FormTop } from '@/constants/theme';
import { errorMessage } from '@/lib/api';
import { changePassword } from '@/lib/auth-api';

// Change password, for coaches (link on Home) and athletes (link on Account).
export default function ChangePasswordScreen() {
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');
    const [again, setAgain] = useState('');
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);
    const [saving, setSaving] = useState(false);

    async function save() {
        const problem =
            (current === '' ? 'Enter your current password.' : '') ||
            (next.length < 8 || next.length > 128 ? 'New password must be 8 to 128 characters.' : '') ||
            (next !== again ? "The new passwords don't match." : '');
        if (problem) {
            setError(problem);
            return;
        }
        try {
            setSaving(true);
            setError('');
            await changePassword(current, next);
            setDone(true);
        } catch (e) {
            setError(errorMessage(e, 'Could not change password'));   // e.g. "Current password is incorrect"
        } finally {
            setSaving(false);
        }
    }

    return (
        <ThemedView style={styles.screen}>
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
                {done ? (
                    <>
                        <ThemedText type="subtitle" style={styles.ok}>✓ Password changed</ThemedText>
                        <Pressable style={styles.button} onPress={() => router.back()}>
                            <ThemedText>Done</ThemedText>
                        </Pressable>
                    </>
                ) : (
                    <>
                        <ThemedTextInput value={current} onChangeText={setCurrent} placeholder="Current password" secureTextEntry autoCapitalize="none" />
                        <ThemedTextInput value={next} onChangeText={setNext} placeholder="New password (8+ characters)" secureTextEntry autoCapitalize="none" />
                        <ThemedTextInput value={again} onChangeText={setAgain} placeholder="New password again" secureTextEntry autoCapitalize="none" />
                        <Pressable style={[styles.button, saving && styles.busy]} onPress={save} disabled={saving}>
                            <ThemedText>{saving ? 'Saving…' : 'Change password'}</ThemedText>
                        </Pressable>
                        {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
                    </>
                )}
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    container: { flexGrow: 1, padding: 24, paddingTop: FormTop, gap: 12 },
    button: { backgroundColor: '#3b82f6', padding: 14, borderRadius: 8, alignItems: 'center' },
    busy: { opacity: 0.6 },
    error: { color: '#ef4444' },
    ok: { color: '#22c55e' },
});
