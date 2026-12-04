import { request } from '@/lib/api';
import { LoginRequest, RegisterAthleteRequest, RegisterCoachRequest, TokenResponse, User } from '@/lib/types';

export async function login(email: string, password: string): Promise<TokenResponse> {
    const body: LoginRequest = { email, password };
    return request<TokenResponse>('/api/auth/login', { method: 'POST', body });
}

// Creates a coach account. Log in afterwards to get a token.
export async function registerCoach(body: RegisterCoachRequest): Promise<void> {
    await request<unknown>('/api/auth/coach/register', { method: 'POST', body });
}

// Creates an athlete account in the group that owns the invite code.
export async function registerAthlete(body: RegisterAthleteRequest): Promise<void> {
    await request<unknown>('/api/auth/athlete/register', { method: 'POST', body });
}

// Who is logged in: name, email, and COACH or ATHLETE.
export async function getMe(): Promise<User> {
    return request<User>('/api/auth/me');
}

// Changes the logged-in user's password. A wrong current password comes back as an error message.
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await request<unknown>('/api/auth/me/password', { method: 'PUT', body: { currentPassword, newPassword } });
}
