import { errorMessage, request } from '@/lib/api';
import { AthleteGroup, CompletedRoutine, CompletedRoutineRequest, DayOfWeek, Routine, Schedule } from '@/lib/types';
import { DAYS } from '@/lib/days';

// The athlete's group schedule (the whole week).
export async function getMySchedule(): Promise<Schedule> {
    return request<Schedule>('/api/athlete/schedule');
}

// The routine for one weekday. Fails (with a message) on a rest day.
export async function getRoutineForDay(day: DayOfWeek): Promise<Routine> {
    return request<Routine>(`/api/athlete/routines/${day}`);
}

// Today's weekday, spelled the way the server wants ("MONDAY", ...).
export function today(): DayOfWeek {
    // getDay(): 0 = Sunday, 1 = Monday, ... 6 = Saturday
    const index = (new Date().getDay() + 6) % 7;   // shift so Monday = 0
    return DAYS[index];
}

// The phone's time zone, like "America/Chicago", so the server knows what "today" is.
function timeZone(): string {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Chicago';
    } catch {
        return 'America/Chicago';
    }
}

// Logs today's workout. The server allows one per day.
export async function completeRoutine(body: CompletedRoutineRequest): Promise<CompletedRoutine> {
    return request<CompletedRoutine>('/api/athlete/routines/complete', {
        method: 'POST',
        body,
        headers: { 'X-Time-Zone': timeZone() },
    });
}

// Turns the server's "nothing today" errors into friendlier words.
export function friendlyLoadError(e: unknown): string {
    const text = errorMessage(e, 'Could not load today');
    if (/no active schedule/i.test(text)) {
        return "You're not on a schedule yet. Ask your coach to give your group a schedule.";
    }
    if (/not running on/i.test(text)) {
        return "Your group's schedule isn't running today (it has start/end dates).";
    }
    if (/no routine for the given day/i.test(text)) {
        return 'Rest day. Nothing scheduled today, so recover well!';
    }
    return text;
}

// Every workout I logged, newest first.
export async function getMyWorkouts(): Promise<CompletedRoutine[]> {
    return request<CompletedRoutine[]>('/api/athlete/completed-routines');
}

// Deletes one of my logged workouts. Deleting today's frees the day so I can log it again.
export async function deleteMyWorkout(id: number): Promise<void> {
    await request<unknown>(`/api/athlete/completed-routines/${id}`, { method: 'DELETE' });
}

// Joins (or switches to) another of my coach's groups with its invite code.
export async function joinGroup(inviteCode: string): Promise<AthleteGroup> {
    return request<AthleteGroup>('/api/athlete/group/join', { method: 'POST', body: { inviteCode } });
}
