import { links } from '../site/links'

const IMAGES = 'https://cdn.magicpatterns.com/patterns/generated-images/'

/** A step is either a link to a page (href) or an inquiry about something (about). */
export type Step = { label: string; href?: string; about?: string }

export type Training = {
  id: string
  name: string
  copy: string
  image: string
  alt: string
  next: Step
  also: Step
}

export const training: Training[] = [
  {
    id: 'strength',
    name: 'Strength Training',
    copy: 'Barbells, racks and machines. Learn the big lifts properly, then add weight when you are ready for it.',
    image: `${IMAGES}f8bc2ce9-8968-4be0-a533-0b4f4b2dd0ee.jpg`,
    alt: 'A man lifting a loaded barbell in a cloud of chalk',
    next: { label: 'Ask about strength', about: 'Strength Training' },
    also: { label: 'See the gym', href: links.facilities },
  },
  {
    id: 'cardio',
    name: 'Cardio & Endurance',
    copy: 'Run, ride or row. Build the engine that carries you through long days, long matches and long stairs.',
    image: `${IMAGES}2829b163-0d98-4ba5-93f5-19c1ce53a79f.jpg`,
    alt: 'A woman running on a treadmill with light trailing behind her',
    next: { label: 'Ask about cardio', about: 'Cardio & Endurance' },
    also: { label: 'See classes', href: links.classType('cycling') },
  },
  {
    id: 'functional',
    name: 'Functional Training',
    copy: 'Swing, carry, push and pull. Whole-body work that makes everyday movement feel lighter.',
    image: `${IMAGES}0608d8cf-fc99-4640-8fc5-dc9333dbafc4.jpg`,
    alt: 'A man swinging a kettlebell to chest height',
    next: { label: 'Ask about functional', about: 'Functional Training' },
    also: { label: 'See classes', href: links.classType('functional') },
  },
  {
    id: 'classes',
    name: 'Group Classes',
    copy: 'One coach, one room, everybody moving. Pick a time that suits your week and let the group carry you.',
    image: `${IMAGES}600fe927-bf6f-46de-b32b-9cbd0ae5425c.jpg`,
    alt: 'Five people in a class lunging together',
    next: { label: 'See the timetable', href: links.classes },
    also: { label: 'Ask about classes', about: 'Group Classes' },
  },
  {
    id: 'personal',
    name: 'Personal Training',
    copy: 'A trainer beside you, a plan built around your goal, and someone watching your form on every rep.',
    image: `${IMAGES}90622c2b-7068-4b82-98a3-fa9a2fcc963b.jpg`,
    alt: 'A trainer guiding a member through a dumbbell squat',
    next: { label: 'Ask for a trainer', about: 'Personal Training' },
    also: { label: 'Meet the trainers', href: links.trainers },
  },
]
