import { request } from '@/lib/api';
import { Schedule, ScheduleRequest } from '@/lib/types';

// Gets the coach's weekly schedules.
export async function getSchedules(): Promise<Schedule[]> {
    return request<Schedule[]>('/api/coach/schedules');
}

// Gets one schedule by its id.
export async function getSchedule(id: number): Promise<Schedule> {
    return request<Schedule>(`/api/coach/schedules/${id}`);
}

// Saves a new schedule: one routine id per weekday (leave a day out for rest).
export async function createSchedule(schedule: ScheduleRequest): Promise<Schedule> {
    return request<Schedule>('/api/coach/schedules', { method: 'POST', body: schedule });
}

// Replaces the schedule's name, description, and the routine on every day.
export async function updateSchedule(id: number, schedule: ScheduleRequest): Promise<Schedule> {
    return request<Schedule>(`/api/coach/schedules/${id}`, { method: 'PUT', body: schedule });
}

// Refused (409) while a group is using this schedule.
export async function deleteSchedule(id: number): Promise<void> {
    await request<unknown>(`/api/coach/schedules/${id}`, { method: 'DELETE' });
}
