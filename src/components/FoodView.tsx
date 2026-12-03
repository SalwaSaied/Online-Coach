import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ClientProfile, DailyLog, Language, MealEntry, MealType } from '../types';
import { getT } from '../i18n';

interface FoodViewProps {
  lang: Language;
  client: ClientProfile;
  dailyLog: DailyLog;
  meals: MealEntry[];
  todayKey: string;
  onAddMeal: (meal: {
    dateKey: string;
    mealType: MealType;
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }) => Promise<void>;
  onUpdateMeal: (
    oldMeal: MealEntry,
    updates: {
      mealType: MealType;
      name: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    }
  ) => Promise<void>;
  onDeleteMeal: (meal: MealEntry) => Promise<void>;
}

export const FoodView: React.FC<FoodViewProps> = ({
  lang,
  client,
  dailyLog,
  meals,
  todayKey,
  onAddMeal,
  onUpdateMeal,
  onDeleteMeal,
}) => {
  const t = getT(lang);
  const [showForm, setShowForm] = useState(false);
  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('450');
  const [protein, setProtein] = useState('35');
  const [carbs, setCarbs] = useState('45');
  const [fat, setFat] = useState('12');
  const [saving, setSaving] = useState(false);

  const todayMeals = meals.filter((m) => m.dateKey === todayKey);
  const remainingKcal = Math.max(0, client.caloriesTarget - dailyLog.calories);

  const openAddForm = () => {
    setEditingMeal(null);
    setMealType('breakfast');
    setName('');
    setCalories('450');
    setProtein('35');
    setCarbs('45');
    setFat('12');
    setShowForm(true);
  };

  const openEditForm = (meal: MealEntry) => {
    setEditingMeal(meal);
    setMealType(meal.mealType);
    setName(meal.name);
    setCalories(String(meal.calories));
    setProtein(String(meal.protein));
    setCarbs(String(meal.carbs));
    setFat(String(meal.fat));
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        mealType,
        name: name.trim(),
        calories: Number(calories) || 0,
        protein: Number(protein) || 0,
        carbs: Number(carbs) || 0,
        fat: Number(fat) || 0,
      };
      if (editingMeal) {
        await onUpdateMeal(editingMeal, payload);
      } else {
        await onAddMeal({ dateKey: todayKey, ...payload });
      }
      setName('');
      setEditingMeal(null);
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1B1718] dark:text-[#F7F3F4]">
            {t('nutritionTitle')}
          </h1>
          <p className="text-sm text-[#6B6063] dark:text-[#A89CA1]">{t('nutritionSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => (showForm && !editingMeal ? setShowForm(false) : openAddForm())}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-sm font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{t('addMeal')}</span>
        </button>
      </div>

      {/* Macro Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-5">
          <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">{t('calories')}</div>
          <div className="text-2xl font-bold tabular-nums text-[#BF3F58] dark:text-[#E05C77]">
            {dailyLog.calories.toLocaleString()}
            <span className="text-xs font-normal text-[#6B6063] dark:text-[#A89CA1]">
              {' '}/ {client.caloriesTarget.toLocaleString()}
            </span>
          </div>
          <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] mt-1 tabular-nums">
            {remainingKcal.toLocaleString()} {t('kcalRemaining')}
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-5">
          <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">{t('protein')}</div>
          <div className="text-2xl font-bold tabular-nums text-[#1B1718] dark:text-[#F7F3F4]">
            {dailyLog.proteinGrams}g
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-5">
          <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">{t('carbs')}</div>
          <div className="text-2xl font-bold tabular-nums text-[#1B1718] dark:text-[#F7F3F4]">
            {dailyLog.carbsGrams}g
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-5">
          <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">{t('fat')}</div>
          <div className="text-2xl font-bold tabular-nums text-[#1B1718] dark:text-[#F7F3F4]">
            {dailyLog.fatGrams}g
          </div>
        </div>
      </div>

      {/* Add / Edit Meal Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] p-6 space-y-4"
        >
          <div className="text-sm font-bold text-[#1B1718] dark:text-[#F7F3F4]">
            {editingMeal ? t('editMeal') : t('addMeal')}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1.5">
                {t('mealName')}
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3.5 text-sm text-[#1B1718] dark:text-[#F7F3F4]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#6B6063] dark:text-[#A89CA1] mb-1.5">
                {t('mealType')}
              </label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3.5 text-sm text-[#1B1718] dark:text-[#F7F3F4]"
              >
                <option value="breakfast">{t('breakfast')}</option>
                <option value="lunch">{t('lunch')}</option>
                <option value="dinner">{t('dinner')}</option>
                <option value="snack">{t('snack')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">{t('calories')}</label>
              <input
                type="number"
                min={0}
                max={5000}
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">{t('protein')} (g)</label>
              <input
                type="number"
                min={0}
                max={500}
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">{t('carbs')} (g)</label>
              <input
                type="number"
                min={0}
                max={500}
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6B6063] dark:text-[#A89CA1] mb-1">{t('fat')} (g)</label>
              <input
                type="number"
                min={0}
                max={500}
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-3 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingMeal(null);
              }}
              className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-[#6B6063] dark:text-[#A89CA1] cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-xl bg-[#BF3F58] dark:bg-[#D9536F] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? t('saving') : editingMeal ? t('updateMeal') : t('saveMeal')}
            </button>
          </div>
        </form>
      )}

      {/* Logged Meals List */}
      <section className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] divide-y divide-[#F0E2E5] dark:divide-[#2B252E]">
        {todayMeals.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6B6063] dark:text-[#A89CA1]">
            {t('noMealsToday')}
          </div>
        ) : (
          todayMeals.map((meal) => (
            <div key={meal.id} className="flex items-center justify-between gap-4 px-6 py-4">
              <div className="min-w-0">
                <div className="text-xs text-[#BF3F58] dark:text-[#E05C77] font-semibold uppercase tracking-wide">
                  {t(meal.mealType)}
                </div>
                <div className="font-semibold text-[#1B1718] dark:text-[#F7F3F4] truncate">
                  {meal.name}
                </div>
                <div className="text-xs text-[#6B6063] dark:text-[#A89CA1] tabular-nums mt-0.5">
                  <span>{meal.calories} kcal</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>P {meal.protein}g</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>C {meal.carbs}g</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>F {meal.fat}g</span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditForm(meal)}
                  aria-label={t('editMeal')}
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#6B6063] dark:text-[#A89CA1] hover:text-[#1B1718] dark:hover:text-[#F7F3F4] hover:bg-[#FAF1F3] dark:hover:bg-[#241F27] transition-colors cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMeal(meal)}
                  aria-label={t('delete')}
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#6B6063] dark:text-[#A89CA1] hover:text-[#BF3F58] dark:hover:text-[#E05C77] hover:bg-[#FBF0F2] dark:hover:bg-[#261D22] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
};
