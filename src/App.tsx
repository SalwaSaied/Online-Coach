import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Dumbbell,
  Home,
  LogOut,
  MessageCircle,
  Moon,
  Sun,
  TrendingUp,
  Users,
  Utensils,
} from 'lucide-react';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  AppTab,
  ClientProfile,
  CoachMessage,
  DailyLog,
  ExerciseItem,
  ExerciseSet,
  Language,
  MealEntry,
  MealType,
  ProgressCheckin,
  ThemeMode,
} from './types';
import { getT } from './i18n';
import {
  addMealEntry,
  addProgressCheckin,
  checkIsCoach,
  deleteMealEntry,
  ensureStarterClientWorkspace,
  getTodayDateKey,
  sendChatMessage,
  subscribeAllClients,
  subscribeCheckins,
  subscribeDailyLog,
  subscribeExercises,
  subscribeMeals,
  subscribeMessages,
  subscribeSingleClient,
  updateClientProfile,
  updateExerciseSets,
  updateMealEntry,
  upsertDailyLog,
} from './services/coachService';
import { ToqaLogo } from './components/ToqaLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TodayView } from './components/TodayView';
import { WorkoutView } from './components/WorkoutView';
import { FoodView } from './components/FoodView';
import { ProgressView } from './components/ProgressView';
import { ChatView } from './components/ChatView';
import { UserManagementView } from './components/UserManagementView';

function MainApp() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('toqa_lang');
    return saved === 'ar' ? 'ar' : 'en';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('toqa_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isCoach, setIsCoach] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTabState] = useState<AppTab>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#/coach') {
      return 'users';
    }
    return 'today';
  });
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [activeClientId, setActiveClientId] = useState<string>('');
  const [activeClient, setActiveClient] = useState<ClientProfile | null>(null);

  const todayKey = getTodayDateKey();
  const [dailyLog, setDailyLog] = useState<DailyLog>({
    dateKey: todayKey,
    waterLiters: 0,
    steps: 0,
    calories: 0,
    proteinGrams: 0,
    carbsGrams: 0,
    fatGrams: 0,
  });
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [checkins, setCheckins] = useState<ProgressCheckin[]>([]);
  const [messages, setMessages] = useState<CoachMessage[]>([]);

  const t = getT(lang);

  const setActiveTab = (tab: AppTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      const targetHash = tab === 'users' ? '#/coach' : '#/client';
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  };

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#/coach' && isCoach) {
        setActiveTabState('users');
      } else if (window.location.hash === '#/client') {
        setActiveTabState((prev) => (prev === 'users' ? 'today' : prev));
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isCoach]);

  // Sync HTML lang, dir, and dark class
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('toqa_lang', lang);
  }, [lang]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('toqa_theme', theme);
  }, [theme]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const coachFlag = await checkIsCoach(nextUser);
        setIsCoach(coachFlag);
        await ensureStarterClientWorkspace(nextUser);
        setActiveClientId((prev) => prev || nextUser.uid);
        if (coachFlag && window.location.hash !== '#/client') {
          setActiveTabState('users');
          window.location.hash = '#/coach';
        } else if (!coachFlag) {
          setActiveTabState('today');
          window.location.hash = '#/client';
        }
      } else {
        setIsCoach(false);
        setClients([]);
        setActiveClientId('');
        setActiveClient(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Coach directory subscription
  useEffect(() => {
    if (!authReady || !user || !isCoach) return;
    const unsub = subscribeAllClients((list) => {
      setClients(list);
      if (list.length > 0) {
        setActiveClientId((prev) => (prev && list.some((c) => c.id === prev) ? prev : list[0].id));
      }
    });
    return () => unsub();
  }, [authReady, user, isCoach]);

  // Active client & subcollections subscription
  useEffect(() => {
    if (!authReady || !user || !activeClientId) return;
    const unsubs = [
      subscribeSingleClient(activeClientId, setActiveClient),
      subscribeDailyLog(activeClientId, todayKey, setDailyLog),
      subscribeExercises(activeClientId, setExercises),
      subscribeMeals(activeClientId, setMeals),
      subscribeCheckins(activeClientId, setCheckins),
      subscribeMessages(activeClientId, setMessages),
    ];
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, user, activeClientId, todayKey]);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const toggleLanguage = () => setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const navItems: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'today', label: t('navToday'), icon: Home },
    { id: 'workout', label: t('navWorkout'), icon: Dumbbell },
    { id: 'food', label: t('navFood'), icon: Utensils },
    { id: 'progress', label: t('navProgress'), icon: TrendingUp },
    { id: 'chat', label: t('navChat'), icon: MessageCircle },
  ];

  if (isCoach) {
    navItems.push({ id: 'users', label: t('navUsers'), icon: Users });
  }

  // Loading state
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDF7F8] dark:bg-[#0F0D10]">
        <ToqaLogo size="lg" />
      </div>
    );
  }

  // Unauthenticated Welcome Screen
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FDF7F8] dark:bg-[#0F0D10] text-[#1B1718] dark:text-[#F7F3F4]">
        <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            TOQA Online Coach
          </span>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}
              className="min-w-[44px] min-h-[44px] rounded-full border border-[#E6D4D8] dark:border-[#322B35] bg-white dark:bg-[#19161B] inline-flex items-center justify-center cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-[44px] px-4 rounded-full border border-[#BF3F58] dark:border-[#D9536F] text-xs font-semibold text-[#1B1718] dark:text-[#F7F3F4] bg-white dark:bg-[#19161B] cursor-pointer whitespace-nowrap"
            >
              EN | عربي
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-10">
          <div className="max-w-xl w-full rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-8 sm:p-10 text-center space-y-6">
            <div className="flex justify-center">
              <ToqaLogo size="lg" />
            </div>
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-balance">
                {t('signInTitle')}
              </h1>
              <p className="text-sm sm:text-base text-[#6B6063] dark:text-[#A89CA1] leading-relaxed">
                {t('signInSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="w-full min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#BF3F58] dark:bg-[#D9536F] text-white font-bold text-base hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {signingIn ? t('signingIn') : t('signInGoogle')}
            </button>
          </div>
        </main>
      </div>
    );
  }

  const clientDisplayName = activeClient?.displayName || user.displayName?.split(' ')[0] || 'Alex';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FDF7F8] dark:bg-[#0F0D10] text-[#1B1718] dark:text-[#F7F3F4]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-e border-[#F0E2E5] dark:border-[#2B252E] bg-white dark:bg-[#141216] p-5 justify-between sticky top-0 h-screen">
        <div className="space-y-7">
          <div className="flex items-center gap-3 px-2">
            <ToqaLogo size="sm" />
            <div className="min-w-0">
              <div className="font-bold text-base tracking-tight truncate">TOQA</div>
              <div className="text-[11px] font-semibold tracking-wider text-[#BF3F58] dark:text-[#E05C77] uppercase">
                {isCoach ? t('coachMode') : t('brandSub')}
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FBF0F2] dark:bg-[#261D22] text-[#BF3F58] dark:text-[#E05C77]'
                      : 'text-[#6B6063] dark:text-[#A89CA1] hover:text-[#1B1718] dark:hover:text-[#F7F3F4] hover:bg-[#FDF7F8] dark:hover:bg-[#1E1A21]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-[#F0E2E5] dark:border-[#2B252E]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#BF3F58] dark:border-[#D9536F] text-xs font-semibold text-[#1B1718] dark:text-[#F7F3F4] cursor-pointer whitespace-nowrap"
            >
              EN | عربي
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}
              className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E6D4D8] dark:border-[#322B35] inline-flex items-center justify-center text-[#6B6063] dark:text-[#A89CA1] hover:text-[#1B1718] dark:hover:text-[#F7F3F4] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
          <button
            type="button"
            onClick={() => signOutUser()}
            className="w-full min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] hover:text-[#BF3F58] dark:hover:text-[#E05C77] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-8">
        {/* Mobile Compact Header (Mockup Page 1 Top Header) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#FDF7F8]/95 dark:bg-[#0F0D10]/95 backdrop-blur-md border-b border-[#F0E2E5]/70 dark:border-[#2B252E]/70 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-[#6B6063] dark:text-[#A89CA1] leading-none">
              {t('goodMorning')}
            </div>
            <div className="text-base font-bold truncate leading-tight">
              {t('hiUser')} {clientDisplayName}
            </div>
          </div>

          <ToqaLogo size="sm" />

          <div className="flex items-center gap-1.5 shrink-0">
            {isCoach && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'users' ? 'today' : 'users')}
                className="min-h-[40px] px-2.5 rounded-full bg-[#BF3F58] dark:bg-[#D9536F] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                {activeTab === 'users' ? t('clientMode') : t('backToCoach')}
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')}
              className="min-w-[40px] min-h-[40px] rounded-full border border-[#E6D4D8] dark:border-[#322B35] bg-white dark:bg-[#19161B] inline-flex items-center justify-center cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              className="min-h-[40px] px-3 rounded-full border border-[#BF3F58] dark:border-[#D9536F] bg-white dark:bg-[#19161B] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            >
              EN | عربي
            </button>
          </div>
        </header>

        {/* Desktop Header */}
        <header className="hidden lg:flex items-center justify-between gap-8 px-8 py-5 border-b border-[#F0E2E5] dark:border-[#2B252E] bg-[#FDF7F8] dark:bg-[#0F0D10]">
          <div className="min-w-0">
            <p className="text-xs text-[#6B6063] dark:text-[#A89CA1]">{t('goodMorning')}</p>
            <h2 className="text-xl font-bold tracking-tight truncate">
              {t('hiUser')} {clientDisplayName}
            </h2>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {isCoach && clients.length > 0 && activeTab !== 'users' && (
              <div className="flex items-center gap-2 text-xs text-[#6B6063] dark:text-[#A89CA1]">
                <span>{t('viewingClient')}</span>
                <select
                  value={activeClientId}
                  onChange={(e) => setActiveClientId(e.target.value)}
                  className="h-10 rounded-xl bg-white dark:bg-[#19161B] border border-[#E6D4D8] dark:border-[#322B35] px-3 text-xs font-semibold text-[#1B1718] dark:text-[#F7F3F4]"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.displayName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isCoach && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'users' ? 'today' : 'users')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                {activeTab === 'users' ? t('clientMode') : t('navUsers')}
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'users' && isCoach ? (
            <UserManagementView
              lang={lang}
              coachUid={user.uid}
              clients={clients}
              activeClientId={activeClientId}
              onSelectClient={(cid) => {
                setActiveClientId(cid);
                setActiveTab('today');
              }}
            />
          ) : !activeClient ? (
            <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-10 text-center text-sm text-[#6B6063] dark:text-[#A89CA1]">
              Loading workspace...
            </div>
          ) : activeTab === 'today' ? (
            <TodayView
              lang={lang}
              client={activeClient}
              dailyLog={dailyLog}
              exercises={exercises}
              onStartWorkout={() => setActiveTab('workout')}
              onUpdateDailyLog={(next) => upsertDailyLog(activeClient.id, todayKey, next)}
            />
          ) : activeTab === 'workout' ? (
            <WorkoutView
              lang={lang}
              client={activeClient}
              exercises={exercises}
              onSaveSets={(exerciseId: string, sets: ExerciseSet[], formVideoNote?: string) =>
                updateExerciseSets(activeClient.id, exerciseId, sets, formVideoNote)
              }
              onCompleteWorkout={async () => {
                await updateClientProfile(activeClient.id, {
                  streakDays: activeClient.streakDays + 1,
                });
              }}
            />
          ) : activeTab === 'food' ? (
            <FoodView
              lang={lang}
              client={activeClient}
              dailyLog={dailyLog}
              meals={meals}
              todayKey={todayKey}
              onAddMeal={(meal: {
                dateKey: string;
                mealType: MealType;
                name: string;
                calories: number;
                protein: number;
                carbs: number;
                fat: number;
              }) => addMealEntry(activeClient.id, meal, dailyLog)}
              onUpdateMeal={(oldMeal, updates) =>
                updateMealEntry(activeClient.id, oldMeal, updates, dailyLog)
              }
              onDeleteMeal={(meal) => deleteMealEntry(activeClient.id, meal, dailyLog)}
            />
          ) : activeTab === 'progress' ? (
            <ProgressView
              lang={lang}
              checkins={checkins}
              onAddCheckin={(c) => addProgressCheckin(activeClient.id, c)}
            />
          ) : (
            <ChatView
              lang={lang}
              messages={messages}
              senderRole={isCoach && activeClient.ownerUid !== user.uid ? 'coach' : 'client'}
              onSendMessage={(text) =>
                sendChatMessage(activeClient.id, {
                  senderUid: user.uid,
                  senderRole: isCoach && activeClient.ownerUid !== user.uid ? 'coach' : 'client',
                  senderName:
                    isCoach && activeClient.ownerUid !== user.uid
                      ? 'Coach TOQA'
                      : activeClient.displayName,
                  text,
                })
              }
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#141216]/95 backdrop-blur-md border-t border-[#F0E2E5] dark:border-[#2B252E] grid grid-cols-5 items-center px-1">
        {navItems
          .filter((item) => item.id !== 'users')
          .map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[#BF3F58] dark:text-[#E05C77]'
                    : 'text-[#6B6063] dark:text-[#A89CA1]'
                }`}
              >
                <span
                  className={`w-6 h-0.5 rounded-full mb-0.5 ${
                    active ? 'bg-[#BF3F58] dark:bg-[#E05C77]' : 'bg-transparent'
                  }`}
                />
                <Icon className="w-[18px] h-[18px]" />
                <span>{item.label}</span>
              </button>
            );
          })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
