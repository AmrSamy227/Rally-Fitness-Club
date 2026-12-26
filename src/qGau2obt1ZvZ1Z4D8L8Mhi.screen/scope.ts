import { categories, collections, productsIn, productsOf, sortProducts } from '../shared/shop/data'
import type { CategoryId, Collection, CollectionId, Product, Shot } from '../shared/shop/types'

export type Scope = {
  title: string
  line: string
  /** Left out for the wishlist, which lives in the store. */
  products?: Product[]
  /** Marked in the shop bar. */
  category?: CategoryId
  campaign?: Shot
}

/** Reads the address: a category id, `collection-<id>` or `wishlist`. Nothing means the store front. */
export function scopeOf(id: string): Scope | undefined {
  if (id === 'wishlist') return { title: 'Wishlist', line: 'What you have saved on this device.' }
  const category = categories.find((c) => c.id === id)
  if (category) {
    return {
      title: category.name,
      line: category.line,
      products: productsIn(category.id),
      category: category.id,
    }
  }
  const collection = collections.find((c) => `collection-${c.id}` === id)
  if (!collection) return undefined
  return {
    title: collection.name,
    line: collection.line,
    products: productsOf(collection.id),
    campaign: collection.campaign,
  }
}

const campaignOf = (id: CollectionId) => collections.find((c) => c.id === id)?.campaign

export const mostPopular = (list: Product[]): Product | undefined => sortProducts(list, 'popular')[0]

/** A collection's campaign picture, or its best-loved product until there is one. */
export const pictureOf = (c: Collection): Shot | undefined => c.campaign ?? mostPopular(productsOf(c.id))?.shots[0]
