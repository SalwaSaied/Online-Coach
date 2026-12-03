import React, { useEffect, useState } from 'react';
import { Check, FileDown, Pause, Play, RotateCcw, Video, ChevronLeft, ChevronRight } from 'lucide-react';
import { ClientProfile, ExerciseItem, ExerciseSet, Language } from '../types';
import { getT } from '../i18n';
import { exportWorkoutPlanPdf } from '../utils/workoutPdf';

interface WorkoutViewProps {
  lang: Language;
  client: ClientProfile;
  exercises: ExerciseItem[];
  onSaveSets: (exerciseId: string, sets: ExerciseSet[], formVideoNote?: string) => Promise<void>;
  onCompleteWorkout: () => Promise<void>;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  lang,
  client,
  exercises,
  onSaveSets,
  onCompleteWorkout,
}) => {
  const t = getT(lang);
  const [index, setIndex] = useState(0);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [timerLeft, setTimerLeft] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formNoteDraft, setFormNoteDraft] = useState('');
  const [completedBanner, setCompletedBanner] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const safeIndex = Math.min(index, Math.max(0, exercises.length - 1));
  const current = exercises[safeIndex];

  useEffect(() => {
    if (current) {
      setTimerLeft(current.restSeconds || 90);
      setTimerRunning(false);
      setIsPreviewPlaying(false);
      setFormNoteDraft(current.formVideoNote || '');
    }
  }, [current?.id]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  if (!current) {
    return (
      <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-10 text-center text-sm text-[#6B6063] dark:text-[#A89CA1]">
        {t('noExercises')}
      </div>
    );
  }

  const exerciseName = lang === 'ar' && current.nameAr ? current.nameAr : current.name;
  const coachNote = lang === 'ar' && current.coachNoteAr ? current.coachNoteAr : current.coachNote;

  const handleSetFieldChange = (setIdx: number, field: 'kg' | 'reps', value: string) => {
    const nextSets = current.sets.map((s, idx) =>
      idx === setIdx ? { ...s, [field]: value } : s
    );
    void onSaveSets(current.id, nextSets);
  };

  const handleToggleComplete = async (setIdx: number) => {
    const nextSets = current.sets.map((s, idx) =>
      idx === setIdx ? { ...s, completed: !s.completed } : s
    );
    await onSaveSets(current.id, nextSets);
    if (!current.sets[setIdx].completed) {
      setTimerLeft(current.restSeconds || 90);
      setTimerRunning(true);
    }
  };

  const handleFormNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSets(current.id, current.sets, formNoteDraft);
    setFormModalOpen(false);
  };

  const handleNextOrFinish = async () => {
    if (safeIndex < exercises.length - 1) {
      setIndex(safeIndex + 1);
    } else {
      await onCompleteWorkout();
      setCompletedBanner(true);
      window.setTimeout(() => setCompletedBanner(false), 3500);
    }
  };

  const handleExportPdf = async () => {
    if (exportingPdf || exercises.length === 0) return;
    setExportingPdf(true);
    try {
      await exportWorkoutPlanPdf({ client, exercises, lang });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Title Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wider uppercase text-[#BF3F58] dark:text-[#E05C77] mb-1">
            {t('exerciseOf', { current: safeIndex + 1, total: exercises.length })}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1B1718] dark:text-[#F7F3F4] text-balance">
            {exerciseName}
          </h1>
        </div>

        {/* Export PDF + Exercise Stepper Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="min-h-[36px] px-3.5 rounded-xl bg-white dark:bg-[#19161B] border border-[#E6D4D8] dark:border-[#322B35] text-xs font-semibold text-[#1B1718] dark:text-[#F7F3F4] hover:border-[#BF3F58] dark:hover:border-[#D9536F] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <FileDown className="w-3.5 h-3.5 text-[#BF3F58] dark:text-[#E05C77] shrink-0" />
            <span>{exportingPdf ? t('exportingPdf') : t('exportPdf')}</span>
          </button>

          <div className="flex items-center gap-1.5">
            {exercises.map((ex, idx) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`${idx + 1}. ${ex.name}`}
                className={`min-w-[36px] min-h-[36px] px-2.5 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                  idx === safeIndex
                    ? 'bg-[#BF3F58] dark:bg-[#D9536F] text-white'
                    : 'bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] text-[#6B6063] dark:text-[#A89CA1] hover:text-[#1B1718] dark:hover:text-[#F7F3F4]'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>
      </div>

      {completedBanner && (
        <div className="rounded-2xl bg-[#ECFDF5] dark:bg-[#132A20] border border-[#A7F3D0] dark:border-[#1E4D37] px-4 py-3 text-sm font-medium text-[#065F46] dark:text-[#6EE7B7]">
          {t('workoutCompletedToast')}
        </div>
      )}

      {/* Main Split on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Video / Form Demonstration Stage + Coach Note */}
        <div className="lg:col-span-5 space-y-4">
          {(() => {
            const rawUrl = (current.videoUrl || '').trim();
            let embed: { kind: 'iframe' | 'video'; src: string } | null = null;
            if (/^https?:\/\//i.test(rawUrl)) {
              const ytMatch = rawUrl.match(
                /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,15})/
              );
              const vimeoMatch = rawUrl.match(/vimeo\.com\/(\d+)/);
              if (ytMatch) {
                embed = {
                  kind: 'iframe',
                  src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&autoplay=1`,
                };
              } else if (vimeoMatch) {
                embed = {
                  kind: 'iframe',
                  src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
                };
              } else {
                embed = { kind: 'video', src: rawUrl };
              }
            }

            if (embed && isPreviewPlaying) {
              return (
                <div className="relative rounded-3xl bg-[#161317] text-white overflow-hidden aspect-[16/10]">
                  {embed.kind === 'iframe' ? (
                    <iframe
                      src={embed.src}
                      title={exerciseName}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      src={embed.src}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              );
            }

            return (
              <div className="relative rounded-3xl bg-[#161317] text-white overflow-hidden aspect-[16/10] flex flex-col items-center justify-center p-6">
                {/* Subtle Form Biomechanics SVG Diagram */}
                <svg
                  viewBox="0 0 260 130"
                  className={`w-full max-w-[230px] mb-2 transition-transform duration-500 ${
                    isPreviewPlaying ? 'scale-105' : 'scale-100'
                  }`}
                  fill="none"
                >
                  <line x1="40" y1="95" x2="220" y2="95" stroke="#3D343F" strokeWidth="4" strokeLinecap="round" />
                  <line x1="65" y1="95" x2="65" y2="115" stroke="#3D343F" strokeWidth="4" strokeLinecap="round" />
                  <line x1="195" y1="95" x2="195" y2="115" stroke="#3D343F" strokeWidth="4" strokeLinecap="round" />
                  <line x1="78" y1="86" x2="155" y2="86" stroke="#F7F3F4" strokeWidth="6" strokeLinecap="round" />
                  <circle cx="64" cy="83" r="8" fill="#F7F3F4" />
                  <g className={isPreviewPlaying ? 'translate-y-[-14px] transition-transform duration-700' : 'transition-transform duration-500'}>
                    <line x1="115" y1="86" x2="115" y2="48" stroke="#E05C77" strokeWidth="4" strokeLinecap="round" />
                    <line x1="70" y1="48" x2="160" y2="48" stroke="#F7F3F4" strokeWidth="3.5" strokeLinecap="round" />
                    <rect x="64" y="38" width="8" height="20" rx="2" fill="#BF3F58" />
                    <rect x="158" y="38" width="8" height="20" rx="2" fill="#BF3F58" />
                  </g>
                </svg>

                <button
                  type="button"
                  onClick={() => setIsPreviewPlaying((v) => !v)}
                  aria-label={embed ? t('watchCoachVideo') : isPreviewPlaying ? t('demoPause') : t('demoPlay')}
                  className="w-14 h-14 rounded-full bg-[#BF3F58] hover:bg-[#D24B65] text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  {isPreviewPlaying ? (
                    <Pause className="w-6 h-6 fill-current" />
                  ) : (
                    <Play className="w-6 h-6 fill-current ms-0.5" />
                  )}
                </button>

                <span className="mt-3 text-xs text-white/75 tracking-wide">
                  {embed ? t('watchCoachVideo') : isPreviewPlaying ? t('demoPause') : t('demoPlay')} · {t('tempoLabel')} {current.tempo}
                </span>
              </div>
            );
          })()}

          {/* Coach Note Tinted Callout */}
          <div className="rounded-2xl bg-[#FBF0F2] dark:bg-[#241A1F] border border-[#F3DCE1] dark:border-[#392730] px-5 py-4">
            <p className="text-sm leading-relaxed text-[#3A2D31] dark:text-[#F0E6E9]">
              <span className="font-bold text-[#BF3F58] dark:text-[#E05C77]">
                {t('coachNotePrefix')}{' '}
              </span>
              {coachNote}
            </p>
            {current.formVideoNote && (
              <p className="mt-2 pt-2 border-t border-[#F0D5DB] dark:border-[#3A2931] text-xs text-[#6B6063] dark:text-[#A89CA1]">
                {t('formVideoSent')}: {current.formVideoNote}
              </p>
            )}
          </div>
        </div>

        {/* Right: Set Logger Table & Actions */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-5 sm:p-6">
            {/* Table Header */}
            <div className="grid grid-cols-[40px_1fr_76px_76px_48px] sm:grid-cols-[48px_1fr_92px_92px_52px] gap-2.5 items-center pb-3 text-[11px] font-bold tracking-wider uppercase text-[#6B6063] dark:text-[#A89CA1]">
              <div>{t('setCol')}</div>
              <div>{t('prevCol')}</div>
              <div className="text-center">{t('kgCol')}</div>
              <div className="text-center">{t('repsCol')}</div>
              <div />
            </div>

            {/* Set Rows */}
            <div className="space-y-2.5">
              {current.sets.map((setRow, sIdx) => (
                <div
                  key={setRow.setNumber}
                  className="grid grid-cols-[40px_1fr_76px_76px_48px] sm:grid-cols-[48px_1fr_92px_92px_52px] gap-2.5 items-center"
                >
                  <div className="font-bold text-sm tabular-nums text-[#1B1718] dark:text-[#F7F3F4] ps-1">
                    {setRow.setNumber}
                  </div>
                  <div className="text-sm text-[#6B6063] dark:text-[#A89CA1] font-mono-tabular truncate">
                    {setRow.prev || '—'}
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={setRow.kg}
                    placeholder="—"
                    aria-label={`Set ${setRow.setNumber} kg`}
                    onChange={(e) => handleSetFieldChange(sIdx, 'kg', e.target.value)}
                    className="h-11 w-full rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] text-center font-bold text-sm font-mono-tabular text-[#1B1718] dark:text-[#F7F3F4] focus:outline-none focus:ring-2 focus:ring-[#BF3F58]"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={setRow.reps}
                    placeholder="—"
                    aria-label={`Set ${setRow.setNumber} reps`}
                    onChange={(e) => handleSetFieldChange(sIdx, 'reps', e.target.value)}
                    className="h-11 w-full rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] text-center font-bold text-sm font-mono-tabular text-[#1B1718] dark:text-[#F7F3F4] focus:outline-none focus:ring-2 focus:ring-[#BF3F58]"
                  />
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(sIdx)}
                    aria-label={`Complete set ${setRow.setNumber}`}
                    className={`h-11 w-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                      setRow.completed
                        ? 'bg-[#BF3F58] dark:bg-[#D9536F] text-white'
                        : 'bg-[#E5E2E3] dark:bg-[#2D2830] text-[#6B6063] dark:text-[#A89CA1] hover:bg-[#D6D1D3] dark:hover:bg-[#3A333E]'
                    }`}
                  >
                    <Check className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Interactive Rest Timer + Tempo Footer */}
            <div className="mt-5 pt-4 border-t border-[#F0E2E5] dark:border-[#2B252E] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-[#6B6063] dark:text-[#A89CA1] font-mono-tabular">
                <span>{t('restTimer')}: </span>
                <span className="font-bold text-[#1B1718] dark:text-[#F7F3F4]">
                  {formatTimer(timerLeft)}
                </span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{t('tempoLabel')} {current.tempo}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FBF0F2] dark:bg-[#261D22] text-[#BF3F58] dark:text-[#E05C77] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {timerRunning ? t('pauseTimer') : t('startTimer')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerLeft(current.restSeconds || 90);
                  }}
                  aria-label={t('resetTimer')}
                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-[#F0E2E5] dark:border-[#322B35] text-[#6B6063] dark:text-[#A89CA1] hover:text-[#1B1718] dark:hover:text-[#F7F3F4] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Primary Action Row */}
          <div className="flex flex-wrap items-center gap-3">
            {safeIndex > 0 && (
              <button
                type="button"
                onClick={() => setIndex(safeIndex - 1)}
                className="min-h-[48px] px-4 rounded-2xl border border-[#E6D4D8] dark:border-[#322B35] bg-white dark:bg-[#19161B] text-[#6B6063] dark:text-[#A89CA1] font-semibold text-sm inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {lang === 'ar' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                <span>{t('prevExercise')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setFormModalOpen(true)}
              className="flex-1 min-h-[48px] px-5 py-3 rounded-2xl border-2 border-[#BF3F58] dark:border-[#D9536F] text-[#BF3F58] dark:text-[#E05C77] font-bold text-sm hover:bg-[#FBF0F2] dark:hover:bg-[#261D22] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Video className="w-4 h-4 shrink-0" />
              <span>{t('sendFormVideo')}</span>
            </button>

            <button
              type="button"
              onClick={handleNextOrFinish}
              className="flex-1 min-h-[48px] px-5 py-3 rounded-2xl bg-[#BF3F58] dark:bg-[#D9536F] text-white font-bold text-sm hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
            >
              {safeIndex < exercises.length - 1 ? t('nextExercise') : t('finishWorkout')}
            </button>
          </div>
        </div>
      </div>

      {/* Form Video Note Modal */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleFormNoteSubmit}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-[#1B1718] dark:text-[#F7F3F4]">
              {t('sendFormVideo')}
            </h3>
            <p className="text-sm text-[#6B6063] dark:text-[#A89CA1]">{t('formVideoDesc')}</p>
            <textarea
              rows={3}
              required
              maxLength={200}
              value={formNoteDraft}
              onChange={(e) => setFormNoteDraft(e.target.value)}
              placeholder={t('formVideoPlaceholder')}
              className="w-full rounded-2xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] p-3 text-sm text-[#1B1718] dark:text-[#F7F3F4] focus:outline-none focus:ring-2 focus:ring-[#BF3F58]"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-[#6B6063] dark:text-[#A89CA1] cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-sm font-semibold cursor-pointer"
              >
                {t('submitFormCheck')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
