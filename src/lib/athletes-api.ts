import { request } from '@/lib/api';
import { Athlete, CompletedExercise, ExerciseProgress } from '@/lib/types';

// Every athlete who signed up with one of this coach's invite codes.
export async function getAthletes(): Promise<Athlete[]> {
    return request<Athlete[]>('/api/coach/athletes');
}

// Just the athletes in one group.
export async function getGroupAthletes(groupId: number): Promise<Athlete[]> {
    return request<Athlete[]>(`/api/coach/athletes/${groupId}`);
}

// Takes an athlete out of their group. They stay your athlete but lose their schedule. The
// backend has no "add back" yet, so this can't be undone from the app.
export async function removeFromGroup(athleteId: number): Promise<void> {
    await request<unknown>(`/api/coach/athletes/${athleteId}/group`, { method: 'DELETE' });
}

// Per-session averages for one exercise, oldest first. Matched by exercise NAME.
export async function getProgress(athleteId: number, exerciseName: string): Promise<ExerciseProgress[]> {
    return request<ExerciseProgress[]>(
        `/api/coach/athletes/${athleteId}/progress/${encodeURIComponent(exerciseName)}`,
    );
}

// Every set logged for one exercise, one entry per session, in the same order as getProgress.
export async function getCompletedSets(athleteId: number, exerciseName: string): Promise<CompletedExercise[]> {
    return request<CompletedExercise[]>(
        `/api/coach/athletes/${athleteId}/completed/${encodeURIComponent(exerciseName)}`,
    );
}
