'use client'

import React, { useMemo, useState } from 'react'
import { AlertCircle, Calculator, Check, ShoppingBasket, Sparkles } from 'lucide-react'

import {
  calculateStarterPlan,
  type ActivityLevel,
  type BudgetLevel,
  type DietRestriction,
  type PlannerGoal,
} from '../../shared/data/nutrition'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

/** Interactive RALLY Smart Meal Planner — free starter nutrition guide. */
export function SmartMealPlanner() {
  const { joinWith } = useJoin()
  const [goal, setGoal] = useState<PlannerGoal>('lose')
  const [age, setAge] = useState(26)
  const [heightCm, setHeightCm] = useState(175)
  const [weightKg, setWeightKg] = useState(78)
  const [activity, setActivity] = useState<ActivityLevel>('moderate')
  const [mealsPerDay, setMealsPerDay] = useState<3 | 4 | 5>(4)
  const [budget, setBudget] = useState<BudgetLevel>('standard')
  const [restriction, setRestriction] = useState<DietRestriction>('none')
  const [dislikes, setDislikes] = useState('')

  const plan = useMemo(
    () =>
      calculateStarterPlan({
        goal,
        age: Math.max(16, Math.min(80, age || 26)),
        heightCm: Math.max(130, Math.min(220, heightCm || 175)),
        weightKg: Math.max(40, Math.min(180, weightKg || 75)),
        activity,
        mealsPerDay,
        budget,
        restriction,
        dislikes,
      }),
    [goal, age, heightCm, weightKg, activity, mealsPerDay, budget, restriction, dislikes],
  )

  return (
    <Section id="meal-planner" tone="paper" edge="ink">
      <SectionHeading
        sectionId="meal-planner"
        title={
          <>
            Smart <span className="type-outline">meal planner</span>
          </>
        }
        intro="Build a free starter nutrition outline in under a minute — estimated daily calories, macro targets, sample meals, swaps, and a weekly grocery list."
      />

      <div className="mt-10 grid gap-10 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
        {/* Inputs */}
        <div className="rounded-[3px] border-2 border-fg bg-paper p-6 sm:p-8">
          <div className="flex items-center gap-2 border-b border-line pb-4">
            <Calculator aria-hidden="true" size={20} />
            <h3 className="type-display text-2xl">Your baseline</h3>
          </div>

          <div className="mt-6 grid gap-6">
            <div>
              <span className="type-label text-xs uppercase text-soft">1. Goal</span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    ['lose', 'Lose Weight'],
                    ['build', 'Build Muscle'],
                    ['maintain', 'Maintain'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setGoal(id)}
                    aria-pressed={goal === id}
                    className={`type-label min-h-11 cursor-pointer rounded-[3px] border-2 border-fg px-2 text-xs sm:text-sm ${
                      goal === id ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-flame'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <label className="grid gap-1.5 text-sm">
                <span className="type-label text-xs uppercase text-soft">Age</span>
                <input
                  type="number"
                  min={16}
                  max={80}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="min-h-11 rounded-[3px] border-2 border-fg bg-paper px-3 font-semibold text-fg"
                />
              </label>
              <label className="grid gap-1.5 text-sm">
                <span className="type-label text-xs uppercase text-soft">Height (cm)</span>
                <input
                  type="number"
                  min={130}
                  max={220}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="min-h-11 rounded-[3px] border-2 border-fg bg-paper px-3 font-semibold text-fg"
                />
              </label>
              <label className="grid gap-1.5 text-sm">
                <span className="type-label text-xs uppercase text-soft">Weight (kg)</span>
                <input
                  type="number"
                  min={40}
                  max={180}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="min-h-11 rounded-[3px] border-2 border-fg bg-paper px-3 font-semibold text-fg"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm">
                <span className="type-label text-xs uppercase text-soft">Activity level</span>
                <select
                  value={activity}
                  onChange={(e) => setActivity(e.target.value as ActivityLevel)}
                  className="min-h-11 rounded-[3px] border-2 border-fg bg-paper px-3 font-semibold text-fg"
                >
                  <option value="light">Light (1–2 workouts/wk)</option>
                  <option value="moderate">Moderate (3–4 workouts/wk)</option>
                  <option value="high">High (5+ workouts/wk)</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-sm">
                <span className="type-label text-xs uppercase text-soft">Meals per day</span>
                <select
                  value={mealsPerDay}
                  onChange={(e) => setMealsPerDay(Number(e.target.value) as 3 | 4 | 5)}
                  className="min-h-11 rounded-[3px] border-2 border-fg bg-paper px-3 font-semibold text-fg"
                >
                  <option value={3}>3 meals</option>
                  <option value={4}>4 meals (with snack)</option>
                  <option value={5}>5 meals</option>
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm">
                <span className="type-label text-xs uppercase text-soft">Allergies / dietary</span>
                <select
                  value={restriction}
                  onChange={(e) => setRestriction(e.target.value as DietRestriction)}
                  className="min-h-11 rounded-[3px] border-2 border-fg bg-paper px-3 font-semibold text-fg"
                >
                  <option value="none">No restrictions</option>
                  <option value="vegetarian">Vegetarian</option>
                  <option value="dairy-free">Dairy-free</option>
                  <option value="nut-free">Nut-free</option>
                  <option value="gluten-free">Gluten-conscious</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-sm">
                <span className="type-label text-xs uppercase text-soft">Food budget</span>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value as BudgetLevel)}
                  className="min-h-11 rounded-[3px] border-2 border-fg bg-paper px-3 font-semibold text-fg"
                >
                  <option value="budget">Budget-friendly (home staples)</option>
                  <option value="standard">Standard</option>
                  <option value="flexible">Flexible</option>
                </select>
              </label>
            </div>

            <label className="grid gap-1.5 text-sm">
              <span className="type-label text-xs uppercase text-soft">Foods you avoid (optional)</span>
              <input
                type="text"
                value={dislikes}
                onChange={(e) => setDislikes(e.target.value)}
                placeholder="e.g. tuna, mushrooms, spicy food"
                className="min-h-11 rounded-[3px] border-2 border-fg bg-paper px-3 text-fg placeholder:text-soft"
              />
            </label>
          </div>
        </div>

        {/* Starter Plan Output */}
        <div className="tone-ink rounded-[3px] border-2 border-fg bg-ink p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
            <span className="type-label inline-flex items-center gap-1.5 text-sm uppercase text-flame">
              <Sparkles aria-hidden="true" size={16} />
              Starter Nutrition Plan
            </span>
            <span className="text-xs text-soft">General estimate · Non-medical</span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-[3px] border border-line p-3.5">
              <span className="text-xs text-soft">Daily Target</span>
              <strong className="type-display mt-1 block text-2xl text-flame tabular-nums">{plan.calories}</strong>
              <span className="text-xs text-soft">kcal / day</span>
            </div>
            <div className="rounded-[3px] border border-line p-3.5">
              <span className="text-xs text-soft">Protein</span>
              <strong className="type-display mt-1 block text-2xl tabular-nums">{plan.proteinG}g</strong>
              <span className="text-xs text-soft">approx.</span>
            </div>
            <div className="rounded-[3px] border border-line p-3.5">
              <span className="text-xs text-soft">Carbs</span>
              <strong className="type-display mt-1 block text-2xl tabular-nums">{plan.carbsG}g</strong>
              <span className="text-xs text-soft">approx.</span>
            </div>
            <div className="rounded-[3px] border border-line p-3.5">
              <span className="text-xs text-soft">Fats</span>
              <strong className="type-display mt-1 block text-2xl tabular-nums">{plan.fatG}g</strong>
              <span className="text-xs text-soft">approx.</span>
            </div>
          </div>

          <div className="mt-6">
            <h4 className="type-label text-sm uppercase text-flame">Sample daily meals &amp; swaps</h4>
            <ul className="mt-3 grid gap-3">
              {plan.meals.map((m) => (
                <li key={m.slot} className="rounded-[3px] border border-line p-3.5">
                  <strong className="type-label text-sm">{m.slot}</strong>
                  <p className="mt-1 text-sm text-paper">{m.idea}</p>
                  <p className="mt-1 text-xs text-soft">{m.swap}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <h4 className="type-label flex items-center gap-1.5 text-sm uppercase text-flame">
                <ShoppingBasket aria-hidden="true" size={16} />
                Weekly grocery list
              </h4>
              <ul className="mt-2.5 grid gap-1.5 text-sm text-soft">
                {plan.groceryList.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check aria-hidden="true" size={15} className="mt-1 shrink-0 text-flame" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="type-label text-sm uppercase text-flame">Goal tips</h4>
              <ul className="mt-2.5 grid gap-2 text-sm text-soft">
                {plan.tips.map((tip) => (
                  <li key={tip}>• {tip}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2.5 rounded-[3px] border border-line p-3.5 text-xs text-soft">
            <AlertCircle aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-flame" />
            <p>
              For general guidance only — not a substitute for clinical assessment or medical nutrition therapy.
              Consult a specialist if you have medical conditions, allergies, or specific health needs.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <div>
              <strong className="type-label block text-lg">Want a more personalized plan?</strong>
              <span className="text-sm text-soft">Book a 1-on-1 Nutrition Coach for custom adjustments &amp; check-ins.</span>
            </div>
            <Button
              variant="flame"
              onClick={() =>
                joinWith({
                  about: `Nutrition Coach Consultation (${goal === 'lose' ? 'Weight Loss' : goal === 'build' ? 'Muscle Gain' : 'Balanced'} · ~${plan.calories} kcal)`,
                })
              }
              className="min-h-11"
            >
              Book Nutrition Coach
            </Button>
          </div>
        </div>
      </div>
    </Section>
  )
}
