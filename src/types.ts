export type Language = 'en' | 'ar';
export type ThemeMode = 'light' | 'dark';
export type AppTab = 'today' | 'workout' | 'food' | 'progress' | 'chat' | 'users';
export type ClientStatus = 'active' | 'paused' | 'onboarding';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const LIMITS = {
  NAME_MAX: 80,
  TITLE_MAX: 100,
  NOTE_MAX: 500,
  EXERCISE_NOTE_MAX: 400,
  MESSAGE_MAX: 1000,
  EMAIL_MAX: 120,
  PHONE_MAX: 40,
  GOAL_MAX: 200,
  TEMPO_MAX: 20,
  URL_MAX: 500,
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  DATE_REGEX: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
} as const;

export interface ClientProfile {
  id: string;
  ownerUid: string;
  coachUid: string;
  displayName: string;
  programTitle: string;
  programTitleAr?: string;
  programSubtitle: string;
  programSubtitleAr?: string;
  status: ClientStatus;
  streakDays: number;
  checkInDay: string;
  waterTargetLiters: number;
  stepsTarget: number;
  caloriesTarget: number;
  coachNote: string;
  coachNoteAr?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClientPrivateInfo {
  email: string;
  phone?: string;
  startingWeightKg: number;
  currentWeightKg: number;
  goalSummary?: string;
  updatedAt?: unknown;
}

export interface DailyLog {
  dateKey: string;
  waterLiters: number;
  steps: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  updatedAt?: unknown;
}

export interface ExerciseSet {
  setNumber: number;
  prev: string;
  kg: string;
  reps: string;
  completed: boolean;
}

export interface ExerciseItem {
  id: string;
  order: number;
  workoutTitle: string;
  name: string;
  nameAr?: string;
  tempo: string;
  restSeconds: number;
  coachNote: string;
  coachNoteAr?: string;
  videoUrl?: string;
  formVideoNote?: string;
  sets: ExerciseSet[];
  updatedAt?: unknown;
}

export interface MealEntry {
  id: string;
  dateKey: string;
  mealType: MealType;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt?: unknown;
}

export interface ProgressCheckin {
  id: string;
  weekLabel: string;
  weightKg: number;
  waistCm: number;
  notes: string;
  weightDeltaKg?: number;
  durationWeeks?: number;
  createdAt?: unknown;
}

export interface CoachMessage {
  id: string;
  senderUid: string;
  senderRole: 'client' | 'coach';
  senderName: string;
  text: string;
  createdAt?: unknown;
}
