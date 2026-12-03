import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { BOOTSTRAPPED_COACH_EMAIL, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ClientPrivateInfo,
  ClientProfile,
  ClientStatus,
  CoachMessage,
  DailyLog,
  ExerciseItem,
  ExerciseSet,
  LIMITS,
  MealEntry,
  MealType,
  ProgressCheckin,
} from '../types';

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.length > max ? s.slice(0, max) : s;
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function checkIsCoach(user: User): Promise<boolean> {
  if (user.email === BOOTSTRAPPED_COACH_EMAIL && user.emailVerified) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function grantCoachAdmin(uid: string, email: string): Promise<void> {
  const cleanUid = clampStr(uid, 128);
  if (!LIMITS.ID_REGEX.test(cleanUid)) {
    throw new Error('Invalid Firebase UID format.');
  }
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: clampStr(email, LIMITS.EMAIL_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function buildStarterExercises(): Array<Omit<ExerciseItem, 'id' | 'updatedAt'>> {
  return [
    {
      order: 1,
      workoutTitle: 'Upper Body: Push',
      name: 'Barbell Bench Press',
      nameAr: 'بنش برس بالبار',
      tempo: '3-1-1',
      restSeconds: 90,
      coachNote: 'Shoulder blades back and down. Stop one rep before failure.',
      coachNoteAr: 'اثبتي لوحي الكتف للخلف وللأسفل. توقفي قبل الفشل العضلي بعدة واحدة.',
      formVideoNote: '',
      sets: [
        { setNumber: 1, prev: '60×10', kg: '60', reps: '10', completed: true },
        { setNumber: 2, prev: '60×9', kg: '60', reps: '9', completed: true },
        { setNumber: 3, prev: '60×8', kg: '62.5', reps: '', completed: false },
        { setNumber: 4, prev: '—', kg: '', reps: '', completed: false },
      ],
    },
    {
      order: 2,
      workoutTitle: 'Upper Body: Push',
      name: 'Incline Dumbbell Press',
      nameAr: 'ضغط صدر مائل بالدمبل',
      tempo: '3-0-1',
      restSeconds: 90,
      coachNote: 'Keep elbows tucked at 45 degrees and control the bottom stretch.',
      coachNoteAr: 'حافظي على المرفقين بزاوية 45 درجة مع التحكم في النزول.',
      formVideoNote: '',
      sets: [
        { setNumber: 1, prev: '18×12', kg: '18', reps: '12', completed: false },
        { setNumber: 2, prev: '18×10', kg: '18', reps: '10', completed: false },
        { setNumber: 3, prev: '18×10', kg: '20', reps: '', completed: false },
      ],
    },
    {
      order: 3,
      workoutTitle: 'Upper Body: Push',
      name: 'Seated Overhead Shoulder Press',
      nameAr: 'ضغط أكتاف جالس بالدمبل',
      tempo: '2-1-1',
      restSeconds: 90,
      coachNote: 'Brace core lightly so lower back stays neutral against the bench.',
      coachNoteAr: 'شدي عضلات البطن للحفاظ على استقامة أسفل الظهر على البنش.',
      formVideoNote: '',
      sets: [
        { setNumber: 1, prev: '14×10', kg: '14', reps: '10', completed: false },
        { setNumber: 2, prev: '14×10', kg: '14', reps: '10', completed: false },
        { setNumber: 3, prev: '14×9', kg: '14', reps: '', completed: false },
      ],
    },
    {
      order: 4,
      workoutTitle: 'Upper Body: Push',
      name: 'Cable Lateral Raises',
      nameAr: 'رفرفة جانبي بالكابل',
      tempo: '2-1-2',
      restSeconds: 60,
      coachNote: 'Lead with your elbows up to shoulder height without shrugging.',
      coachNoteAr: 'ارفعي بالمرفقين لمستوى الكتف بدون رفع الترابيس.',
      formVideoNote: '',
      sets: [
        { setNumber: 1, prev: '7.5×15', kg: '7.5', reps: '15', completed: false },
        { setNumber: 2, prev: '7.5×15', kg: '7.5', reps: '15', completed: false },
        { setNumber: 3, prev: '7.5×14', kg: '7.5', reps: '', completed: false },
      ],
    },
    {
      order: 5,
      workoutTitle: 'Upper Body: Push',
      name: 'Rope Triceps Pushdown',
      nameAr: 'ترايسبس بالحبل على الكابل',
      tempo: '2-1-1',
      restSeconds: 60,
      coachNote: 'Pin elbows to your ribs and split the rope cleanly at full extension.',
      coachNoteAr: 'ثبتي المرفقين بجانب الجسم وافتحي الحبل عند الامتداد الكامل.',
      formVideoNote: '',
      sets: [
        { setNumber: 1, prev: '20×12', kg: '20', reps: '12', completed: false },
        { setNumber: 2, prev: '20×12', kg: '20', reps: '12', completed: false },
        { setNumber: 3, prev: '20×11', kg: '20', reps: '', completed: false },
      ],
    },
    {
      order: 6,
      workoutTitle: 'Upper Body: Push',
      name: 'Overhead Cable Extension',
      nameAr: 'تمديد ترايسبس علوي بالكابل',
      tempo: '3-1-1',
      restSeconds: 60,
      coachNote: 'Allow a full stretch behind the head on every slow eccentric rep.',
      coachNoteAr: 'اسمحي بإطالة كاملة خلف الرأس مع نزول بطيء في كل عدة.',
      formVideoNote: '',
      sets: [
        { setNumber: 1, prev: '17.5×12', kg: '17.5', reps: '12', completed: false },
        { setNumber: 2, prev: '17.5×12', kg: '17.5', reps: '12', completed: false },
        { setNumber: 3, prev: '17.5×11', kg: '17.5', reps: '', completed: false },
      ],
    },
  ];
}

export async function ensureStarterClientWorkspace(user: User): Promise<void> {
  const clientId = user.uid;
  const clientRef = doc(db, 'clients', clientId);
  try {
    const snap = await getDoc(clientRef);
    if (snap.exists()) return;

    const todayKey = getTodayDateKey();
    const displayName = clampStr(user.displayName || user.email?.split('@')[0] || 'Alex', LIMITS.NAME_MAX);
    const batch = writeBatch(db);

    batch.set(clientRef, {
      ownerUid: user.uid,
      coachUid: 'toqa-coach',
      displayName,
      programTitle: 'Upper Body: Push',
      programTitleAr: 'الجزء العلوي: دفع',
      programSubtitle: 'Week 4, Day 2',
      programSubtitleAr: 'الأسبوع ٤، اليوم ٢',
      status: 'onboarding',
      streakDays: 12,
      checkInDay: 'Fri',
      waterTargetLiters: 3,
      stepsTarget: 10000,
      caloriesTarget: 2000,
      coachNote: 'Great work on legs yesterday. Keep your rest to 90 seconds today and focus on slow reps.',
      coachNoteAr: 'أداء رائع في تمرين الأرجل بالأمس. حافظي على راحة 90 ثانية اليوم وركزي على البطء في التكرارات.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'clients', clientId, 'private', 'info'), {
      email: clampStr(user.email || '', LIMITS.EMAIL_MAX),
      phone: '',
      startingWeightKg: 76,
      currentWeightKg: 62,
      goalSummary: 'Lean strength & body recomposition',
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'clients', clientId, 'dailyLogs', todayKey), {
      dateKey: todayKey,
      waterLiters: 1.5,
      steps: 6420,
      calories: 1480,
      proteinGrams: 112,
      carbsGrams: 145,
      fatGrams: 48,
      updatedAt: serverTimestamp(),
    });

    const starterExercises = buildStarterExercises();
    starterExercises.forEach((ex, idx) => {
      batch.set(doc(db, 'clients', clientId, 'exercises', `ex_${idx + 1}`), {
        ...ex,
        updatedAt: serverTimestamp(),
      });
    });

    batch.set(doc(db, 'clients', clientId, 'meals', 'meal_1'), {
      dateKey: todayKey,
      mealType: 'breakfast',
      name: 'Greek Yogurt Berry Bowl & Oats',
      calories: 440,
      protein: 34,
      carbs: 52,
      fat: 10,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'clients', clientId, 'meals', 'meal_2'), {
      dateKey: todayKey,
      mealType: 'lunch',
      name: 'Grilled Chicken Quinoa Salad',
      calories: 620,
      protein: 52,
      carbs: 58,
      fat: 18,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'clients', clientId, 'meals', 'meal_3'), {
      dateKey: todayKey,
      mealType: 'snack',
      name: 'Whey Shake & Almonds',
      calories: 420,
      protein: 26,
      carbs: 35,
      fat: 20,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'clients', clientId, 'checkins', 'checkin_1'), {
      weekLabel: 'Week 12',
      weightKg: 62,
      waistCm: 71,
      notes: 'Energy is steady, bench press strength climbed consistently across 12 weeks.',
      weightDeltaKg: -14,
      durationWeeks: 12,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(db, 'clients', clientId, 'messages', 'msg_1'), {
      senderUid: user.uid,
      senderRole: 'client',
      senderName: displayName,
      text: 'Ready for today’s Upper Body Push session! Should I aim for 62.5 kg on set 3?',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `clients/${clientId}`);
  }
}

export async function createManagedClient(params: {
  coachUid: string;
  displayName: string;
  email: string;
  phone?: string;
  startingWeightKg: number;
  programTitle: string;
  programTitleAr?: string;
  programSubtitle: string;
  programSubtitleAr?: string;
  status: ClientStatus;
  checkInDay: string;
  waterTargetLiters: number;
  stepsTarget: number;
  caloriesTarget: number;
  coachNote: string;
  coachNoteAr?: string;
}): Promise<string> {
  const clientId = `client_${Date.now()}`;
  const todayKey = getTodayDateKey();
  const batch = writeBatch(db);

  try {
    batch.set(doc(db, 'clients', clientId), {
      ownerUid: '',
      coachUid: clampStr(params.coachUid, 128),
      displayName: clampStr(params.displayName, LIMITS.NAME_MAX, 'New Client'),
      programTitle: clampStr(params.programTitle, LIMITS.TITLE_MAX, 'Upper Body: Push'),
      programTitleAr: clampStr(params.programTitleAr, LIMITS.TITLE_MAX),
      programSubtitle: clampStr(params.programSubtitle, LIMITS.TITLE_MAX, 'Week 1, Day 1'),
      programSubtitleAr: clampStr(params.programSubtitleAr, LIMITS.TITLE_MAX),
      status: params.status,
      streakDays: 0,
      checkInDay: clampStr(params.checkInDay, 20, 'Fri'),
      waterTargetLiters: clampNum(params.waterTargetLiters, 0.5, 15),
      stepsTarget: clampNum(params.stepsTarget, 500, 100000),
      caloriesTarget: clampNum(params.caloriesTarget, 800, 10000),
      coachNote: clampStr(params.coachNote, LIMITS.NOTE_MAX),
      coachNoteAr: clampStr(params.coachNoteAr, LIMITS.NOTE_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'clients', clientId, 'private', 'info'), {
      email: clampStr(params.email, LIMITS.EMAIL_MAX),
      phone: clampStr(params.phone, LIMITS.PHONE_MAX),
      startingWeightKg: clampNum(params.startingWeightKg, 20, 400),
      currentWeightKg: clampNum(params.startingWeightKg, 20, 400),
      goalSummary: 'Personalized coaching plan',
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'clients', clientId, 'dailyLogs', todayKey), {
      dateKey: todayKey,
      waterLiters: 0,
      steps: 0,
      calories: 0,
      proteinGrams: 0,
      carbsGrams: 0,
      fatGrams: 0,
      updatedAt: serverTimestamp(),
    });

    buildStarterExercises().forEach((ex, idx) => {
      batch.set(doc(db, 'clients', clientId, 'exercises', `ex_${idx + 1}`), {
        ...ex,
        workoutTitle: clampStr(params.programTitle, LIMITS.TITLE_MAX, 'Upper Body: Push'),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
    return clientId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `clients/${clientId}`);
  }
}

export async function updateClientProfile(
  clientId: string,
  updates: Partial<Omit<ClientProfile, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `clients/${clientId}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) clean.displayName = clampStr(updates.displayName, LIMITS.NAME_MAX);
    if (updates.programTitle !== undefined) clean.programTitle = clampStr(updates.programTitle, LIMITS.TITLE_MAX);
    if (updates.programTitleAr !== undefined) clean.programTitleAr = clampStr(updates.programTitleAr, LIMITS.TITLE_MAX);
    if (updates.programSubtitle !== undefined) clean.programSubtitle = clampStr(updates.programSubtitle, LIMITS.TITLE_MAX);
    if (updates.programSubtitleAr !== undefined) clean.programSubtitleAr = clampStr(updates.programSubtitleAr, LIMITS.TITLE_MAX);
    if (updates.status !== undefined) clean.status = updates.status;
    if (updates.streakDays !== undefined) clean.streakDays = clampNum(updates.streakDays, 0, 5000);
    if (updates.checkInDay !== undefined) clean.checkInDay = clampStr(updates.checkInDay, 20);
    if (updates.waterTargetLiters !== undefined) clean.waterTargetLiters = clampNum(updates.waterTargetLiters, 0.5, 15);
    if (updates.stepsTarget !== undefined) clean.stepsTarget = clampNum(updates.stepsTarget, 500, 100000);
    if (updates.caloriesTarget !== undefined) clean.caloriesTarget = clampNum(updates.caloriesTarget, 800, 10000);
    if (updates.coachNote !== undefined) clean.coachNote = clampStr(updates.coachNote, LIMITS.NOTE_MAX);
    if (updates.coachNoteAr !== undefined) clean.coachNoteAr = clampStr(updates.coachNoteAr, LIMITS.NOTE_MAX);

    await updateDoc(doc(db, 'clients', clientId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteManagedClient(clientId: string): Promise<void> {
  const path = `clients/${clientId}`;
  try {
    await deleteDoc(doc(db, 'clients', clientId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getClientPrivateInfo(clientId: string): Promise<ClientPrivateInfo | null> {
  const path = `clients/${clientId}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'clients', clientId, 'private', 'info'));
    return snap.exists() ? (snap.data() as ClientPrivateInfo) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeAllClients(
  onData: (clients: ClientProfile[]) => void
) {
  const path = 'clients';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ClientProfile)));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeSingleClient(
  clientId: string,
  onData: (client: ClientProfile | null) => void
) {
  const path = `clients/${clientId}`;
  return onSnapshot(
    doc(db, 'clients', clientId),
    (snap) => {
      onData(snap.exists() ? ({ id: snap.id, ...snap.data() } as ClientProfile) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeDailyLog(
  clientId: string,
  dateKey: string,
  onData: (log: DailyLog) => void
) {
  const path = `clients/${clientId}/dailyLogs/${dateKey}`;
  return onSnapshot(
    doc(db, 'clients', clientId, 'dailyLogs', dateKey),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as DailyLog);
      } else {
        onData({
          dateKey,
          waterLiters: 0,
          steps: 0,
          calories: 0,
          proteinGrams: 0,
          carbsGrams: 0,
          fatGrams: 0,
        });
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function upsertDailyLog(
  clientId: string,
  dateKey: string,
  log: Omit<DailyLog, 'dateKey' | 'updatedAt'>
): Promise<void> {
  const path = `clients/${clientId}/dailyLogs/${dateKey}`;
  try {
    await setDoc(doc(db, 'clients', clientId, 'dailyLogs', dateKey), {
      dateKey,
      waterLiters: clampNum(Number(log.waterLiters.toFixed(2)), 0, 20),
      steps: clampNum(Math.round(log.steps), 0, 200000),
      calories: clampNum(Math.round(log.calories), 0, 20000),
      proteinGrams: clampNum(Math.round(log.proteinGrams), 0, 1000),
      carbsGrams: clampNum(Math.round(log.carbsGrams), 0, 2000),
      fatGrams: clampNum(Math.round(log.fatGrams), 0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeExercises(
  clientId: string,
  onData: (items: ExerciseItem[]) => void
) {
  const path = `clients/${clientId}/exercises`;
  const q = query(collection(db, 'clients', clientId, 'exercises'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ExerciseItem)));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateExerciseSets(
  clientId: string,
  exerciseId: string,
  sets: ExerciseSet[],
  formVideoNote?: string
): Promise<void> {
  const path = `clients/${clientId}/exercises/${exerciseId}`;
  try {
    const cleanSets = sets.slice(0, 12).map((s, idx) => ({
      setNumber: idx + 1,
      prev: clampStr(s.prev, 30, '—'),
      kg: clampStr(s.kg, 15),
      reps: clampStr(s.reps, 15),
      completed: Boolean(s.completed),
    }));
    const payload: Record<string, unknown> = {
      sets: cleanSets,
      updatedAt: serverTimestamp(),
    };
    if (formVideoNote !== undefined) {
      payload.formVideoNote = clampStr(formVideoNote, LIMITS.GOAL_MAX);
    }
    await updateDoc(doc(db, 'clients', clientId, 'exercises', exerciseId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addCoachExercise(
  clientId: string,
  exercise: {
    order: number;
    workoutTitle: string;
    name: string;
    nameAr: string;
    tempo: string;
    restSeconds: number;
    coachNote: string;
    coachNoteAr: string;
    videoUrl?: string;
    setCount: number;
  }
): Promise<void> {
  const path = `clients/${clientId}/exercises`;
  try {
    const sets: ExerciseSet[] = Array.from({ length: clampNum(exercise.setCount, 1, 12) }, (_, i) => ({
      setNumber: i + 1,
      prev: '—',
      kg: '',
      reps: '',
      completed: false,
    }));
    await addDoc(collection(db, 'clients', clientId, 'exercises'), {
      order: clampNum(exercise.order, 1, 30),
      workoutTitle: clampStr(exercise.workoutTitle, LIMITS.TITLE_MAX, 'Custom Workout'),
      name: clampStr(exercise.name, LIMITS.TITLE_MAX),
      nameAr: clampStr(exercise.nameAr, LIMITS.TITLE_MAX),
      tempo: clampStr(exercise.tempo, LIMITS.TEMPO_MAX, '3-1-1'),
      restSeconds: clampNum(exercise.restSeconds, 10, 600),
      coachNote: clampStr(exercise.coachNote, LIMITS.EXERCISE_NOTE_MAX),
      coachNoteAr: clampStr(exercise.coachNoteAr, LIMITS.EXERCISE_NOTE_MAX),
      videoUrl: clampStr(exercise.videoUrl, LIMITS.URL_MAX),
      formVideoNote: '',
      sets,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCoachExercise(
  clientId: string,
  exerciseId: string,
  updates: {
    order: number;
    workoutTitle: string;
    name: string;
    nameAr: string;
    tempo: string;
    restSeconds: number;
    coachNote: string;
    coachNoteAr: string;
    videoUrl?: string;
    sets: ExerciseSet[];
  }
): Promise<void> {
  const path = `clients/${clientId}/exercises/${exerciseId}`;
  try {
    const cleanSets = updates.sets.slice(0, 12).map((s, idx) => ({
      setNumber: idx + 1,
      prev: clampStr(s.prev, 30, '—'),
      kg: clampStr(s.kg, 15),
      reps: clampStr(s.reps, 15),
      completed: Boolean(s.completed),
    }));
    await updateDoc(doc(db, 'clients', clientId, 'exercises', exerciseId), {
      order: clampNum(updates.order, 1, 30),
      workoutTitle: clampStr(updates.workoutTitle, LIMITS.TITLE_MAX, 'Custom Workout'),
      name: clampStr(updates.name, LIMITS.TITLE_MAX),
      nameAr: clampStr(updates.nameAr, LIMITS.TITLE_MAX),
      tempo: clampStr(updates.tempo, LIMITS.TEMPO_MAX, '3-1-1'),
      restSeconds: clampNum(updates.restSeconds, 10, 600),
      coachNote: clampStr(updates.coachNote, LIMITS.EXERCISE_NOTE_MAX),
      coachNoteAr: clampStr(updates.coachNoteAr, LIMITS.EXERCISE_NOTE_MAX),
      videoUrl: clampStr(updates.videoUrl, LIMITS.URL_MAX),
      sets: cleanSets,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCoachExercise(
  clientId: string,
  exerciseId: string
): Promise<void> {
  const path = `clients/${clientId}/exercises/${exerciseId}`;
  try {
    await deleteDoc(doc(db, 'clients', clientId, 'exercises', exerciseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getClientExercisesOnce(clientId: string): Promise<ExerciseItem[]> {
  const path = `clients/${clientId}/exercises`;
  try {
    const q = query(collection(db, 'clients', clientId, 'exercises'), orderBy('order', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as ExerciseItem));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ClientProgressSummary {
  exerciseCount: number;
  completedSets: number;
  totalSets: number;
  progressPct: number;
  latestWeightKg: number | null;
  weightDeltaKg: number | null;
}

export async function fetchClientProgressSummaries(
  clients: ClientProfile[]
): Promise<Record<string, ClientProgressSummary>> {
  const entries = await Promise.all(
    clients.map(async (c) => {
      try {
        const [exSnap, chSnap] = await Promise.all([
          getDocs(collection(db, 'clients', c.id, 'exercises')),
          getDocs(query(collection(db, 'clients', c.id, 'checkins'), orderBy('createdAt', 'desc'))),
        ]);
        let completedSets = 0;
        let totalSets = 0;
        exSnap.docs.forEach((d) => {
          const data = d.data() as { sets?: ExerciseSet[] };
          if (Array.isArray(data.sets)) {
            totalSets += data.sets.length;
            completedSets += data.sets.filter((s) => s.completed).length;
          }
        });
        const progressPct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
        const latestCheckin = chSnap.docs[0]?.data() as ProgressCheckin | undefined;
        return [
          c.id,
          {
            exerciseCount: exSnap.size,
            completedSets,
            totalSets,
            progressPct,
            latestWeightKg: latestCheckin?.weightKg ?? null,
            weightDeltaKg: latestCheckin?.weightDeltaKg ?? null,
          },
        ] as const;
      } catch {
        return [
          c.id,
          {
            exerciseCount: 0,
            completedSets: 0,
            totalSets: 0,
            progressPct: 0,
            latestWeightKg: null,
            weightDeltaKg: null,
          },
        ] as const;
      }
    })
  );
  return Object.fromEntries(entries);
}

export function subscribeMeals(
  clientId: string,
  onData: (items: MealEntry[]) => void
) {
  const path = `clients/${clientId}/meals`;
  const q = query(collection(db, 'clients', clientId, 'meals'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as MealEntry)));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addMealEntry(
  clientId: string,
  meal: {
    dateKey: string;
    mealType: MealType;
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  },
  currentLog: DailyLog
): Promise<void> {
  const path = `clients/${clientId}/meals`;
  try {
    await addDoc(collection(db, 'clients', clientId, 'meals'), {
      dateKey: meal.dateKey,
      mealType: meal.mealType,
      name: clampStr(meal.name, LIMITS.TITLE_MAX),
      calories: clampNum(meal.calories, 0, 5000),
      protein: clampNum(meal.protein, 0, 500),
      carbs: clampNum(meal.carbs, 0, 500),
      fat: clampNum(meal.fat, 0, 500),
      createdAt: serverTimestamp(),
    });
    await upsertDailyLog(clientId, meal.dateKey, {
      waterLiters: currentLog.waterLiters,
      steps: currentLog.steps,
      calories: currentLog.calories + meal.calories,
      proteinGrams: currentLog.proteinGrams + meal.protein,
      carbsGrams: currentLog.carbsGrams + meal.carbs,
      fatGrams: currentLog.fatGrams + meal.fat,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getDailyLogOnce(clientId: string, dateKey: string): Promise<DailyLog> {
  const path = `clients/${clientId}/dailyLogs/${dateKey}`;
  try {
    const snap = await getDoc(doc(db, 'clients', clientId, 'dailyLogs', dateKey));
    if (snap.exists()) {
      return snap.data() as DailyLog;
    }
    return {
      dateKey,
      waterLiters: 0,
      steps: 0,
      calories: 0,
      proteinGrams: 0,
      carbsGrams: 0,
      fatGrams: 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getClientMealsOnce(clientId: string): Promise<MealEntry[]> {
  const path = `clients/${clientId}/meals`;
  try {
    const q = query(collection(db, 'clients', clientId, 'meals'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as MealEntry));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateMealEntry(
  clientId: string,
  oldMeal: MealEntry,
  updates: {
    mealType: MealType;
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  },
  currentLog: DailyLog
): Promise<void> {
  const path = `clients/${clientId}/meals/${oldMeal.id}`;
  try {
    const nextCalories = clampNum(updates.calories, 0, 5000);
    const nextProtein = clampNum(updates.protein, 0, 500);
    const nextCarbs = clampNum(updates.carbs, 0, 500);
    const nextFat = clampNum(updates.fat, 0, 500);

    await updateDoc(doc(db, 'clients', clientId, 'meals', oldMeal.id), {
      mealType: updates.mealType,
      name: clampStr(updates.name, LIMITS.TITLE_MAX),
      calories: nextCalories,
      protein: nextProtein,
      carbs: nextCarbs,
      fat: nextFat,
    });

    if (oldMeal.dateKey === currentLog.dateKey) {
      await upsertDailyLog(clientId, oldMeal.dateKey, {
        waterLiters: currentLog.waterLiters,
        steps: currentLog.steps,
        calories: Math.max(0, currentLog.calories - oldMeal.calories + nextCalories),
        proteinGrams: Math.max(0, currentLog.proteinGrams - oldMeal.protein + nextProtein),
        carbsGrams: Math.max(0, currentLog.carbsGrams - oldMeal.carbs + nextCarbs),
        fatGrams: Math.max(0, currentLog.fatGrams - oldMeal.fat + nextFat),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMealEntry(
  clientId: string,
  meal: MealEntry,
  currentLog: DailyLog
): Promise<void> {
  const path = `clients/${clientId}/meals/${meal.id}`;
  try {
    await deleteDoc(doc(db, 'clients', clientId, 'meals', meal.id));
    await upsertDailyLog(clientId, meal.dateKey, {
      waterLiters: currentLog.waterLiters,
      steps: currentLog.steps,
      calories: Math.max(0, currentLog.calories - meal.calories),
      proteinGrams: Math.max(0, currentLog.proteinGrams - meal.protein),
      carbsGrams: Math.max(0, currentLog.carbsGrams - meal.carbs),
      fatGrams: Math.max(0, currentLog.fatGrams - meal.fat),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeCheckins(
  clientId: string,
  onData: (items: ProgressCheckin[]) => void
) {
  const path = `clients/${clientId}/checkins`;
  const q = query(collection(db, 'clients', clientId, 'checkins'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ProgressCheckin)));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addProgressCheckin(
  clientId: string,
  checkin: {
    weekLabel: string;
    weightKg: number;
    waistCm: number;
    notes: string;
    weightDeltaKg?: number;
    durationWeeks?: number;
  }
): Promise<void> {
  const path = `clients/${clientId}/checkins`;
  try {
    const payload: Record<string, unknown> = {
      weekLabel: clampStr(checkin.weekLabel, 60),
      weightKg: clampNum(checkin.weightKg, 20, 400),
      waistCm: clampNum(checkin.waistCm, 30, 250),
      notes: clampStr(checkin.notes, LIMITS.NOTE_MAX),
      createdAt: serverTimestamp(),
    };
    if (checkin.weightDeltaKg !== undefined) {
      payload.weightDeltaKg = clampNum(checkin.weightDeltaKg, -150, 150);
    }
    if (checkin.durationWeeks !== undefined) {
      payload.durationWeeks = clampNum(checkin.durationWeeks, 1, 200);
    }
    await addDoc(collection(db, 'clients', clientId, 'checkins'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeMessages(
  clientId: string,
  onData: (items: CoachMessage[]) => void
) {
  const path = `clients/${clientId}/messages`;
  const q = query(collection(db, 'clients', clientId, 'messages'), orderBy('createdAt', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CoachMessage)));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendChatMessage(
  clientId: string,
  msg: {
    senderUid: string;
    senderRole: 'client' | 'coach';
    senderName: string;
    text: string;
  }
): Promise<void> {
  const path = `clients/${clientId}/messages`;
  try {
    await addDoc(collection(db, 'clients', clientId, 'messages'), {
      senderUid: msg.senderUid,
      senderRole: msg.senderRole,
      senderName: clampStr(msg.senderName, LIMITS.NAME_MAX, 'User'),
      text: clampStr(msg.text, LIMITS.MESSAGE_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
