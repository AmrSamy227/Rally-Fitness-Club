/** A generated photo's address, from its id. */
export const photo = (id: string) => `https://cdn.magicpatterns.com/patterns/generated-images/${id}.jpg`

const clothesModules = import.meta.glob<string>('../../Public/images/shop/Clothes/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
})

const bagModules = import.meta.glob<string>('../../Public/images/shop/Bags & Accessories/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
})

const clothesByFile = Object.fromEntries(
  Object.entries(clothesModules).map(([path, url]) => [path.split('/').pop() ?? path, url]),
)

const bagsByFile = Object.fromEntries(
  Object.entries(bagModules).map(([path, url]) => [path.split('/').pop() ?? path, url]),
)

/** Lookup a specific file in `src/Public/images/shop/Clothes`. */
export const clothesFile = (filename: string) =>
  clothesByFile[filename] ?? photo('e8651a52-1efd-44f9-9133-6148ac4713af')

/** Lookup a specific file in `src/Public/images/shop/Bags & Accessories`. */
export const bagFile = (filename: string) =>
  bagsByFile[filename] ?? photo('b8fff16e-bc3a-4b29-b73e-69a8f738a2be')
