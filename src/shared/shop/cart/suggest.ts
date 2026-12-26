import { products, productOf, sortProducts } from '../data'
import type { BagLine } from '../store'
import type { Product } from '../types'

const FOOD: Product['category'][] = ['nutrition', 'drinks', 'snacks']
const isFood = (p: Product) => FOOD.includes(p.category)

/** Two things to buy with it: its own pairs first, then popular pieces from other shelves. */
export function boughtWith(product: Product): Product[] {
  const own = (product.pairsWith ?? []).flatMap((id) => productOf(id) ?? [])
  const others = sortProducts(products, 'popular').filter(
    (p) => p.category !== product.category && isFood(p) === isFood(product),
  )
  return [...new Set([...own, ...others])].filter((p) => p.id !== product.id && p.stock > 0).slice(0, 2)
}

/** The nearest alternatives, closest first. */
export function relatedTo(product: Product, except: Product[] = []): Product[] {
  const closeness = (p: Product) =>
    (p.category === product.category ? 2 : 0) +
    (p.nutrition && p.nutrition.type === product.nutrition?.type ? 2 : 0) +
    p.collections.filter((c) => product.collections.includes(c)).length
  return sortProducts(products, 'popular')
    .filter((p) => p.id !== product.id && !except.includes(p) && closeness(p) > 0)
    .sort((a, b) => closeness(b) - closeness(a))
    .slice(0, 4)
}

/** What goes with a whole bag, or the favourites when it is empty. */
export function goesWith(lines: BagLine[]): Product[] {
  const paired = lines.flatMap((l) => (l.product.pairsWith ?? []).flatMap((id) => productOf(id) ?? []))
  return [...new Set([...paired, ...sortProducts(products, 'popular')])]
    .filter((p) => p.stock > 0 && !lines.some((l) => l.id === p.id))
    .slice(0, 4)
}
