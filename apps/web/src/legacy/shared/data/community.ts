/**
 * RALLY COMMUNITY & ENGAGEMENT — DEMO CONTENT.
 * All announcements, events, and sample member stories are illustrative placeholders
 * until the club's real community calendar and consented member stories are published.
 */
import { whatsappLink } from './club'

const image = (id: string) => `https://cdn.magicpatterns.com/patterns/generated-images/${id}.jpg`

export type EventCategory =
  | 'All'
  | 'Nutrition Workshops'
  | 'RALLY Fitness Days'
  | 'Group Training Events'
  | 'Fitness Challenges'
  | 'Wellness Workshops'
  | 'Community Gatherings'
  | 'Special Training Sessions'

export type CommunityEvent = {
  id: string
  title: string
  category: Exclude<EventCategory, 'All'>
  status: 'Upcoming' | 'Completed'
  date: string
  time: string
  branch: string
  summary: string
  details: string[]
  image: string
  alt: string
  focus: string
  featured?: boolean
}

export type ClubMoment = {
  id: string
  tag: string
  title: string
  caption: string
  image: string
  alt: string
  focus: string
}

export type EditorialStory = {
  id: string
  displayName: string
  branch: string
  headline: string
  goal: string
  duration: string
  intro: string
  experience: string
  milestone: string
  quote: string
  image: string
  alt: string
  focus: string
  isDemoPreview: true
}

export const eventCategories: EventCategory[] = [
  'All',
  'Nutrition Workshops',
  'RALLY Fitness Days',
  'Group Training Events',
  'Fitness Challenges',
  'Wellness Workshops',
  'Community Gatherings',
  'Special Training Sessions',
]

export const communityAnnouncements = [
  {
    id: 'ann-1',
    label: 'Club Note',
    title: 'Saturday Morning 5K Run Club',
    detail: 'Open-pace community run departing from Fifth Settlement every Saturday at 07:30 AM — all paces welcome.',
  },
  {
    id: 'ann-2',
    label: 'Workshop',
    title: 'Monthly InBody & Fueling Q&A',
    detail: 'Drop by the Member Lounge on the first Thursday of each month for open nutrition questions with our coaches.',
  },
  {
    id: 'ann-3',
    label: 'Community',
    title: 'Bring a Friend Fridays',
    detail: 'Members with guest passes can introduce a training partner to any scheduled morning or afternoon class.',
  },
]

export const clubMoments: ClubMoment[] = [
  {
    id: 'mom-1',
    tag: 'Group Training',
    title: 'Evening Strength Floor',
    caption: 'Barbells, chalk, and partners spotting each other through the final working sets.',
    image: image('ae01c164-d35b-475a-bb95-564a479f8210'),
    alt: 'Members training together on the strength floor lined with racks and dumbbells',
    focus: '70% 45%',
  },
  {
    id: 'mom-2',
    tag: 'Indoor Cycling',
    title: '7:00 AM Climb',
    caption: 'Lights low, orange wash up, forty bikes moving to the same cadence before the workday starts.',
    image: image('538adad2-b769-491f-ae44-588b4e9df6ba'),
    alt: 'Group indoor cycling class silhouetted against orange studio light',
    focus: '53% 50%',
  },
  {
    id: 'mom-3',
    tag: 'Functional Turf',
    title: 'Weekend Partner Sleds',
    caption: 'High-output turf intervals where newcomers and regulars share lanes and push the pace.',
    image: image('5dea13f6-63d9-4481-8ca5-32c27cc96034'),
    alt: 'Member driving a weighted sled across the functional turf lane',
    focus: '50% 50%',
  },
  {
    id: 'mom-4',
    tag: 'Recovery & Flow',
    title: 'Sunday Studio Mobility',
    caption: 'Slow breathwork and hip/shoulder flow to reset between heavy training blocks.',
    image: image('0d34a604-f901-4940-a0d9-62dc127ca72e'),
    alt: 'Group yoga and mobility session in a sunlit wooden studio',
    focus: '40% 50%',
  },
]

export const communityEvents: CommunityEvent[] = [
  {
    id: 'rally-fitness-day-cairo',
    title: 'RALLY Fitness Day · Open Floor & Team Relay',
    category: 'RALLY Fitness Days',
    status: 'Upcoming',
    date: 'Saturday, 16 Jan 2027',
    time: '09:00 AM – 02:00 PM',
    branch: 'Fifth Settlement (Proposed Flagship)',
    summary:
      'A full morning of team turf relays, strength technique clinics, mobility recovery, and healthy bar tastings open to members and guests.',
    details: [
      '09:00 AM — Warm-up & Mobility Flow on the Studio Deck',
      '10:15 AM — Mixed-Ability Team Sled & Erg Relay on the Functional Turf',
      '12:00 PM — Nutrition Q&A + Recovery Lounge Social',
      'Informational schedule (demo) — contact the club desk or WhatsApp to ask about attending.',
    ],
    image: image('5dea13f6-63d9-4481-8ca5-32c27cc96034'),
    alt: 'Athletes on the functional turf during RALLY Fitness Day',
    focus: '50% 50%',
    featured: true,
  },
  {
    id: 'nutrition-workshop-fuel',
    title: 'Smart Fueling for Strength & Fat Loss',
    category: 'Nutrition Workshops',
    status: 'Upcoming',
    date: 'Thursday, 28 Jan 2027',
    time: '06:30 PM – 08:00 PM',
    branch: 'Zahraa El Maadi (Proposed Club)',
    summary:
      'Practical breakdown of protein targets, budget-friendly Egyptian home meals, and how to read your InBody checkpoints.',
    details: [
      'Led by RALLY Nutrition & Wellness coaches',
      'Covers everyday meal prep, hydration, and pre/post-workout timing',
      'Open Q&A session in the Member Lounge',
    ],
    image: image('042b0bb0-8d56-48b2-b3fd-06824a9f322a'),
    alt: 'Club cardio and wellness lounge space',
    focus: '62% 50%',
  },
  {
    id: 'group-cycling-marathon',
    title: '90-Minute Endurance Cycling Ride',
    category: 'Group Training Events',
    status: 'Upcoming',
    date: 'Friday, 5 Feb 2027',
    time: '10:00 AM – 11:30 AM',
    branch: 'Heliopolis (Proposed Club)',
    summary:
      'Extended rhythm-and-climb ride led by our cycling coaching team, followed by cold towels and electrolytes.',
    details: [
      'Two-coach pacing format for steady endurance blocks',
      'Suitable for intermediate and returning riders',
      'Post-ride stretch in the Studio',
    ],
    image: image('538adad2-b769-491f-ae44-588b4e9df6ba'),
    alt: 'Indoor cycling room lit in orange',
    focus: '53% 50%',
  },
  {
    id: 'wellness-breath-mobility',
    title: 'Sunday Reset: Breathwork & Mobility',
    category: 'Wellness Workshops',
    status: 'Upcoming',
    date: 'Sunday, 14 Feb 2027',
    time: '11:00 AM – 12:30 PM',
    branch: 'Sheikh Zayed & October (Proposed Club)',
    summary:
      'Guided decompression workshop focused on thoracic mobility, hip health, and nervous-system recovery.',
    details: [
      'Led by RALLY Yoga & Mobility instructors',
      'Bring comfortable training wear; mats provided',
      'Ideal recovery companion to heavy lifting weeks',
    ],
    image: image('0d34a604-f901-4940-a0d9-62dc127ca72e'),
    alt: 'Sunlit yoga and mobility studio',
    focus: '36% 50%',
  },
  {
    id: 'alexandria-coastal-run',
    title: 'Alexandria Coastal 5K & Coffee Meetup',
    category: 'Community Gatherings',
    status: 'Completed',
    date: 'Saturday, 12 Dec 2026',
    time: '07:30 AM – 09:30 AM',
    branch: 'Alexandria (Proposed Club)',
    summary:
      'Morning community 5K along the corniche followed by coffee and mobility stretches with the Alexandria crew.',
    details: [
      'Three pace groups so everyone finished together',
      'Warm-down mobility session led by RALLY coaches',
      'Highlights captured for the club community wall',
    ],
    image: image('3f77eebc-1e87-49a5-b5e9-14163ce1bb96'),
    alt: 'Runners smiling during morning endurance session',
    focus: '50% 25%',
  },
  {
    id: 'winter-deadlift-clinic',
    title: 'Foundations Clinic: Hinge, Squat & Press',
    category: 'Special Training Sessions',
    status: 'Completed',
    date: 'Friday, 27 Nov 2026',
    time: '04:00 PM – 06:00 PM',
    branch: 'Zahraa El Maadi (Proposed Club)',
    summary:
      'Hands-on barbell technique clinic helping newer lifters build confidence with bracing, bar path, and tempo.',
    details: [
      'Small-group coaching stations on the Strength Floor',
      'Focused on safe setup and progressive loading',
      'Followed by open floor Q&A',
    ],
    image: image('ae01c164-d35b-475a-bb95-564a479f8210'),
    alt: 'Lifter setting up a barbell on the strength floor',
    focus: '71% 50%',
  },
  {
    id: 'six-week-consistency-challenge',
    title: '6-Week Consistency Challenge Wrap-Up',
    category: 'Fitness Challenges',
    status: 'Completed',
    date: 'Thursday, 19 Nov 2026',
    time: '07:00 PM – 09:00 PM',
    branch: 'Fifth Settlement (Proposed Flagship)',
    summary:
      'Celebrating members who showed up three times a week for six straight weeks with team workouts and club merch.',
    details: [
      'Focused on showing up consistently rather than extreme scores',
      'Team finisher workout on the Functional Turf',
      'Community celebration in the Member Lounge',
    ],
    image: image('3dd2bcd7-ab96-4ee9-92ed-2bfa060de9a8'),
    alt: 'Gym bench and towels prepared in the locker room',
    focus: '44% 50%',
  },
]

export const editorialStories: EditorialStory[] = [
  {
    id: 'story-nadia',
    displayName: 'Nadia (Sample Story)',
    branch: 'Zahraa El Maadi',
    headline: 'From nervous around free weights to pulling her own bodyweight',
    goal: 'Build foundational barbell strength & confidence',
    duration: '6 months',
    intro: 'Walked onto the strength floor for the first time with zero prior barbell experience.',
    experience:
      'Started with two guided evening sessions a week learning the hip hinge with an empty bar, then gradually added plates alongside a consistent Tuesday/Thursday group.',
    milestone: 'Pulled her own bodyweight deadlift and now helps newcomers set up their racks.',
    quote: 'Having a coach watch my first ten reps made the whole floor feel welcoming instead of intimidating.',
    image: image('0d7888fa-f032-4ed7-94a9-c6252caab7bc'),
    alt: 'Illustrative demo image: a woman lifting a barbell from the floor',
    focus: '62% 30%',
    isDemoPreview: true,
  },
  {
    id: 'story-tarek',
    displayName: 'Tarek (Sample Story)',
    branch: 'Fifth Settlement',
    headline: 'Ten years away from training, back to a continuous 5 km',
    goal: 'Rebuild cardiovascular stamina & morning routine',
    duration: '6 months',
    intro: 'Returned after a decade of desk work wanting energy for his mornings without burning out.',
    experience:
      'Combined 20-minute pre-work walks with run-walk intervals on the cardio deck and Monday mobility sessions to keep his knees feeling good.',
    milestone: 'Ran 5 km without stopping alongside the Saturday morning crew.',
    quote: 'Knowing the morning group would be waiting at the windows kept me showing up even on tired days.',
    image: image('3f77eebc-1e87-49a5-b5e9-14163ce1bb96'),
    alt: 'Illustrative demo image: a man smiling as he runs on a treadmill',
    focus: '50% 20%',
    isDemoPreview: true,
  },
  {
    id: 'story-yara',
    displayName: 'Yara (Sample Story)',
    branch: 'Heliopolis',
    headline: 'From the bike nearest the door to leading the front row',
    goal: 'Stay consistent with group conditioning',
    duration: '6 months',
    intro: 'Booked a single cycling class after work hoping to find a routine that actually stuck.',
    experience:
      'Turned one weekly ride into a regular Tuesday/Thursday habit, getting to know the coaches and the riders on both sides of her.',
    milestone: 'Moved from the back row to riding up front and bringing two friends along.',
    quote: 'It stopped feeling like a chore the week I realized I knew everyone’s names in the cycling room.',
    image: image('85e4b661-de17-4478-bce3-f0bf7514f0'),
    alt: 'Illustrative demo image: a woman riding an indoor cycling bike',
    focus: '60% 30%',
    isDemoPreview: true,
  },
]

export const eventInquiryWhatsapp = (event: CommunityEvent) =>
  whatsappLink(`Hi Rally, I'd like to ask about the "${event.title}" event (${event.date}).`)
