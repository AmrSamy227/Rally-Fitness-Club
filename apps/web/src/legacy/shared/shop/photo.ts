/** A generated photo's address, from its id. */
export const photo = (id: string) =>
  `https://cdn.magicpatterns.com/patterns/generated-images/${id}.jpg`

function toWebp(filename: string): string {
  return filename.replace(/\.(jpg|jpeg|png)$/i, '.webp')
}

export const clothesFile = (filename: string) =>
  `/images/shop/Clothes/${encodeURIComponent(toWebp(filename))}`

export const bagFile = (filename: string) =>
  `/images/shop/Bags%20%26%20Accessories/${encodeURIComponent(toWebp(filename))}`
