import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Language, ProgressCheckin } from '../types';
import { getT } from '../i18n';
import { ToqaLogo } from './ToqaLogo';

interface ProgressViewProps {
  lang: Language;
  checkins: ProgressCheckin[];
  onAddCheckin: (checkin: {
    weekLabel: string;
    weightKg: number;
    waistCm: number;
    notes: string;
    weightDeltaKg?: number;
    durationWeeks?: number;
  }) => Promise<void>;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  lang,
  checkins,
  onAddCheckin,
}) => {
  const t = getT(lang);
  const [showForm, setShowForm] = useState(false);
  const [weekLabel, setWeekLabel] = useState(`Week ${checkins.length + 1}`);
  const [weightKg, setWeightKg] = useState('61.5');
  const [waistCm, setWaistCm] = useState('70');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const featured = checkins[0];
  const deltaKg = featured?.weightDeltaKg ?? -14;
  const durationWeeks = featured?.durationWeeks ?? 12;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onAddCheckin({
        weekLabel: weekLabel.trim() || `Week ${checkins.length + 1}`,
        weightKg: Number(weightKg) || 65,
        waistCm: Number(waistCm) || 75,
        notes: notes.trim(),
        weightDeltaKg: deltaKg,
        durationWeeks,
      });
      setNotes('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[#1B1718] dark:text-[#F7F3F4]">
          {t('transformationTitle')}
        </h1>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-sm font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{t('logCheckin')}</span>
        </button>
      </div>

      {/* Page 3 Mockup: Before & After Transformation Showcase */}
      <section className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-6 sm:p-8 text-center">
        <div className="flex justify-center mb-5">
          <ToqaLogo size="md" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
          {/* BEFORE Card */}
          <div className="relative pb-4">
            <div className="aspect-[3/4] rounded-3xl border-[3px] border-[#E79AA9] dark:border-[#9E4E60] bg-[#8E8E90] dark:bg-[#3A373D] flex flex-col items-center justify-center p-5 text-white">
              <svg viewBox="0 0 80 120" className="w-16 h-24 opacity-40 mb-3" fill="none">
                <circle cx="40" cy="24" r="12" stroke="currentColor" strokeWidth="3" />
                <path d="M22 52 C22 42 58 42 58 52 L54 90 L26 90 Z" stroke="currentColor" strokeWidth="3" />
              </svg>
              <span className="text-sm font-medium">{t('clientPhotoBefore')}</span>
            </div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 px-6 py-2 rounded-full bg-[#1B1718] text-white text-xs font-bold tracking-wider uppercase border-2 border-[#E79AA9]">
              {t('beforeBadge')}
            </div>
          </div>

          {/* AFTER Card */}
          <div className="relative pb-4">
            <div className="aspect-[3/4] rounded-3xl border-[3px] border-[#E79AA9] dark:border-[#9E4E60] bg-[#ECC2CC] dark:bg-[#492833] flex flex-col items-center justify-center p-5 text-[#6D3241] dark:text-[#F6D7DF]">
              <svg viewBox="0 0 80 120" className="w-16 h-24 opacity-50 mb-3" fill="none">
                <circle cx="40" cy="24" r="12" stroke="currentColor" strokeWidth="3" />
                <path d="M26 50 C26 42 54 42 54 50 L49 90 L31 90 Z" stroke="currentColor" strokeWidth="3" />
              </svg>
              <span className="text-sm font-medium">{t('clientPhotoAfter')}</span>
            </div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 px-6 py-2 rounded-full bg-[#BF3F58] text-white text-xs font-bold tracking-wider uppercase border-2 border-[#E79AA9]">
              {t('afterBadge')}
            </div>
          </div>
        </div>

        {/* Transformation Summary Numbers */}
        <div className="mt-8 flex items-center justify-center gap-10 sm:gap-16">
          <div>
            <div className="text-3xl sm:text-4xl font-bold text-[#BF3F58] dark:text-[#E05C77] tabular-nums">
              {deltaKg} {t('weightUnit')}
            </div>
            <div className="text-sm text-[#6B6063] dark:text-[#A89CA1] mt-1">{t('weightLabel')}</div>
          </div>
          <div>
            <div className="text-3xl sm:text-4xl font-bold text-[#BF3F58] dark:text-[#E05C77] tabular-nums">
              {durationWeeks} {t('weeksLabel')}
            </div>
            <div className="text-sm text-[#6B6063] dark:text-[#A89CA1] mt-1">{t('withToqa')}</div>
          </div>
        </div>

        <p className="mt-6 text-xs text-[#6B6063] dark:text-[#A89CA1]">{t('resultsVary')}</p>
      </section>

      {/* Check-in Logger Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1.5">
                {t('weekLabel')}
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={weekLabel}
                onChange={(e) => setWeekLabel(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1.5">
                {t('currentWeight')}
              </label>
              <input
                type="number"
                step="0.1"
                min={20}
                max={400}
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3.5 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1.5">
                {t('waistCm')}
              </label>
              <input
                type="number"
                step="0.5"
                min={30}
                max={250}
                required
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3.5 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1.5">
              {t('checkinNotes')}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-[#6B6063] dark:text-[#A89CA1] cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? t('saving') : t('saveCheckin')}
            </button>
          </div>
        </form>
      )}

      {/* Check-in History */}
      <section className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-6">
        <h2 className="text-base font-bold text-[#1B1718] dark:text-[#F7F3F4] mb-4">
          {t('checkinHistory')}
        </h2>
        {checkins.length === 0 ? (
          <p className="text-sm text-[#6B6063] dark:text-[#A89CA1]">{t('noCheckins')}</p>
        ) : (
          <div className="divide-y divide-[#F0E2E5] dark:divide-[#2B252E]">
            {checkins.map((c) => (
              <div key={c.id} className="py-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm text-[#1B1718] dark:text-[#F7F3F4]">
                    {c.weekLabel}
                  </div>
                  {c.notes && (
                    <p className="text-xs text-[#6B6063] dark:text-[#A89CA1] mt-0.5">{c.notes}</p>
                  )}
                </div>
                <div className="text-sm font-mono-tabular font-semibold text-[#BF3F58] dark:text-[#E05C77]">
                  <span>{c.weightKg} {t('weightUnit')}</span>
                  <span className="mx-2 text-[#6B6063] dark:text-[#A89CA1]" aria-hidden="true">·</span>
                  <span className="text-[#1B1718] dark:text-[#F7F3F4]">{c.waistCm} cm</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
