import React from 'react';
import { Footprints, Droplets } from 'lucide-react';
import { ClientProfile, DailyLog, ExerciseItem, Language } from '../types';
import { getT } from '../i18n';

interface TodayViewProps {
  lang: Language;
  client: ClientProfile;
  dailyLog: DailyLog;
  exercises: ExerciseItem[];
  onStartWorkout: () => void;
  onUpdateDailyLog: (next: Omit<DailyLog, 'dateKey' | 'updatedAt'>) => Promise<void>;
}

interface ProgressRingProps {
  progress: number;
  valueLabel: string;
  caption: string;
}

const ProgressRing: React.FC<ProgressRingProps> = ({ progress, valueLabel, caption }) => {
  const clamped = Math.min(1, Math.max(0, progress));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative w-16 h-16 flex items-center justify-center mb-2.5">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            strokeWidth="5.5"
            className="stroke-[#F5E1E5] dark:stroke-[#2D2429]"
          />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="stroke-[#BF3F58] dark:stroke-[#E05C77] transition-[stroke-dashoffset] duration-300 ease-out"
          />
        </svg>
      </div>
      <div className="text-base sm:text-lg font-bold tracking-tight tabular-nums text-[#1B1718] dark:text-[#F7F3F4]">
        {valueLabel}
      </div>
      <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] mt-0.5">{caption}</div>
    </div>
  );
};

export const TodayView: React.FC<TodayViewProps> = ({
  lang,
  client,
  dailyLog,
  exercises,
  onStartWorkout,
  onUpdateDailyLog,
}) => {
  const t = getT(lang);
  const programTitle = lang === 'ar' && client.programTitleAr ? client.programTitleAr : client.programTitle;
  const programSubtitle =
    lang === 'ar' && client.programSubtitleAr ? client.programSubtitleAr : client.programSubtitle;
  const coachNote = lang === 'ar' && client.coachNoteAr ? client.coachNoteAr : client.coachNote;

  const exerciseCount = exercises.length || 6;
  const estMinutes = Math.max(25, exerciseCount * 7 + 3);

  const waterPct = dailyLog.waterLiters / Math.max(0.5, client.waterTargetLiters);
  const stepsPct = dailyLog.steps / Math.max(500, client.stepsTarget);
  const caloriesPct = dailyLog.calories / Math.max(800, client.caloriesTarget);

  const handleQuickWater = async () => {
    await onUpdateDailyLog({
      waterLiters: Math.min(20, Number((dailyLog.waterLiters + 0.25).toFixed(2))),
      steps: dailyLog.steps,
      calories: dailyLog.calories,
      proteinGrams: dailyLog.proteinGrams,
      carbsGrams: dailyLog.carbsGrams,
      fatGrams: dailyLog.fatGrams,
    });
  };

  const handleQuickSteps = async () => {
    await onUpdateDailyLog({
      waterLiters: dailyLog.waterLiters,
      steps: Math.min(200000, dailyLog.steps + 1000),
      calories: dailyLog.calories,
      proteinGrams: dailyLog.proteinGrams,
      carbsGrams: dailyLog.carbsGrams,
      fatGrams: dailyLog.fatGrams,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left / Primary Column */}
      <div className="lg:col-span-7 space-y-5">
        {/* Dominant Focal Anchor: Today's Workout Berry Card */}
        <section className="rounded-3xl bg-[#BF3F58] dark:bg-[#B23650] text-white p-6 sm:p-8 shadow-sm">
          <p className="text-xs font-semibold tracking-wider text-white/85 uppercase mb-2">
            {t('todaysWorkout')}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance mb-2">
            {programTitle}
          </h1>
          <p className="text-sm text-white/90 mb-6 tabular-nums">
            <span>{exerciseCount} {t('exercisesWord')}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{estMinutes} {t('minWord')}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{programSubtitle}</span>
          </p>
          <button
            type="button"
            onClick={onStartWorkout}
            className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-white text-[#BF3F58] font-bold text-base hover:bg-[#FDF7F8] active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
          >
            {t('startWorkout')}
          </button>
        </section>

        {/* From Your Coach Note */}
        <section className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-6">
          <p className="text-xs font-bold tracking-wider uppercase text-[#BF3F58] dark:text-[#E05C77] mb-2.5">
            {t('fromYourCoach')}
          </p>
          <p className="text-[15px] leading-relaxed text-[#1B1718] dark:text-[#F7F3F4]">
            {coachNote || 'Keep your tempo controlled and focus on full range of motion.'}
          </p>
        </section>
      </div>

      {/* Right / Secondary Column */}
      <div className="lg:col-span-5 space-y-5">
        {/* Three Progress Rings */}
        <section className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-6">
          <div className="grid grid-cols-3 gap-3 mb-5">
            <ProgressRing
              progress={waterPct}
              valueLabel={`${dailyLog.waterLiters} / ${client.waterTargetLiters} L`}
              caption={t('water')}
            />
            <ProgressRing
              progress={stepsPct}
              valueLabel={dailyLog.steps.toLocaleString()}
              caption={t('steps')}
            />
            <ProgressRing
              progress={caloriesPct}
              valueLabel={dailyLog.calories.toLocaleString()}
              caption={t('calories')}
            />
          </div>

          <div className="pt-4 border-t border-[#F0E2E5] dark:border-[#2B252E] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleQuickWater}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FBF0F2] dark:bg-[#261D22] text-[#BF3F58] dark:text-[#E05C77] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <Droplets className="w-3.5 h-3.5 shrink-0" />
              <span>{t('addWater')}</span>
            </button>
            <button
              type="button"
              onClick={handleQuickSteps}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF1F3] dark:bg-[#221E25] text-[#1B1718] dark:text-[#F7F3F4] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <Footprints className="w-3.5 h-3.5 shrink-0" />
              <span>{t('addSteps')}</span>
            </button>
          </div>
        </section>

        {/* Streak & Weekly Check-In Pair */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-5">
            <div className="text-3xl font-bold text-[#BF3F58] dark:text-[#E05C77] tabular-nums mb-1">
              {client.streakDays}
            </div>
            <div className="text-xs sm:text-sm text-[#6B6063] dark:text-[#A89CA1]">
              {t('dayStreak')}
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-5">
            <div className="text-3xl font-bold text-[#1B1718] dark:text-[#F7F3F4] mb-1">
              {client.checkInDay}
            </div>
            <div className="text-xs sm:text-sm text-[#6B6063] dark:text-[#A89CA1]">
              {t('weeklyCheckinDue')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
