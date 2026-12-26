# Rally Shop

Colours, type and page parts follow `kit/README.md`. Interface colours are flame, ink and paper only.

## Who writes what
- `data/apparel`, `bags`, `equipment`, `lifestyle`, `collections`: the store front.
- `data/nutrition`, `drinks`, `snacks`: the nutrition page.
- `data/index.ts` merges them. Nobody needs to edit it to add a product.
- One finished example each in `apparel`, `bags` and `nutrition`. Copy their shape. Product ids are unique across all files.

## Branding
**Never ask the image model for the logo or any words.** Tested with the original logo as a reference, it wrote "RAILLY".
Generate a blank product, then place the real wordmark (`kit/Wordmark`) in `marks`. `BrandedPhoto` lights it with the photo's own folds and shadow.

- `x`, `y`: the mark's centre, in % of the photo. Read them off the picture generated. `width`: % of the photo's width.
- `on`: the material under the mark: `dark` black, `mid` orange or grey, `light` white.
- `finish`: `print` tees, labels, cans. `embroidery` caps, hoodies, towels. `patch` bags, beanies (with a `patch` colour). `engraving` steel. `deboss` rubber, foam, leather.
- `rotate`, `skewX`, `skewY`: match the surface's angle. Best is to shoot it facing the camera.
- `wrap`: for cylinders. Set its centre and half-width from the pack's edges; marks then curve round it. `sag` on a mark overrides it at that height.
- Pack copy is a text mark: name, `{flavour}`, size. Never overrun the flat face of the pack.
- `alt` says what the product is and mentions its logo. Every shot that shows a product front carries a mark, lifestyle shots too.
- Every product has its own photos. `zoom` may crop a detail out of a product's own photo.

## Photo recipe
Aspect ratio 4:5. Use this wording, changing only the brackets:

> Photorealistic premium sportswear catalogue photograph of one plain blank [product, material, colour, construction], [front view], dead straight-on camera, centred, filling 78% of the frame height. Empty seamless off-white background, perfectly uniform from edge to edge and corner to corner, soft shadow beneath. Soft even daylight from the upper left. [Real material and stitching details]. The [chest / label / panel] is flat, smooth, evenly lit and completely unbranded. Only the product is in the frame: no studio equipment, no lamps, no props, no text, no logo, no label, no tag, no graphics.

- White products: background "seamless mid-grey (#C9C9C9)". Accent shots: "vivid orange #FF6A2A".
- Never write "softbox" or "studio lighting": the lamp turns up in the picture.
- Another colour or angle: pass the first photo in `referenceImages` and ask for "the same [product], same cut, same pose, same size and position".
- Packs: ask for the blank label's colour blocks (black with an orange band), so text marks land on them.
- Products are black, white and orange only.
- Look at every result. Shoot again if there are any letters, invented logos or something across the branding area.
- Lifestyle: same light, a dark gym or plain wall, black, white and orange clothing, the logo area facing the camera and unobstructed.

## Parts
- `ShopPage`: every shop page. Header, shop bar, footer and the "Added" note. `category` marks the bar.
- `ProductCard`, `SaveButton`, `Swatches`, `BrandedPhoto`, `ShopSearch`.
- `store`: `useShop()` gives `lines`, `count`, `subtotal`, `saved`, `isSaved`. Change it with `addToBag(id, { colour, size, flavour }, qty)`, `setQty(key, n)`, `removeLine(key)`, `clearBag()`, `toggleSaved(id)`. Kept on the device.
- `data`: `products`, `productOf`, `productsIn(category)`, `productsOf(collection)`, `shotsFor(product, colour)`, `searchProducts`, `sorts`, `sortProducts`, `egp`.

## Addresses
`links.shop`, `shopCategory(id)`, `shopNutrition`, `product(id)`, `cart`, `checkout`, `wishlist`. The part after the page name arrives as the route's `id`: a category for Shop and Shop Nutrition, a product id for Product, `checkout` for Cart.
The design's `index.tsx` sends `shop-nutrition`, `product` and `cart` to Shop until those screens exist: replace that case when adding yours.

## Honesty
Prices, stock and policies are demo figures, and pages say so. No order, payment or delivery is real. Nutrition items are concepts: amounts are "XX g", with no health claims, certifications or test results, and a note that a professional must review them before any sale.
