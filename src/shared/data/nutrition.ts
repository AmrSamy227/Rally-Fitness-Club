/**
 * RALLY Nutrition & Wellness — Demo coaches, programs, and Smart Meal Planner data.
 * Disclaimer: Meal planner outputs are general guidance only, not medical or therapeutic advice.
 */
import hanaPhoto from '../../Public/images/trainers/Hana.png'
import mariamPhoto from '../../Public/images/trainers/Mariam.png'
import yahyaPhoto from '../../Public/images/trainers/Yahya.png'

export type NutritionCoach = {
  id: string
  name: string
  role: string
  specialty: string
  credentials: string[]
  experience: string
  planTypes: string[]
  image: string
  alt: string
  focus: string
}

export type NutritionProgram = {
  id: string
  title: string
  subtitle: string
  summary: string
  focusPoints: string[]
  idealFor: string
}

export const nutritionCoaches: NutritionCoach[] = [
  {
    id: 'hana-ahmed',
    name: 'Hana Ahmed',
    role: 'Lead Sports Nutritionist',
    specialty: 'Body Recomposition & Performance Fueling',
    credentials: ['ISSN Sports Nutrition Specialist', 'B.Sc. Clinical Nutrition'],
    experience: '7 years coaching strength athletes & everyday lifters',
    planTypes: ['Body Recomposition', 'Muscle Gain', 'Balanced Lifestyle'],
    image: hanaPhoto,
    alt: 'Hana Ahmed holding a tablet and RALLY shaker bottle',
    focus: '50% 15%',
  },
  {
    id: 'yahya-ibrahim',
    name: 'Yahya Ibrahim',
    role: 'Fat Loss & Lifestyle Coach',
    specialty: 'Sustainable Weight Loss & Budget Home Meals',
    credentials: ['Precision Nutrition Level 2', 'Certified Conditioning Coach'],
    experience: '6 years helping busy professionals build sustainable habits',
    planTypes: ['Weight Loss', 'Budget-Friendly', 'Muscle Gain'],
    image: yahyaPhoto,
    alt: 'Yahya Ibrahim holding a meal prep container and nutrition clipboard',
    focus: '50% 15%',
  },
  {
    id: 'mariam-mostafa',
    name: 'Mariam Mostafa',
    role: 'Plant-Forward & Wellness Coach',
    specialty: 'Vegetarian Performance & Gut-Friendly Plans',
    credentials: ['Registered Dietitian (Demo)', 'Plant-Based Sports Nutrition Cert.'],
    experience: '6 years designing high-protein vegetarian & balanced plans',
    planTypes: ['Vegetarian', 'Balanced Lifestyle', 'Weight Loss'],
    image: mariamPhoto,
    alt: 'Mariam Mostafa holding a shaker and nutrition plan clipboard',
    focus: '50% 15%',
  },
]

export const nutritionPrograms: NutritionProgram[] = [
  {
    id: 'weight-loss',
    title: 'Weight Loss',
    subtitle: 'Fat loss without crash dieting',
    summary: 'Structured calorie deficit paired with high-protein Egyptian & everyday meals to protect muscle while dropping fat.',
    focusPoints: ['Sustainable 300–500 kcal deficit', 'High-satiety protein & fiber', 'Bi-weekly InBody checkpoints'],
    idealFor: 'Members targeting steady fat loss with zero extreme restrictions.',
  },
  {
    id: 'muscle-gain',
    title: 'Muscle Gain',
    subtitle: 'Clean surplus for strength',
    summary: 'Targeted carbohydrate timing around training sessions and consistent protein distribution across 3–5 meals.',
    focusPoints: ['Controlled lean surplus', 'Pre & post-workout fueling', 'Progressive strength pairing'],
    idealFor: 'Lifters focused on adding lean mass and improving gym output.',
  },
  {
    id: 'body-recomp',
    title: 'Body Recomposition',
    subtitle: 'Build muscle, drop fat',
    summary: 'Maintenance-level energy intake with macro cycling between heavy training days and recovery days.',
    focusPoints: ['Training vs. rest day macros', 'High protein retention', 'Monthly InBody tracking'],
    idealFor: 'Members looking to tighten waistlines while gaining strength.',
  },
  {
    id: 'vegetarian',
    title: 'Vegetarian',
    subtitle: 'Balanced plant-forward fuel',
    summary: 'Complete amino-acid combinations from lentils, beans, dairy, eggs, and plant proteins without hitting nutrient gaps.',
    focusPoints: ['Smart protein pairing', 'Iron & B12-conscious choices', 'Simple prep templates'],
    idealFor: 'Vegetarians who want athletic energy and strong recovery.',
  },
  {
    id: 'budget-friendly',
    title: 'Budget-Friendly',
    subtitle: 'Real home-cooked staples',
    summary: 'Built around affordable local staples — eggs, fava beans, chicken breast, rice, oats, and seasonal produce.',
    focusPoints: ['Zero expensive specialty foods', 'Local market grocery list', 'Batch-cook friendly'],
    idealFor: 'Students and families hitting fitness goals on a practical budget.',
  },
  {
    id: 'balanced-lifestyle',
    title: 'Balanced Lifestyle',
    subtitle: 'Long-term energy & consistency',
    summary: 'Flexible 80/20 structure designed for social weekends, work travel, and steady energy all week.',
    focusPoints: ['Flexible meal swaps', 'Hydration & recovery habits', 'No rigid food rules'],
    idealFor: 'Anyone wanting better daily energy and sustainable habits.',
  },
]

export type PlannerGoal = 'lose' | 'build' | 'maintain'
export type ActivityLevel = 'light' | 'moderate' | 'high'
export type BudgetLevel = 'budget' | 'standard' | 'flexible'
export type DietRestriction = 'none' | 'vegetarian' | 'dairy-free' | 'nut-free' | 'gluten-free'

export function calculateStarterPlan(input: {
  goal: PlannerGoal
  age: number
  heightCm: number
  weightKg: number
  activity: ActivityLevel
  mealsPerDay: 3 | 4 | 5
  budget: BudgetLevel
  restriction: DietRestriction
  dislikes: string
}) {
  // Mifflin-St Jeor neutral baseline estimate
  const bmr = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age
  const mult = input.activity === 'light' ? 1.35 : input.activity === 'moderate' ? 1.55 : 1.75
  const tdee = bmr * mult
  const delta = input.goal === 'lose' ? -400 : input.goal === 'build' ? 300 : 0
  const calories = Math.max(1350, Math.round((tdee + delta) / 50) * 50)

  const proteinG = Math.round(input.weightKg * (input.goal === 'lose' ? 2.0 : input.goal === 'build' ? 2.1 : 1.8))
  const fatG = Math.round((calories * 0.25) / 9)
  const carbsG = Math.max(80, Math.round((calories - proteinG * 4 - fatG * 9) / 4))

  const isVeg = input.restriction === 'vegetarian'
  const isDairyFree = input.restriction === 'dairy-free'

  const meals = [
    {
      slot: 'Breakfast',
      idea: isVeg
        ? isDairyFree
          ? 'Oats cooked with soy milk, chia seeds, banana, and peanut butter'
          : '3-egg omelette (or tofu scramble) with whole-grain baladi bread and fresh tomatoes'
        : isDairyFree
          ? '3 boiled eggs, foul medames with olive oil & lemon, and whole-grain toast'
          : '3-egg omelette with low-fat white cheese, whole-grain toast, and cucumber',
      swap: isVeg ? 'Swap for overnight oats with plant protein' : 'Swap for Greek yogurt + oats + berries',
    },
    {
      slot: 'Lunch',
      idea: isVeg
        ? 'Lentil & chickpea bowl with brown rice, roasted veggies, and tahini drizzle'
        : 'Grilled chicken breast (or lean beef), basmati rice, and large green salad',
      swap: isVeg ? 'Swap for grilled halloumi or bean pasta' : 'Swap for grilled tilapia/salmon + baked potato',
    },
    {
      slot: 'Dinner',
      idea: isVeg
        ? 'Kidney bean & quinoa salad with avocado and lemon-herb dressing'
        : isDairyFree
          ? 'Tuna salad with sweet corn, olive oil, and whole-wheat pita'
          : 'Cottage cheese (Gebna Qareesh) with olive oil, tomatoes, and 2 boiled eggs',
      swap: 'Swap for vegetable soup + lean protein source',
    },
  ]

  if (input.mealsPerDay >= 4) {
    meals.splice(2, 0, {
      slot: 'Pre / Post-Workout Snack',
      idea: isDairyFree
        ? 'Banana + 1 scoop plant protein shake in water'
        : '1 scoop whey protein + 1 banana or 2 rice cakes',
      swap: 'Swap for roasted chickpeas + apple',
    })
  }

  if (input.mealsPerDay === 5) {
    meals.push({
      slot: 'Evening Recovery',
      idea: input.restriction === 'nut-free' ? 'Apple slices + sunflower seed butter' : 'Handful of almonds + 1 serving fruit',
      swap: 'Swap for herbal tea + light protein snack',
    })
  }

  const groceryList = [
    isVeg ? 'Lentils, chickpeas, & black beans' : 'Chicken breast, lean beef, & canned tuna',
    isVeg ? 'Tofu or plant protein powder' : 'Eggs (1–2 cartons)',
    isDairyFree ? 'Unsweetened soy/almond milk' : 'Gebna Qareesh / Greek yogurt',
    'Basmati rice, oats, & whole-grain baladi bread',
    'Seasonal vegetables (tomatoes, cucumbers, spinach, peppers)',
    'Bananas, apples, lemons, & olive oil',
  ]

  const tips = [
    input.goal === 'lose'
      ? 'Keep protein high across every meal to stay full and preserve lean muscle.'
      : input.goal === 'build'
        ? 'Place most of your carbohydrates 60–90 minutes before and after training.'
        : 'Aim for consistent meal timing and 2.5–3L of water daily.',
    input.budget === 'budget'
      ? 'Batch-cook rice and proteins twice a week to cut both food waste and prep time.'
      : 'Use food swaps freely as long as protein and portion sizes stay similar.',
    input.dislikes.trim()
      ? `Note: Avoided/flagged "${input.dislikes.trim()}" — adjust swaps to your preference.`
      : 'Track how your energy feels in week 1–2 before making any adjustments.',
  ]

  return { calories, proteinG, carbsG, fatG, meals, groceryList, tips }
}
