import { request } from '@/lib/api';
import { Athlete, CompletedExercise, CompletedRoutine, ExerciseProgress } from '@/lib/types';

// Every athlete who signed up with one of this coach's invite codes.
export async function getAthletes(): Promise<Athlete[]> {
    return request<Athlete[]>('/api/coach/athletes');
}

// Just the athletes in one group.
export async function getGroupAthletes(groupId: number): Promise<Athlete[]> {
    return request<Athlete[]>(`/api/coach/athletes/${groupId}`);
}

// Takes an athlete out of their group. They stay your athlete but lose their schedule
// until you put them in a group again (assignToGroup).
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

// Puts an athlete into one of your groups (also moves them from their current group).
export async function assignToGroup(athleteId: number, groupId: number): Promise<Athlete> {
    return request<Athlete>(`/api/coach/athletes/${athleteId}/group/${groupId}`, { method: 'PUT' });
}

// The names of every exercise this athlete has logged at least once.
export async function getLoggedExercises(athleteId: number): Promise<string[]> {
    return request<string[]>(`/api/coach/athletes/${athleteId}/logged-exercises`);
}

// Every workout the athlete logged, newest first, with planned vs. done sets.
export async function getAthleteWorkouts(athleteId: number): Promise<CompletedRoutine[]> {
    return request<CompletedRoutine[]>(`/api/coach/athletes/${athleteId}/completed-routines`);
}

// Deletes one logged workout (e.g. logged by mistake).
export async function deleteAthleteWorkout(athleteId: number, completedRoutineId: number): Promise<void> {
    await request<unknown>(`/api/coach/athletes/${athleteId}/completed-routines/${completedRoutineId}`, { method: 'DELETE' });
}
