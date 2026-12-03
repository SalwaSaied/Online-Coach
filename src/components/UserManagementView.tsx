import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Dumbbell,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { ClientProfile, ClientStatus, ExerciseItem, Language, MealEntry, MealType } from '../types';
import { getT } from '../i18n';
import {
  addCoachExercise,
  addMealEntry,
  ClientProgressSummary,
  createManagedClient,
  deleteCoachExercise,
  deleteManagedClient,
  deleteMealEntry,
  fetchClientProgressSummaries,
  getClientExercisesOnce,
  getClientMealsOnce,
  getClientPrivateInfo,
  getDailyLogOnce,
  getTodayDateKey,
  grantCoachAdmin,
  updateClientProfile,
  updateCoachExercise,
  updateMealEntry,
} from '../services/coachService';

interface UserManagementViewProps {
  lang: Language;
  coachUid: string;
  clients: ClientProfile[];
  activeClientId: string;
  onSelectClient: (clientId: string) => void;
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  lang,
  coachUid,
  clients,
  activeClientId,
  onSelectClient,
}) => {
  const t = getT(lang);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ClientStatus>('all');
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingClient, setEditingClient] = useState<ClientProfile | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // Progress summaries per client
  const [progressMap, setProgressMap] = useState<Record<string, ClientProgressSummary>>({});

  // Full Plan Editor Modal State
  const [planClient, setPlanClient] = useState<ClientProfile | null>(null);
  const [planTab, setPlanTab] = useState<'exercises' | 'meals'>('exercises');
  const [planExercises, setPlanExercises] = useState<ExerciseItem[]>([]);
  const [planMeals, setPlanMeals] = useState<MealEntry[]>([]);
  const [loadingPlan, setLoadingPlan] = useState(false);

  // Copy Link State
  const [copiedType, setCopiedType] = useState<'coach' | 'client' | null>(null);

  // Client Form State
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [startingWeightKg, setStartingWeightKg] = useState('70');
  const [programTitle, setProgramTitle] = useState('Upper Body: Push');
  const [programTitleAr, setProgramTitleAr] = useState('الجزء العلوي: دفع');
  const [programSubtitle, setProgramSubtitle] = useState('Week 1, Day 1');
  const [programSubtitleAr, setProgramSubtitleAr] = useState('الأسبوع ١، اليوم ١');
  const [status, setStatus] = useState<ClientStatus>('active');
  const [checkInDay, setCheckInDay] = useState('Fri');
  const [waterTargetLiters, setWaterTargetLiters] = useState('3');
  const [stepsTarget, setStepsTarget] = useState('10000');
  const [caloriesTarget, setCaloriesTarget] = useState('2000');
  const [coachNote, setCoachNote] = useState(
    'Focus on controlled eccentric reps and 90s rest between working sets.'
  );
  const [coachNoteAr, setCoachNoteAr] = useState(
    'ركزي على البطء في النزول وراحة 90 ثانية بين الجولات.'
  );
  const [saving, setSaving] = useState(false);

  // Add Exercise Form State inside Plan Modal
  const [exNameEn, setExNameEn] = useState('');
  const [exNameAr, setExNameAr] = useState('');
  const [exTempo, setExTempo] = useState('3-1-1');
  const [exRest, setExRest] = useState('90');
  const [exSets, setExSets] = useState('3');
  const [exVideoUrl, setExVideoUrl] = useState('');
  const [exNoteEn, setExNoteEn] = useState('');
  const [exNoteAr, setExNoteAr] = useState('');

  // Add Meal Form State inside Plan Modal
  const [newMealType, setNewMealType] = useState<MealType>('breakfast');
  const [newMealName, setNewMealName] = useState('');
  const [newMealCal, setNewMealCal] = useState('450');
  const [newMealPro, setNewMealPro] = useState('35');
  const [newMealCarb, setNewMealCarb] = useState('45');
  const [newMealFat, setNewMealFat] = useState('12');

  // Admin Grant State
  const [adminUidInput, setAdminUidInput] = useState('');
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminStatusMsg, setAdminStatusMsg] = useState('');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const coachPortalUrl = `${origin}/#/coach`;
  const clientAppUrl = `${origin}/#/client`;

  const refreshSummaries = async (list: ClientProfile[]) => {
    if (list.length === 0) return;
    const map = await fetchClientProgressSummaries(list);
    setProgressMap(map);
  };

  useEffect(() => {
    void refreshSummaries(clients);
  }, [clients]);

  const handleCopyUrl = async (type: 'coach' | 'client', url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // ignore clipboard fallback
    }
  };

  const filtered = clients.filter((c) => {
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.displayName.toLowerCase().includes(q) ||
      c.programTitle.toLowerCase().includes(q) ||
      (c.programTitleAr || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const activeCount = clients.filter((c) => c.status === 'active').length;
  const onboardingCount = clients.filter((c) => c.status === 'onboarding').length;
  const avgStreak =
    clients.length > 0
      ? Math.round(clients.reduce((sum, c) => sum + (c.streakDays || 0), 0) / clients.length)
      : 0;

  const openCreateModal = () => {
    setEditingClient(null);
    setDisplayName('');
    setEmail('');
    setPhone('');
    setStartingWeightKg('70');
    setProgramTitle('Upper Body: Push');
    setProgramTitleAr('الجزء العلوي: دفع');
    setProgramSubtitle('Week 1, Day 1');
    setProgramSubtitleAr('الأسبوع ١، اليوم ١');
    setStatus('active');
    setCheckInDay('Fri');
    setWaterTargetLiters('3');
    setStepsTarget('10000');
    setCaloriesTarget('2000');
    setCoachNote('Focus on controlled eccentric reps and 90s rest between working sets.');
    setCoachNoteAr('ركزي على البطء في النزول وراحة 90 ثانية بين الجولات.');
    setModalMode('create');
  };

  const openEditModal = async (c: ClientProfile) => {
    setEditingClient(c);
    setDisplayName(c.displayName);
    setProgramTitle(c.programTitle);
    setProgramTitleAr(c.programTitleAr || '');
    setProgramSubtitle(c.programSubtitle);
    setProgramSubtitleAr(c.programSubtitleAr || '');
    setStatus(c.status);
    setCheckInDay(c.checkInDay);
    setWaterTargetLiters(String(c.waterTargetLiters));
    setStepsTarget(String(c.stepsTarget));
    setCaloriesTarget(String(c.caloriesTarget));
    setCoachNote(c.coachNote);
    setCoachNoteAr(c.coachNoteAr || '');
    setModalMode('edit');
    try {
      const priv = await getClientPrivateInfo(c.id);
      if (priv) {
        setEmail(priv.email || '');
        setPhone(priv.phone || '');
        setStartingWeightKg(String(priv.startingWeightKg || 70));
      }
    } catch {
      // ignore if private info absent
    }
  };

  const openPlanEditor = async (c: ClientProfile) => {
    setPlanClient(c);
    setPlanTab('exercises');
    setLoadingPlan(true);
    try {
      const [exList, mealList] = await Promise.all([
        getClientExercisesOnce(c.id),
        getClientMealsOnce(c.id),
      ]);
      setPlanExercises(exList);
      setPlanMeals(mealList);
    } finally {
      setLoadingPlan(false);
    }
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || saving) return;
    setSaving(true);
    try {
      if (modalMode === 'create') {
        const newId = await createManagedClient({
          coachUid,
          displayName,
          email,
          phone,
          startingWeightKg: Number(startingWeightKg) || 70,
          programTitle,
          programTitleAr,
          programSubtitle,
          programSubtitleAr,
          status,
          checkInDay,
          waterTargetLiters: Number(waterTargetLiters) || 3,
          stepsTarget: Number(stepsTarget) || 10000,
          caloriesTarget: Number(caloriesTarget) || 2000,
          coachNote,
          coachNoteAr,
        });
        onSelectClient(newId);
      } else if (modalMode === 'edit' && editingClient) {
        await updateClientProfile(editingClient.id, {
          displayName,
          programTitle,
          programTitleAr,
          programSubtitle,
          programSubtitleAr,
          status,
          checkInDay,
          waterTargetLiters: Number(waterTargetLiters) || 3,
          stepsTarget: Number(stepsTarget) || 10000,
          caloriesTarget: Number(caloriesTarget) || 2000,
          coachNote,
          coachNoteAr,
        });
      }
      setModalMode(null);
    } finally {
      setSaving(false);
    }
  };

  const handleAddExerciseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planClient || !exNameEn.trim()) return;
    setSaving(true);
    try {
      await addCoachExercise(planClient.id, {
        order: planExercises.length + 1,
        workoutTitle: planClient.programTitle,
        name: exNameEn,
        nameAr: exNameAr,
        tempo: exTempo,
        restSeconds: Number(exRest) || 90,
        coachNote: exNoteEn || 'Control every rep.',
        coachNoteAr: exNoteAr,
        videoUrl: exVideoUrl,
        setCount: Number(exSets) || 3,
      });
      const updated = await getClientExercisesOnce(planClient.id);
      setPlanExercises(updated);
      void refreshSummaries(clients);
      setExNameEn('');
      setExNameAr('');
      setExVideoUrl('');
      setExNoteEn('');
      setExNoteAr('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveExerciseRow = async (ex: ExerciseItem) => {
    if (!planClient) return;
    setSaving(true);
    try {
      await updateCoachExercise(planClient.id, ex.id, {
        order: ex.order,
        workoutTitle: ex.workoutTitle,
        name: ex.name,
        nameAr: ex.nameAr || '',
        tempo: ex.tempo,
        restSeconds: ex.restSeconds,
        coachNote: ex.coachNote,
        coachNoteAr: ex.coachNoteAr || '',
        videoUrl: ex.videoUrl || '',
        sets: ex.sets,
      });
      void refreshSummaries(clients);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExerciseRow = async (exerciseId: string) => {
    if (!planClient) return;
    await deleteCoachExercise(planClient.id, exerciseId);
    setPlanExercises((prev) => prev.filter((item) => item.id !== exerciseId));
    void refreshSummaries(clients);
  };

  const handleAddCoachMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planClient || !newMealName.trim()) return;
    setSaving(true);
    try {
      const todayKey = getTodayDateKey();
      const log = await getDailyLogOnce(planClient.id, todayKey);
      await addMealEntry(
        planClient.id,
        {
          dateKey: todayKey,
          mealType: newMealType,
          name: newMealName.trim(),
          calories: Number(newMealCal) || 0,
          protein: Number(newMealPro) || 0,
          carbs: Number(newMealCarb) || 0,
          fat: Number(newMealFat) || 0,
        },
        log
      );
      const updatedMeals = await getClientMealsOnce(planClient.id);
      setPlanMeals(updatedMeals);
      setNewMealName('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCoachMeal = async (meal: MealEntry) => {
    if (!planClient) return;
    setSaving(true);
    try {
      const log = await getDailyLogOnce(planClient.id, meal.dateKey);
      const freshMeals = await getClientMealsOnce(planClient.id);
      const oldMeal = freshMeals.find((m) => m.id === meal.id) || meal;
      await updateMealEntry(
        planClient.id,
        oldMeal,
        {
          mealType: meal.mealType,
          name: meal.name,
          calories: Number(meal.calories) || 0,
          protein: Number(meal.protein) || 0,
          carbs: Number(meal.carbs) || 0,
          fat: Number(meal.fat) || 0,
        },
        log
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCoachMeal = async (meal: MealEntry) => {
    if (!planClient) return;
    setSaving(true);
    try {
      const log = await getDailyLogOnce(planClient.id, meal.dateKey);
      await deleteMealEntry(planClient.id, meal, log);
      setPlanMeals((prev) => prev.filter((m) => m.id !== meal.id));
    } finally {
      setSaving(false);
    }
  };

  const handleGrantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUidInput.trim() || !adminEmailInput.trim()) return;
    setAdminStatusMsg('');
    try {
      await grantCoachAdmin(adminUidInput, adminEmailInput);
      setAdminUidInput('');
      setAdminEmailInput('');
      setAdminStatusMsg('Coach access added.');
    } catch (err) {
      setAdminStatusMsg(err instanceof Error ? err.message : 'Unable to add coach.');
    }
  };

  const statusText = (st: ClientStatus) => {
    if (st === 'active') return t('filterActive');
    if (st === 'onboarding') return t('filterOnboarding');
    return t('filterPaused');
  };

  const statusColor = (st: ClientStatus) => {
    if (st === 'active') return 'text-[#16A34A] dark:text-[#4ADE80]';
    if (st === 'onboarding') return 'text-[#D97706] dark:text-[#FBBF24]';
    return 'text-[#6B6063] dark:text-[#A89CA1]';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1B1718] dark:text-[#F7F3F4]">
            {t('usersTitle')}
          </h1>
          <p className="text-sm text-[#6B6063] dark:text-[#A89CA1]">{t('usersSubtitle')}</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAdminPanel((v) => !v)}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl border border-[#E6D4D8] dark:border-[#322B35] bg-white dark:bg-[#19161B] text-sm font-semibold text-[#1B1718] dark:text-[#F7F3F4] cursor-pointer whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 text-[#BF3F58] dark:text-[#E05C77]" />
            <span>{t('manageAdmins')}</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-sm font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{t('addClient')}</span>
          </button>
        </div>
      </div>

      {/* Shareable Coach & Client Links Bar */}
      <section className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#BF3F58] dark:text-[#E05C77] flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t('coachLinkLabel')}</span>
            </div>
            <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] font-mono-tabular truncate mt-0.5" dir="ltr">
              {coachPortalUrl}
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleCopyUrl('coach', coachPortalUrl)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FBF0F2] dark:bg-[#261D22] text-[#BF3F58] dark:text-[#E05C77] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
          >
            {copiedType === 'coach' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedType === 'coach' ? t('copied') : t('copyLink')}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 md:border-s md:border-[#F0E2E5] md:dark:border-[#2B252E] md:ps-4">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#1B1718] dark:text-[#F7F3F4] flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 shrink-0 text-[#BF3F58] dark:text-[#E05C77]" />
              <span>{t('clientLinkLabel')}</span>
            </div>
            <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] font-mono-tabular truncate mt-0.5" dir="ltr">
              {clientAppUrl}
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleCopyUrl('client', clientAppUrl)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#1B1718] dark:bg-[#F7F3F4] text-white dark:text-[#1B1718] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
          >
            {copiedType === 'client' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedType === 'client' ? t('copied') : t('copyLink')}</span>
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] px-5 py-4">
          <div className="text-xs text-[#6B6063] dark:text-[#A89CA1]">{t('totalClientsStat')}</div>
          <div className="text-2xl font-bold tabular-nums mt-1">{clients.length}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] px-5 py-4">
          <div className="text-xs text-[#6B6063] dark:text-[#A89CA1]">{t('activeClientsStat')}</div>
          <div className="text-2xl font-bold tabular-nums text-[#16A34A] dark:text-[#4ADE80] mt-1">
            {activeCount}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] px-5 py-4">
          <div className="text-xs text-[#6B6063] dark:text-[#A89CA1]">{t('onboardingStat')}</div>
          <div className="text-2xl font-bold tabular-nums text-[#D97706] dark:text-[#FBBF24] mt-1">
            {onboardingCount}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] px-5 py-4">
          <div className="text-xs text-[#6B6063] dark:text-[#A89CA1]">{t('avgStreakStat')}</div>
          <div className="text-2xl font-bold tabular-nums text-[#BF3F58] dark:text-[#E05C77] mt-1">
            {avgStreak} d
          </div>
        </div>
      </div>

      {/* Collapsible Admin Access Grant Panel */}
      {showAdminPanel && (
        <form
          onSubmit={handleGrantAdmin}
          className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-5 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
              {t('grantCoachUid')}
            </label>
            <input
              type="text"
              required
              value={adminUidInput}
              onChange={(e) => setAdminUidInput(e.target.value)}
              placeholder={t('uidPlaceholder')}
              className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
              {t('clientEmailLabel')}
            </label>
            <input
              type="email"
              required
              value={adminEmailInput}
              onChange={(e) => setAdminEmailInput(e.target.value)}
              placeholder={t('emailPlaceholder')}
              className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#1B1718] dark:bg-[#F7F3F4] text-white dark:text-[#1B1718] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            {t('grantAccess')}
          </button>
          {adminStatusMsg && (
            <span className="text-xs font-medium text-[#BF3F58] dark:text-[#E05C77] w-full">
              {adminStatusMsg}
            </span>
          )}
        </form>
      )}

      {/* Search + Segmented Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[#6B6063] dark:text-[#A89CA1] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchClients')}
            className="w-full h-11 rounded-2xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] ps-10 pe-4 text-sm text-[#1B1718] dark:text-[#F7F3F4] focus:outline-none focus:ring-2 focus:ring-[#BF3F58]"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#F3E7EA] dark:bg-[#221E25]">
          {(['all', 'active', 'onboarding', 'paused'] as const).map((tab) => {
            const labelKey =
              tab === 'all'
                ? 'filterAll'
                : tab === 'active'
                ? 'filterActive'
                : tab === 'onboarding'
                ? 'filterOnboarding'
                : 'filterPaused';
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-[#19161B] text-[#1B1718] dark:text-[#F7F3F4] shadow-xs'
                    : 'text-[#6B6063] dark:text-[#A89CA1] hover:text-[#1B1718] dark:hover:text-[#F7F3F4]'
                }`}
              >
                {t(labelKey)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Client Directory Table (Desktop) & Cards (Mobile) */}
      <section className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6B6063] dark:text-[#A89CA1]">
            {t('noClientsMatch')}
          </div>
        ) : (
          <div className="divide-y divide-[#F0E2E5] dark:divide-[#2B252E]">
            {/* Desktop Header */}
            <div className="hidden lg:grid grid-cols-[1.1fr_1.2fr_1.3fr_1.1fr_0.7fr_1.7fr] gap-4 px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-[#6B6063] dark:text-[#A89CA1] bg-[#FDF7F8] dark:bg-[#161318]">
              <div>{t('colClient')}</div>
              <div>{t('colProgram')}</div>
              <div>{t('colProgress')}</div>
              <div>{t('colTargets')}</div>
              <div>{t('colStatus')}</div>
              <div className="text-end">{t('colActions')}</div>
            </div>

            {filtered.map((c) => {
              const isSelected = c.id === activeClientId;
              const progTitle = lang === 'ar' && c.programTitleAr ? c.programTitleAr : c.programTitle;
              const progSub = lang === 'ar' && c.programSubtitleAr ? c.programSubtitleAr : c.programSubtitle;
              const summary = progressMap[c.id];
              const pct = summary?.progressPct ?? 0;

              return (
                <div
                  key={c.id}
                  className={`px-5 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-[1.1fr_1.2fr_1.3fr_1.1fr_0.7fr_1.7fr] gap-3 lg:gap-4 items-center transition-colors ${
                    isSelected ? 'bg-[#FBF0F2]/50 dark:bg-[#241A1F]/60' : 'hover:bg-[#FDF7F8]/60 dark:hover:bg-[#1F1B22]'
                  }`}
                >
                  <div>
                    <div className="font-bold text-sm text-[#1B1718] dark:text-[#F7F3F4]">
                      {c.displayName}
                    </div>
                    <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] tabular-nums">
                      {c.streakDays} d · {c.checkInDay}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#1B1718] dark:text-[#F7F3F4] truncate">
                      {progTitle}
                    </div>
                    <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] truncate">
                      {progSub}
                    </div>
                  </div>

                  {/* Progress Level Bar + Metrics */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="font-semibold text-[#1B1718] dark:text-[#F7F3F4]">
                        {pct}% ({summary?.completedSets ?? 0}/{summary?.totalSets ?? 0})
                      </span>
                      {summary?.latestWeightKg !== null && summary?.latestWeightKg !== undefined && (
                        <span className="text-[#BF3F58] dark:text-[#E05C77] font-semibold">
                          {summary.latestWeightKg} kg
                        </span>
                      )}
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F5E1E5] dark:bg-[#2D2429] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#BF3F58] dark:bg-[#E05C77] transition-[width] duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] font-mono-tabular">
                    <span>{c.waterTargetLiters} L</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{c.caloriesTarget.toLocaleString()} kcal</span>
                  </div>

                  <div className={`text-xs font-semibold ${statusColor(c.status)}`}>
                    {statusText(c.status)}
                  </div>

                  <div className="flex flex-wrap items-center lg:justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openPlanEditor(c)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FBF0F2] dark:bg-[#261D22] text-[#BF3F58] dark:text-[#E05C77] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Dumbbell className="w-3.5 h-3.5" />
                      <span>{t('managePlan')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectClient(c.id)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t('openWorkspace')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(c)}
                      title={t('editClient')}
                      aria-label={t('editClient')}
                      className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-[#E6D4D8] dark:border-[#322B35] text-[#1B1718] dark:text-[#F7F3F4] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {c.ownerUid && c.ownerUid !== coachUid && (
                      <button
                        type="button"
                        onClick={async () => {
                          const priv = await getClientPrivateInfo(c.id);
                          await grantCoachAdmin(c.ownerUid, priv?.email || 'coach@toqa.app');
                          setAdminStatusMsg(`${t('coachPromoted')}: ${c.displayName}`);
                          setShowAdminPanel(true);
                        }}
                        title={t('makeCoach')}
                        aria-label={t('makeCoach')}
                        className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-[#E6D4D8] dark:border-[#322B35] text-[#BF3F58] dark:text-[#E05C77] inline-flex items-center justify-center cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {confirmDeleteId === c.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteManagedClient(c.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-[#DC2626] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {t('delete')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(c.id)}
                        title={t('removeClient')}
                        aria-label={t('removeClient')}
                        className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl border border-[#E6D4D8] dark:border-[#322B35] text-[#6B6063] dark:text-[#A89CA1] hover:text-[#DC2626] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Create / Edit Client Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveClient}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#1B1718] dark:text-[#F7F3F4]">
              {modalMode === 'create' ? t('addClient') : t('editClient')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('clientNameLabel')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                />
              </div>

              {modalMode === 'create' && (
                <div>
                  <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                    {t('clientEmailLabel')}
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={120}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('statusLabel')}
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ClientStatus)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                >
                  <option value="active">{t('filterActive')}</option>
                  <option value="onboarding">{t('filterOnboarding')}</option>
                  <option value="paused">{t('filterPaused')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('checkinDayLabel')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={20}
                  value={checkInDay}
                  onChange={(e) => setCheckInDay(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('programEnLabel')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={programTitle}
                  onChange={(e) => setProgramTitle(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('programArLabel')}
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={programTitleAr}
                  onChange={(e) => setProgramTitleAr(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('subtitleEnLabel')}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={programSubtitle}
                  onChange={(e) => setProgramSubtitle(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('subtitleArLabel')}
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={programSubtitleAr}
                  onChange={(e) => setProgramSubtitleAr(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('waterTargetLabel')}
                </label>
                <input
                  type="number"
                  step="0.25"
                  min={0.5}
                  max={15}
                  value={waterTargetLiters}
                  onChange={(e) => setWaterTargetLiters(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('stepsTargetLabel')}
                </label>
                <input
                  type="number"
                  min={500}
                  max={100000}
                  value={stepsTarget}
                  onChange={(e) => setStepsTarget(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('caloriesTargetLabel')}
                </label>
                <input
                  type="number"
                  min={800}
                  max={10000}
                  value={caloriesTarget}
                  onChange={(e) => setCaloriesTarget(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                />
              </div>
              {modalMode === 'create' && (
                <div>
                  <label className="block text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">
                    {t('startWeightLabel')}
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={400}
                    value={startingWeightKg}
                    onChange={(e) => setStartingWeightKg(e.target.value)}
                    className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('coachNoteEnLabel')}
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={coachNote}
                  onChange={(e) => setCoachNote(e.target.value)}
                  className="w-full rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] p-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                  {t('coachNoteArLabel')}
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={coachNoteAr}
                  onChange={(e) => setCoachNoteAr(e.target.value)}
                  className="w-full rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] p-3 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-[#6B6063] dark:text-[#A89CA1] cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-5 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving ? t('saving') : modalMode === 'create' ? t('createClient') : t('saveClient')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full Plan & Meal Editor Modal */}
      {planClient && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-[#F0E2E5] dark:border-[#2B252E] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#1B1718] dark:text-[#F7F3F4]">
                  {t('managePlan')} — {planClient.displayName}
                </h2>
                <p className="text-xs text-[#6B6063] dark:text-[#A89CA1]">
                  {planClient.programTitle} · {planClient.programSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlanClient(null)}
                aria-label={t('cancel')}
                className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E6D4D8] dark:border-[#322B35] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Plan Section Switcher */}
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#F3E7EA] dark:bg-[#221E25]">
              <button
                type="button"
                onClick={() => setPlanTab('exercises')}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  planTab === 'exercises'
                    ? 'bg-white dark:bg-[#19161B] text-[#1B1718] dark:text-[#F7F3F4] shadow-xs'
                    : 'text-[#6B6063] dark:text-[#A89CA1]'
                }`}
              >
                {t('planExercisesTab')} ({planExercises.length})
              </button>
              <button
                type="button"
                onClick={() => setPlanTab('meals')}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  planTab === 'meals'
                    ? 'bg-white dark:bg-[#19161B] text-[#1B1718] dark:text-[#F7F3F4] shadow-xs'
                    : 'text-[#6B6063] dark:text-[#A89CA1]'
                }`}
              >
                {t('planMealsTab')} ({planMeals.length})
              </button>
            </div>

            {loadingPlan ? (
              <div className="py-8 text-center text-sm text-[#6B6063] dark:text-[#A89CA1]">
                Loading...
              </div>
            ) : planTab === 'exercises' ? (
              <div className="space-y-6">
                {planExercises.length === 0 ? (
                  <div className="py-6 text-center text-sm text-[#6B6063] dark:text-[#A89CA1]">
                    {t('noExercisesInPlan')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {planExercises.map((ex, idx) => (
                      <div
                        key={ex.id}
                        className="rounded-2xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] p-4 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                              {idx + 1}. {t('exerciseNameEn')}
                            </label>
                            <input
                              type="text"
                              value={ex.name}
                              onChange={(e) =>
                                setPlanExercises((prev) =>
                                  prev.map((p) => (p.id === ex.id ? { ...p, name: e.target.value } : p))
                                )
                              }
                              className="w-full h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                              {t('tempoLabel')}
                            </label>
                            <input
                              type="text"
                              value={ex.tempo}
                              onChange={(e) =>
                                setPlanExercises((prev) =>
                                  prev.map((p) => (p.id === ex.id ? { ...p, tempo: e.target.value } : p))
                                )
                              }
                              className="w-full h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm font-mono-tabular"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1">
                              {t('restSecLabel')}
                            </label>
                            <input
                              type="number"
                              min={10}
                              max={600}
                              value={ex.restSeconds}
                              onChange={(e) =>
                                setPlanExercises((prev) =>
                                  prev.map((p) =>
                                    p.id === ex.id
                                      ? { ...p, restSeconds: Number(e.target.value) || 60 }
                                      : p
                                  )
                                )
                              }
                              className="w-full h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm font-mono-tabular"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder={t('exerciseNameAr')}
                            value={ex.nameAr || ''}
                            onChange={(e) =>
                              setPlanExercises((prev) =>
                                prev.map((p) => (p.id === ex.id ? { ...p, nameAr: e.target.value } : p))
                              )
                            }
                            className="w-full h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                          />
                          <input
                            type="text"
                            placeholder={t('coachNoteEnLabel')}
                            value={ex.coachNote}
                            onChange={(e) =>
                              setPlanExercises((prev) =>
                                prev.map((p) => (p.id === ex.id ? { ...p, coachNote: e.target.value } : p))
                              )
                            }
                            className="w-full h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                          />
                        </div>

                        {/* Coach Exercise Video URL */}
                        <div>
                          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#BF3F58] dark:text-[#E05C77] mb-1">
                            <Video className="w-3.5 h-3.5" />
                            <span>{t('videoUrlLabel')}</span>
                          </label>
                          <input
                            type="url"
                            dir="ltr"
                            maxLength={500}
                            placeholder={t('videoUrlPlaceholder')}
                            value={ex.videoUrl || ''}
                            onChange={(e) =>
                              setPlanExercises((prev) =>
                                prev.map((p) => (p.id === ex.id ? { ...p, videoUrl: e.target.value } : p))
                              )
                            }
                            className="w-full h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-xs text-[#6B6063] dark:text-[#A89CA1] font-mono-tabular">
                            {ex.sets.length} {t('setsCountLabel')} ·{' '}
                            {ex.sets.filter((s) => s.completed).length} {t('setsCompletedLabel')}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDeleteExerciseRow(ex.id)}
                              className="min-h-[36px] px-3 rounded-xl border border-[#E6D4D8] dark:border-[#322B35] text-xs font-semibold text-[#DC2626] cursor-pointer"
                            >
                              {t('deleteExercise')}
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleSaveExerciseRow(ex)}
                              className="min-h-[36px] px-4 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {t('saveExercise')}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add New Exercise to Plan */}
                <form
                  onSubmit={handleAddExerciseSubmit}
                  className="pt-4 border-t border-[#F0E2E5] dark:border-[#2B252E] space-y-3"
                >
                  <h3 className="text-sm font-bold text-[#1B1718] dark:text-[#F7F3F4] flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-[#BF3F58]" />
                    <span>{t('addExerciseBtn')}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder={t('exerciseNameEn')}
                      value={exNameEn}
                      onChange={(e) => setExNameEn(e.target.value)}
                      className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                    />
                    <input
                      type="text"
                      maxLength={100}
                      placeholder={t('exerciseNameAr')}
                      value={exNameAr}
                      onChange={(e) => setExNameAr(e.target.value)}
                      className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        maxLength={20}
                        placeholder={t('tempoLabel')}
                        value={exTempo}
                        onChange={(e) => setExTempo(e.target.value)}
                        className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                      />
                      <input
                        type="number"
                        min={10}
                        max={600}
                        placeholder={t('restSecLabel')}
                        value={exRest}
                        onChange={(e) => setExRest(e.target.value)}
                        className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                      />
                      <input
                        type="number"
                        min={1}
                        max={12}
                        placeholder={t('setsCountLabel')}
                        value={exSets}
                        onChange={(e) => setExSets(e.target.value)}
                        className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                      />
                    </div>
                    <input
                      type="text"
                      maxLength={400}
                      placeholder={t('coachNoteEnLabel')}
                      value={exNoteEn}
                      onChange={(e) => setExNoteEn(e.target.value)}
                      className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                    />
                  </div>
                  <input
                    type="url"
                    dir="ltr"
                    maxLength={500}
                    placeholder={t('videoUrlPlaceholder')}
                    value={exVideoUrl}
                    onChange={(e) => setExVideoUrl(e.target.value)}
                    className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[44px] px-5 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {saving ? t('saving') : t('addExerciseBtn')}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* Coach Meal Plan Editor Tab */
              <div className="space-y-6">
                {planMeals.length === 0 ? (
                  <div className="py-6 text-center text-sm text-[#6B6063] dark:text-[#A89CA1]">
                    {t('noMealsInPlan')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {planMeals.map((meal) => (
                      <div
                        key={meal.id}
                        className="rounded-2xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] p-4 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <input
                              type="text"
                              value={meal.name}
                              onChange={(e) =>
                                setPlanMeals((prev) =>
                                  prev.map((m) => (m.id === meal.id ? { ...m, name: e.target.value } : m))
                                )
                              }
                              className="w-full h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                            />
                          </div>
                          <select
                            value={meal.mealType}
                            onChange={(e) =>
                              setPlanMeals((prev) =>
                                prev.map((m) =>
                                  m.id === meal.id
                                    ? { ...m, mealType: e.target.value as MealType }
                                    : m
                                )
                              )
                            }
                            className="w-full h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                          >
                            <option value="breakfast">{t('breakfast')}</option>
                            <option value="lunch">{t('lunch')}</option>
                            <option value="dinner">{t('dinner')}</option>
                            <option value="snack">{t('snack')}</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-4 gap-2">
                          <input
                            type="number"
                            min={0}
                            max={5000}
                            value={meal.calories}
                            onChange={(e) =>
                              setPlanMeals((prev) =>
                                prev.map((m) =>
                                  m.id === meal.id ? { ...m, calories: Number(e.target.value) || 0 } : m
                                )
                              )
                            }
                            className="h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-xs tabular-nums"
                          />
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={meal.protein}
                            onChange={(e) =>
                              setPlanMeals((prev) =>
                                prev.map((m) =>
                                  m.id === meal.id ? { ...m, protein: Number(e.target.value) || 0 } : m
                                )
                              )
                            }
                            className="h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-xs tabular-nums"
                          />
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={meal.carbs}
                            onChange={(e) =>
                              setPlanMeals((prev) =>
                                prev.map((m) =>
                                  m.id === meal.id ? { ...m, carbs: Number(e.target.value) || 0 } : m
                                )
                              )
                            }
                            className="h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-xs tabular-nums"
                          />
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={meal.fat}
                            onChange={(e) =>
                              setPlanMeals((prev) =>
                                prev.map((m) =>
                                  m.id === meal.id ? { ...m, fat: Number(e.target.value) || 0 } : m
                                )
                              )
                            }
                            className="h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-xs tabular-nums"
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#6B6063] dark:text-[#A89CA1] font-mono-tabular">
                            {meal.dateKey} · kcal / P / C / F
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDeleteCoachMeal(meal)}
                              className="min-h-[36px] px-3 rounded-xl border border-[#E6D4D8] dark:border-[#322B35] text-xs font-semibold text-[#DC2626] cursor-pointer"
                            >
                              {t('delete')}
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleSaveCoachMeal(meal)}
                              className="min-h-[36px] px-4 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {t('updateMeal')}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Meal Form inside Coach Plan Modal */}
                <form
                  onSubmit={handleAddCoachMeal}
                  className="pt-4 border-t border-[#F0E2E5] dark:border-[#2B252E] space-y-3"
                >
                  <h3 className="text-sm font-bold text-[#1B1718] dark:text-[#F7F3F4] flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-[#BF3F58]" />
                    <span>{t('addMeal')}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder={t('mealName')}
                      value={newMealName}
                      onChange={(e) => setNewMealName(e.target.value)}
                      className="sm:col-span-2 h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                    />
                    <select
                      value={newMealType}
                      onChange={(e) => setNewMealType(e.target.value as MealType)}
                      className="h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm"
                    >
                      <option value="breakfast">{t('breakfast')}</option>
                      <option value="lunch">{t('lunch')}</option>
                      <option value="dinner">{t('dinner')}</option>
                      <option value="snack">{t('snack')}</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <input
                      type="number"
                      min={0}
                      max={5000}
                      placeholder={t('calories')}
                      value={newMealCal}
                      onChange={(e) => setNewMealCal(e.target.value)}
                      className="h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      max={500}
                      placeholder={`${t('protein')} (g)`}
                      value={newMealPro}
                      onChange={(e) => setNewMealPro(e.target.value)}
                      className="h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      max={500}
                      placeholder={`${t('carbs')} (g)`}
                      value={newMealCarb}
                      onChange={(e) => setNewMealCarb(e.target.value)}
                      className="h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      max={500}
                      placeholder={`${t('fat')} (g)`}
                      value={newMealFat}
                      onChange={(e) => setNewMealFat(e.target.value)}
                      className="h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[44px] px-5 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {saving ? t('saving') : t('saveMeal')}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
