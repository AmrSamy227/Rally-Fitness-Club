import { bagFile, clothesFile } from '../photo'
import type { Collection } from '../types'

/** Give each a `campaign` shot: a blank photo with the logo placed in `marks`. */
export const collections: Collection[] = [
  {
    id: 'essentials',
    name: 'Rally Essentials',
    line: 'The everyday gym bag, sorted.',
    campaign: {
      src: bagFile('lifestyle-duffel-backpack.jpg'),
      alt: 'Athlete carrying Rally essentials duffel and backpack',
      role: 'lifestyle',
      marks: [],
    },
  },
  {
    id: 'performance',
    name: 'Rally Performance',
    line: 'Technical kit for hard sessions.',
    campaign: {
      src: bagFile('equipment-collection-group.jpeg'),
      alt: 'Rally performance training equipment collection',
      role: 'lifestyle',
      marks: [],
    },
  },
  {
    id: 'women',
    name: 'Rally Women',
    line: 'Activewear cut for women who train.',
    campaign: {
      src: clothesFile('compression-leggings.jpeg'),
      alt: 'Rally women compression leggings and sports bra set',
      role: 'lifestyle',
      marks: [],
    },
  },
  {
    id: 'accessories',
    name: 'Rally Accessories',
    line: 'Bags, caps and the small things.',
    campaign: {
      src: bagFile('bags-collection-group.jpg'),
      alt: 'Full Rally bags and carry accessories collection',
      role: 'lifestyle',
      marks: [],
    },
  },
  {
    id: 'nutrition',
    name: 'Rally Nutrition',
    line: 'Fuel for before, during and after.',
    campaign: {
      src: bagFile('hydration-collection-group.jpeg'),
      alt: 'Rally hydration bottles and protein shakers collection',
      role: 'lifestyle',
      marks: [],
    },
  },
  {
    id: 'lifestyle',
    name: 'Rally Lifestyle',
    line: 'Off the floor, still in the club.',
    campaign: {
      src: bagFile('lifestyle-duffel-backpack.jpg'),
      alt: 'Rally lifestyle carry and everyday essentials',
      role: 'lifestyle',
      marks: [],
    },
  },
  { id: 'limited', name: 'Rally Limited Drops', line: 'Seasonal runs, made once.' },
]
