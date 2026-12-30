import { bagFile } from '../photo'
import type { Category } from '../types'

/** In menu order. */
export const categories: Category[] = [
  { id: 'apparel', name: 'Apparel', line: 'Built to train in, cut to live in.' },
  {
    id: 'bags',
    name: 'Bags & Accessories',
    line: 'Everything you carry to the club.',
    campaign: {
      src: bagFile('bags-collection-group.jpg'),
      alt: 'Full lineup of Rally gym duffels, backpacks, holdalls, totes, and pouches',
      role: 'lifestyle',
      marks: [],
    },
  },
  {
    id: 'equipment',
    name: 'Training Equipment',
    line: 'Your own kit for the working sets.',
    campaign: {
      src: bagFile('equipment-collection-group.jpeg'),
      alt: 'Rally training equipment lineup including mat, lifting belt, roller, bands, rope, gloves, straps, and towel',
      role: 'lifestyle',
      marks: [],
    },
  },
  { id: 'nutrition', name: 'Sports Nutrition', line: 'Protein, creatine and training mixes.' },
  {
    id: 'drinks',
    name: 'Drinks & Hydration',
    line: 'Cold bottles and cans for the bag.',
    campaign: {
      src: bagFile('hydration-collection-group.jpeg'),
      alt: 'Rally hydration collection featuring matte black bottles, shakers, squeeze bottle, and tumbler',
      role: 'lifestyle',
      marks: [],
    },
  },
  { id: 'snacks', name: 'Healthy Snacks', line: 'Bars, butters and breakfasts.' },
  {
    id: 'lifestyle',
    name: 'Lifestyle & Recovery',
    line: 'For the hours between sessions.',
    campaign: {
      src: bagFile('lifestyle-duffel-backpack.jpg'),
      alt: 'Athlete leaving the gym carrying Rally duffel bag and everyday backpack',
      role: 'lifestyle',
      marks: [],
    },
  },
  { id: 'limited', name: 'Limited Drops', line: 'Small runs, made once.' },
]
