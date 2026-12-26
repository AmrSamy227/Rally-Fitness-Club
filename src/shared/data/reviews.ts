/**
 * PREVIEW / LAYOUT PLACEHOLDER REVIEWS & SUCCESS STORIES.
 * Important: No real member said or did any of this yet.
 * Real reviews and transformation photos must only be published with explicit member consent.
 */
import type { BranchId } from './locations'

export type ReviewCategory = 'all' | 'first-visit' | 'coaches' | 'classes' | 'branches'

export type MemberReview = {
  id: string
  category: Exclude<ReviewCategory, 'all'>
  branchId: BranchId
  rating: number
  memberLabel: string
  headline: string
  quote: string
  context: string
  isDemoPreview: true
}

export type SuccessStory = {
  id: string
  branchId: BranchId
  memberLabel: string
  goal: string
  duration: string
  challenge: string
  experience: string
  progress: string
  image: string
  alt: string
  focus: string
  isDemoPreview: true
}

export const reviewCategories: { id: ReviewCategory; label: string }[] = [
  { id: 'all', label: 'All feedback' },
  { id: 'first-visit', label: 'First visit' },
  { id: 'coaches', label: 'Coaches' },
  { id: 'classes', label: 'Classes' },
  { id: 'branches', label: 'Branch experience' },
]

export const branchRatings: { branchId: BranchId; score: string; countLabel: string; highlight: string }[] = [
  { branchId: 'zahraa-el-maadi', score: '4.9', countLabel: 'Preview layout', highlight: 'Strength floor & coaching' },
  { branchId: 'fifth-settlement', score: '4.9', countLabel: 'Preview layout', highlight: 'Sauna, cycling & turf' },
  { branchId: 'heliopolis', score: '4.8', countLabel: 'Preview layout', highlight: 'Cycling studio & pace' },
  { branchId: 'sheikh-zayed-october', score: '4.9', countLabel: 'Preview layout', highlight: 'Cardio deck & lounge' },
  { branchId: 'alexandria', score: '4.8', countLabel: 'Preview layout', highlight: 'Community & mobility' },
]

export const reviews: MemberReview[] = [
  {
    id: 'rev-1',
    category: 'first-visit',
    branchId: 'fifth-settlement',
    rating: 5,
    memberLabel: 'Sample Member · Fifth Settlement',
    headline: 'Walked in nervous, left with a clear plan',
    quote:
      'Nobody pushed a hard sales pitch on day one. A coach walked me through the floor, set my baseline InBody, and wrote my first two weeks down.',
    context: 'First visit & onboarding preview',
    isDemoPreview: true,
  },
  {
    id: 'rev-2',
    category: 'coaches',
    branchId: 'zahraa-el-maadi',
    rating: 5,
    memberLabel: 'Sample Member · Zahraa El Maadi',
    headline: 'Coaching that actually watches your form',
    quote:
      'Even in a busy evening session, the coaches check barbell setup and pacing instead of just counting reps from across the room.',
    context: 'Strength & conditioning preview',
    isDemoPreview: true,
  },
  {
    id: 'rev-3',
    category: 'classes',
    branchId: 'heliopolis',
    rating: 5,
    memberLabel: 'Sample Member · Heliopolis',
    headline: 'The 7 AM cycling room wakes up the whole week',
    quote:
      'Consistent playlist, clear cadence cues, and a cold towel ready right after. Booking takes two taps and the room starts on time.',
    context: 'Indoor cycling preview',
    isDemoPreview: true,
  },
  {
    id: 'rev-4',
    category: 'branches',
    branchId: 'sheikh-zayed-october',
    rating: 5,
    memberLabel: 'Sample Member · Sheikh Zayed',
    headline: 'Having a personal locker changes how often you train',
    quote:
      'Leaving shoes and wraps in my own locker removed every excuse to skip a session after work. Sauna after leg day is a bonus.',
    context: 'Facilities & locker preview',
    isDemoPreview: true,
  },
  {
    id: 'rev-5',
    category: 'classes',
    branchId: 'alexandria',
    rating: 5,
    memberLabel: 'Sample Member · Alexandria',
    headline: 'Mobility & functional classes that carry into daily life',
    quote:
      'Two months of mobility and kettlebell work fixed the lower-back stiffness I had from sitting at a desk all day.',
    context: 'Mobility & functional preview',
    isDemoPreview: true,
  },
  {
    id: 'rev-6',
    category: 'first-visit',
    branchId: 'zahraa-el-maadi',
    rating: 5,
    memberLabel: 'Sample Member · Zahraa El Maadi',
    headline: 'Clean changing rooms and zero guesswork',
    quote:
      'Card check-in, clean showers, and coaches who actually remember your name by your third session.',
    context: 'First week experience preview',
    isDemoPreview: true,
  },
]

export const successStories: SuccessStory[] = [
  {
    id: 'story-strength',
    branchId: 'zahraa-el-maadi',
    memberLabel: 'Sample Journey 01 · Starter',
    goal: 'Build foundational strength & confidence on the barbell',
    duration: '6 months',
    challenge: 'Zero prior gym experience and hesitation around free weights.',
    experience: 'Started with 2 guided evening sessions a week and monthly InBody check-ins.',
    progress: 'Progressed from an empty bar to bodyweight deadlifts and consistent 3x/week training.',
    image: 'https://cdn.magicpatterns.com/patterns/generated-images/0d7888fa-f032-4ed7-94a9-c6252caab7bc.jpg',
    alt: 'A woman lifting a barbell from the floor',
    focus: 'object-[62%_30%]',
    isDemoPreview: true,
  },
  {
    id: 'story-endurance',
    branchId: 'fifth-settlement',
    memberLabel: 'Sample Journey 02 · Comeback',
    goal: 'Rebuild cardiovascular stamina after years away from training',
    duration: '6 months',
    challenge: 'Shortness of breath, busy work schedule, and knee stiffness.',
    experience: 'Combined 20-minute morning walks, run-walk intervals, and Monday mobility sessions.',
    progress: 'Completed a continuous 5 km run with the morning group and reduced resting heart rate.',
    image: 'https://cdn.magicpatterns.com/patterns/generated-images/3f77eebc-1e87-49a5-b5e9-14163ce1bb96.jpg',
    alt: 'A man in his forties smiling as he runs on a treadmill',
    focus: 'object-[50%_20%]',
    isDemoPreview: true,
  },
  {
    id: 'story-community',
    branchId: 'heliopolis',
    memberLabel: 'Sample Journey 03 · Regular',
    goal: 'Stay consistent with group classes and improve conditioning',
    duration: '6 months',
    challenge: 'Struggled to stay motivated when training alone.',
    experience: 'Booked one weekly cycling class at first, then built a regular Tuesday/Thursday crew.',
    progress: 'Moved from the back row to leading pace in the front row alongside two friends.',
    image: 'src/Public/images/shop/85e4b661-de17-4478-bce3-f0bf0f7514f0.jpg',
    alt: 'A woman in a white sports hijab riding an indoor bike',
    focus: 'object-[60%_30%]',
    isDemoPreview: true,
  },
]
