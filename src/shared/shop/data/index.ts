import type { CategoryId, CollectionId, ColourId, Product, Shot } from '../types'
import { apparel } from './apparel'
import { bags } from './bags'
import { categories } from './categories'
import { drinks } from './drinks'
import { equipment } from './equipment'
import { lifestyle } from './lifestyle'
import { nutrition } from './nutrition'
import { snacks } from './snacks'

export { categories } from './categories'
export { collections } from './collections'

/** Everything the shop sells. Each category is written in its own file. */
export const products: Product[] = [
  ...apparel,
  ...bags,
  ...equipment,
  ...nutrition,
  ...drinks,
  ...snacks,
  ...lifestyle,
]

const byId = new Map(products.map((p) => [p.id, p]))
export const productOf = (id: string) => byId.get(id)

/** Limited Drops gathers the limited pieces of every category. */
export const productsIn = (category: CategoryId) =>
  products.filter((p) => (category === 'limited' ? isLimited(p) : p.category === category))

export const productsOf = (collection: CollectionId) => products.filter((p) => p.collections.includes(collection))

export const isLimited = (p: Product) => p.collections.includes('limited')

/** The photos for one colourway: its own, then those that stand for all. */
export function shotsFor(p: Product, colour: ColourId | undefined = p.colours?.[0]): Shot[] {
  const fits = p.shots.filter((s) => !s.colour || !colour || s.colour === colour)
  return fits.length ? fits : p.shots
}

/** The three words on a swatch. */
export const COLOUR_NAMES: Record<ColourId, string> = { ink: 'Black', paper: 'White', flame: 'Orange' }

export type SortId = 'popular' | 'newest' | 'price-up' | 'price-down'

export const sorts: { id: SortId; name: string; by: (a: Product, b: Product) => number }[] = [
  { id: 'popular', name: 'Most popular', by: (a, b) => b.popularity - a.popularity },
  { id: 'newest', name: 'Newest', by: (a, b) => b.added.localeCompare(a.added) },
  { id: 'price-up', name: 'Price, low to high', by: (a, b) => a.price - b.price },
  { id: 'price-down', name: 'Price, high to low', by: (a, b) => b.price - a.price },
]

export const sortProducts = (list: Product[], sort: SortId) => [...list].sort(sorts.find((s) => s.id === sort)!.by)

/** Every word typed must turn up in the name, category, colours or flavours. */
export function searchProducts(query: string, list = products) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return list
  return list.filter((p) => {
    const text = [
      p.name,
      p.kind,
      categories.find((c) => c.id === p.category)?.name,
      ...(p.colours ?? []).map((c) => COLOUR_NAMES[c]),
      ...(p.flavours ?? []),
    ]
      .join(' ')
      .toLowerCase()
    return words.every((w) => text.includes(w))
  })
}

/** "EGP 1,650" */
export const egp = (amount: number) => `EGP ${amount.toLocaleString('en-US')}`
