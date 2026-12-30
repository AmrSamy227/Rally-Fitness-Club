import { categories, collections, COLOUR_NAMES } from '../shared/shop/data'
import type { ColourId, Product } from '../shared/shop/types'

type Group = {
  id: string
  name: string
  /** What a product counts as in this group. */
  of: (p: Product) => string[]
  label?: (value: string) => string
  /** Fixed running order. Without one, values keep the catalogue's. */
  order?: string[]
}

export type Picked = Record<string, string[]>

const BANDS = [
  { id: 'a', name: 'Under EGP 500', to: 500 },
  { id: 'b', name: 'EGP 500 to 999', to: 1000 },
  { id: 'c', name: 'EGP 1,000 to 1,999', to: 2000 },
  { id: 'd', name: 'EGP 2,000 and over', to: Infinity },
]

export const GROUPS: Group[] = [
  {
    id: 'category',
    name: 'Category',
    of: (p) => [p.category],
    label: (id) => categories.find((c) => c.id === id)?.name ?? id,
    order: categories.map((c) => c.id),
  },
  {
    id: 'collection',
    name: 'Collection',
    of: (p) => p.collections,
    label: (id) => collections.find((c) => c.id === id)?.name.replace('Rally ', '') ?? id,
    order: collections.map((c) => c.id),
  },
  { id: 'colour', name: 'Colour', of: (p) => p.colours ?? [], label: (id) => COLOUR_NAMES[id as ColourId], order: ['ink', 'paper', 'flame'] },
  { id: 'size', name: 'Size', of: (p) => p.sizes ?? [], order: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  {
    id: 'price',
    name: 'Demo price',
    of: (p) => [BANDS.find((b) => p.price < b.to)!.id],
    label: (id) => BANDS.find((b) => b.id === id)!.name,
    order: BANDS.map((b) => b.id),
  },
  { id: 'stock', name: 'Availability', of: (p) => [p.stock ? 'in' : 'out'], label: (id) => (id === 'in' ? 'In stock' : 'Sold out') },
]

/** The choices a group offers in this list. A group with only one tells nobody apart, so it has none. */
export function choicesIn(group: Group, list: Product[]) {
  const values = [...new Set(list.flatMap(group.of))]
  const place = (v: string) => (group.order?.includes(v) ? group.order.indexOf(v) : 99)
  return values.length > 1 ? values.sort((a, b) => place(a) - place(b)) : []
}

/** Any of the picks within a group, all of the groups. */
export const matching = (list: Product[], picked: Picked) =>
  list.filter((p) => GROUPS.every((g) => !picked[g.id]?.length || g.of(p).some((v) => picked[g.id].includes(v))))
