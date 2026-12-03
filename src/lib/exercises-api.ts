import { request, USE_FAKE_DATA, fakeDelay } from '@/lib/api';
import { FAKE_EXERCISES } from '@/lib/fake-data';
import { Exercise, ExerciseRequest } from '@/lib/types';

// Gets the coach's exercise library.
export async function getExercises(): Promise<Exercise[]> {
    if (USE_FAKE_DATA) {
        await fakeDelay();      // pretend to wait for the network
        return FAKE_EXERCISES;
    }
    return request<Exercise[]>('/api/coach/exercises');
}

// Gets one exercise by its id (used by the edit screen).
export async function getExercise(id: number): Promise<Exercise> {
    return request<Exercise>(`/api/coach/exercises/${id}`);
}

export async function createExercise(exercise: ExerciseRequest): Promise<Exercise> {
    return request<Exercise>('/api/coach/exercises', { method: 'POST', body: exercise });
}

// PUT replaces the whole exercise (name, type, and every set) with what we send.
export async function updateExercise(id: number, exercise: ExerciseRequest): Promise<Exercise> {
    return request<Exercise>(`/api/coach/exercises/${id}`, { method: 'PUT', body: exercise });
}

// The server refuses (409) if a routine still uses this exercise, and says which one.
export async function deleteExercise(id: number): Promise<void> {
    await request<unknown>(`/api/coach/exercises/${id}`, { method: 'DELETE' });
}
