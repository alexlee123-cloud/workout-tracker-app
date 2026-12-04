// src/lib/api.ts
// The ONE place the app talks to the backend server.
// Every screen calls small functions (like getExercises) that use `request` below,
// so the server address, login token, and error handling live in just this file.

import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { ProblemDetail } from '@/lib/types';

// ---------- Settings ----------

// Where the backend runs. A phone can't use "localhost" (that would mean the phone
// itself), so we need the Mac's Wi-Fi address, which changes from network to network.
// Expo already knows it: the QR code points the phone at your Mac (e.g. "192.168.1.116:8081").
// We take that address and swap Expo's port (8081) for the backend's (8080).
// When the app is hosted on a real server later, set FIXED_SERVER_URL instead.
// In a web browser, the page itself was loaded from the Mac, so use the page's own host name.
const FIXED_SERVER_URL: string | null = null;
const macAddress =
    Platform.OS === 'web' && typeof window !== 'undefined'
        ? window.location.hostname
        : Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
export const API_BASE_URL = FIXED_SERVER_URL ?? `http://${macAddress}:8080`;

// true  = screens get fake data, no server needed (what we use until goal 8)
// false = talk to the real server
export const USE_FAKE_DATA = false;

// ---------- Login token ----------

// After logging in, the server gives us a token. We keep it here and attach it
// to every request so the server knows who we are. (Goal 8 will also save it
// on the phone so you stay logged in after closing the app.)
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
    authToken = token;
}

// Called when the server says our token has expired, so the app can log out
// and show the login screen again. auth.tsx fills this in.
let onUnauthorized: (() => void) | null = null;

export function setOnUnauthorized(callback: (() => void) | null) {
    onUnauthorized = callback;
}

// ---------- Errors ----------

// A readable error the screens can show. `message` is the server's "detail" text;
// `fieldErrors` says which form field was wrong, e.g. { name: "must not be blank" }.
export class ApiError extends Error {
    status: number;
    fieldErrors: Record<string, string>;

    constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
        super(message);
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

// ---------- The request function ----------

type RequestOptions = {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';   // GET if left out
    body?: unknown;                               // turned into JSON for you
    headers?: Record<string, string>;             // extra headers, if an endpoint needs one
};

// Calls the server and returns its JSON reply, typed as T.
// Example: request<Exercise[]>('/api/coach/exercises')
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json', ...options.headers };
    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    // Give up after 10 seconds, so a wrong address shows an error instead of hanging forever.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    let response: Response;
    try {
        response = await fetch(API_BASE_URL + path, {
            method: options.method ?? 'GET',
            headers,
            body: options.body === undefined ? undefined : JSON.stringify(options.body),
            signal: controller.signal,
        });
    } catch {
        clearTimeout(timer);
        // No reply at all: server not running, wrong address, or no Wi-Fi.
        // In a browser this is also what a CORS block looks like (see the README note on CORS_ALLOWED_ORIGINS).
        throw new ApiError(
            0,
            Platform.OS === 'web'
                ? "Can't reach the server. Is it running with CORS_ALLOWED_ORIGINS set to this page's address?"
                : "Can't reach the server. Is it running, and is the address right?",
        );
    }
    clearTimeout(timer);

    // Some replies have no body (e.g. 204 No Content).
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
        const problem = data as Partial<ProblemDetail> | null;
        // 401 means "not allowed". If we sent a token, it has expired (tokens last 7 days).
        // If we didn't (like on the login screen), the email or password was wrong.
        if (response.status === 401) {
            if (authToken) {
                onUnauthorized?.();   // logged in, but the token expired: log out
                throw new ApiError(401, 'Your login has expired. Please log in again.');
            }
            throw new ApiError(401, problem?.detail ?? 'Wrong email or password.');
        }
        // If the server says which fields were wrong, show those, e.g.
        // "name: must not be blank". Otherwise show its general message.
        const fieldErrors = problem?.errors ?? {};
        const fieldText = Object.entries(fieldErrors)
            .map(([field, message]) => `${field}: ${message}`)
            .join('\n');
        throw new ApiError(
            response.status,
            fieldText || problem?.detail || `Something went wrong (error ${response.status}).`,
            fieldErrors,
        );
    }

    return data as T;
}

// Pretend network delay for fake mode, so loading spinners are visible while testing.
export function fakeDelay(ms = 400): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// Turns anything thrown into text a screen can show.
export function errorMessage(e: unknown, fallback: string): string {
    return e instanceof Error && e.message ? e.message : fallback;
}
