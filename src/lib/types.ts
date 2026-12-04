export type UserType = 'COACH' | 'ATHLETE';

export type User = {
    id: number;
    email: string;
    displayName: string;
    userType: UserType;
};

export type ExerciseSet = {
    id: number;                  // Long id
    setNumber: number;           // int setNumber
    weight: number;              // BigDecimal weight   (always there; 0 if no weight)
    reps: number | null;         // Integer reps        (empty for distance/time exercises)
    distance: number | null;     // Integer distance    (feet; empty unless DISTANCE)
    timeSeconds: number | null;  // Integer timeSeconds (empty unless TIME)
    notes: string | null;        // String notes        (optional)
};

export type MeasureType = 'REPS' | 'DISTANCE' | 'TIME';

export type Exercise = {
    id: number;
    name: string;
    description: string;
    barbellExercise: boolean;
    measureType: MeasureType;
    sets: ExerciseSet[];         // List<ExerciseSet> becomes ExerciseSet[]
};

export type Routine = {
    id: number;
    name: string;
    description: string;
    exercises: Exercise[];       // in the order the athlete does them
};

// Java's DayOfWeek enum. The server spells days in capitals.
export type DayOfWeek =
    | 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY'
    | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export type Schedule = {
    id: number;
    name: string;
    description: string;
    startDate: string | null;    // optional "2026-12-01"; outside these dates the schedule isn't running
    endDate: string | null;
    // Java: Map<DayOfWeek, RoutineResponse>. A map is an object whose keys are days.
    // Partial<...> means "not every day has to be there" (a missing day = rest day).
    routinesByDay: Partial<Record<DayOfWeek, Routine>>;
};

export type AthleteGroup = {
    id: number;
    inviteCode: string;          // a UUID; athletes paste this to join
    name: string;
    description: string;
    activeSchedule: Schedule | null;   // null until the coach picks a schedule
};

// ---------- What the app SENDS (request bodies) ----------
// These use ids instead of whole objects: "routine #3" instead of the full routine.

export type LoginRequest = {
    email: string;
    password: string;
};

export type TokenResponse = {
    accessToken: string;         // the JWT you send back as "Authorization: Bearer ..."
};

// A new set has no id or setNumber yet; the server assigns them.
export type ExerciseSetRequest = Omit<ExerciseSet, 'id' | 'setNumber'>;

export type ExerciseRequest = {
    name: string;                // required, max 100 characters
    description: string;         // required, max 500 characters
    barbellExercise: boolean;
    measureType: MeasureType;
    sets: ExerciseSetRequest[];
};

export type RoutineRequest = {
    name: string;
    description: string;
    exerciseIds: number[];       // in order, no repeats
};

export type ScheduleRequest = {
    name: string;
    description: string;
    routineIdsByDay: Partial<Record<DayOfWeek, number>>;
    startDate?: string | null;   // PUT replaces everything, so send these back when editing
    endDate?: string | null;
};

export type AthleteGroupRequest = {
    name: string;
    description: string;
    scheduleId?: number | null;  // the ? means this field can be left out entirely
};

// ---------- Sign-up ----------

export type RegisterCoachRequest = {
    email: string;
    displayName: string;
    password: string;            // at least 8 characters
};

export type RegisterAthleteRequest = RegisterCoachRequest & {
    inviteCode: string;          // the group's code from the coach
};

// ---------- Athlete: logging a workout ----------
// What the athlete actually did. Sets are numbered by their order in the list.

export type CompletedSetRequest = {
    weight: number;
    reps: number | null;
    distance: number | null;
    timeSeconds: number | null;
};

export type CompletedExerciseRequest = {
    exerciseId: number;
    completedSets: CompletedSetRequest[];
};

export type CompletedRoutineRequest = {
    routineId: number;
    completedExercises: CompletedExerciseRequest[];
};

// One logged workout. completedOn is the athlete's own calendar day ("2026-12-04").
export type CompletedRoutine = {
    id: number;
    name: string;
    description: string;
    completedAt: string;         // a date-time like "2026-11-15T17:02:00Z"
    completedOn: string;
    exercises: CompletedExercise[];
};

// ---------- Errors ----------
// When something goes wrong the server sends a "ProblemDetail".
// Show `detail` to the user; `errors` maps a form field to its message.
export type ProblemDetail = {
    status: number;
    detail: string;
    errors?: Record<string, string>;
};

// ---------- Coach: athletes and their progress ----------

// One athlete the coach has. athleteGroup is null after the coach removes them from a group.
export type Athlete = {
    id: number;
    displayName: string;
    email: string;
    athleteGroup: AthleteGroup | null;
};

// One logged session of one exercise, averaged over its sets. Oldest session first.
export type ExerciseProgress = {
    exerciseName: string;
    exerciseDescription: string;
    barbellExercise: boolean;
    completedAt: string;                 // when the workout was logged, like "2026-12-01T17:02:00Z"
    measureType: MeasureType;
    averagedWeight: number | null;
    averagedReps: number | null;
    averagedDistance: number | null;
    averagedTimeSeconds: number | null;
};

// The sets an athlete actually did, for one exercise in one session. Same order as ExerciseProgress.
export type CompletedSet = {
    id: number;
    setNumber: number;
    weight: number | null;
    reps: number | null;
    distance: number | null;
    timeSeconds: number | null;
};

// What the coach had planned for one set when the athlete logged it.
export type PlannedSet = {
    setNumber: number;
    weight: number | null;
    reps: number | null;
    distance: number | null;
    timeSeconds: number | null;
};

export type CompletedExercise = {
    id: number;
    name: string;
    description: string;
    barbellExercise: boolean;
    measureType: MeasureType;
    sets: CompletedSet[];
    plannedSets: PlannedSet[];   // empty for workouts logged before the backend recorded plans
};

// One athlete in a group, and their workout log for the chosen day (null = not logged).
export type GroupAttendance = {
    athleteId: number;
    displayName: string;
    completedRoutine: CompletedRoutine | null;
};
