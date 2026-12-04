import { request } from '@/lib/api';
import { AthleteGroup, AthleteGroupRequest, GroupAttendance } from '@/lib/types';

// Gets the coach's athlete groups (each has an invite code).
export async function getGroups(): Promise<AthleteGroup[]> {
    return request<AthleteGroup[]>('/api/coach/athlete-groups');
}

// Gets one group by its id.
export async function getGroup(id: number): Promise<AthleteGroup> {
    return request<AthleteGroup>(`/api/coach/athlete-groups/${id}`);
}

// Creates a group. scheduleId is optional (pick a schedule later).
export async function createGroup(group: AthleteGroupRequest): Promise<AthleteGroup> {
    return request<AthleteGroup>('/api/coach/athlete-groups', { method: 'POST', body: group });
}

// Replaces the group's name, description, and active schedule.
// scheduleId: null takes the schedule off the group (athletes then see "no schedule yet").
export async function updateGroup(id: number, group: AthleteGroupRequest): Promise<AthleteGroup> {
    return request<AthleteGroup>(`/api/coach/athlete-groups/${id}`, { method: 'PUT', body: group });
}

// Refused (409) while athletes are still in the group.
export async function deleteGroup(id: number): Promise<void> {
    await request<unknown>(`/api/coach/athlete-groups/${id}`, { method: 'DELETE' });
}

// Makes a new invite code. The old one stops working (people already in the group stay).
export async function regenerateInviteCode(id: number): Promise<AthleteGroup> {
    return request<AthleteGroup>(`/api/coach/athlete-groups/${id}/invite-code`, { method: 'POST' });
}

// Who in the group logged a workout on one day. date is "YYYY-MM-DD".
export async function getAttendance(id: number, date: string): Promise<GroupAttendance[]> {
    return request<GroupAttendance[]>(`/api/coach/athlete-groups/${id}/attendance?date=${date}`);
}
