export type CategoryId =
  | 'apparel'
  | 'bags'
  | 'equipment'
  | 'nutrition'
  | 'drinks'
  | 'snacks'
  | 'lifestyle'
  | 'limited'

export type CollectionId =
  | 'essentials'
  | 'performance'
  | 'women'
  | 'accessories'
  | 'lifestyle'
  | 'nutrition'
  | 'limited'

/** The brand's three colours, and the only ones products come in. */
export type ColourId = 'ink' | 'paper' | 'flame'

/** The nutrition page's type filter. */
export type NutritionType =
  | 'protein'
  | 'creatine'
  | 'pre-workout'
  | 'amino-acids'
  | 'hydration'
  | 'protein-snacks'
  | 'ready-to-drink'

/** The nutrition page's format filter. */
export type Format = 'tub' | 'pouch' | 'sachet' | 'bottle' | 'can' | 'carton' | 'bar' | 'jar' | 'box'

/** How the branding is made. It decides how the layer is lit. */
export type Finish = 'print' | 'embroidery' | 'patch' | 'engraving' | 'deboss'

type Placed = {
  /** Centre of the mark, in % of the photo's width and height. */
  x: number
  y: number
  /** The material under it, so its shading is read correctly. */
  on: 'dark' | 'mid' | 'light'
  colour: ColourId
  /** Degrees. */
  rotate?: number
  /** Degrees, for a surface turned away from the camera. */
  skewX?: number
  skewY?: number
  /** Overrides the shot's wrap sag at this height. */
  sag?: number
}

/** The real Rally wordmark, laid into the photo. */
export type LogoMark = Placed & {
  /** In % of the photo's width. */
  width: number
  finish: Finish
  /** The patch's own colour, when finish is 'patch'. */
  patch?: ColourId
}

/** Pack copy: product name, flavour, size. Set as live type, never drawn by the image model. */
export type TextMark = Placed & {
  /** `{flavour}` is replaced by the flavour on show. */
  text: string
  /** Letter height, in % of the photo's width. */
  size: number
  /** display: the wide heavy italic. label: smaller names. plain: small print. */
  type?: 'display' | 'label' | 'plain'
  /** 'start' puts x at the left edge of the words. */
  align?: 'middle' | 'start'
}

export type Mark = LogoMark | TextMark

export type Shot = {
  /** A blank, unbranded photo. */
  src: string
  alt: string
  role: 'main' | 'angle' | 'detail' | 'lifestyle'
  /** The colourway it shows. Left out, it stands for all of them. */
  colour?: ColourId
  marks: Mark[]
  /**
   * For bottles, tubs and cans: the cylinder the marks wrap round. `x` is its centre and
   * `radius` its half-width, in % of the photo's width. `sag` is how far its horizontal
   * edges drop from side to middle, in the same unit; negative when they arch up.
   */
  wrap?: { x: number; radius: number; sag: number }
  /** Shows one part of the photo, larger. x and y in %. */
  zoom?: { x: number; y: number; scale: number }
}

/** ILLUSTRATIVE ONLY. Write amounts as "XX g": never a figure that reads as a real value. */
export type NutritionInfo = {
  type: NutritionType
  format: Format
  packSize: string
  servings: number
  ingredients: string
  facts: { label: string; amount: string }[]
  usage: string
  safety: string
}

export type Product = {
  /** Its address: lower-case words and hyphens, never changed once written. */
  id: string
  /** Without the brand, e.g. "Oversized Training T-Shirt". */
  name: string
  /** A few words under the name, e.g. "Heavyweight cotton". */
  kind: string
  category: Exclude<CategoryId, 'limited'>
  /** Include 'limited' to list it under Limited Drops. */
  collections: CollectionId[]
  /** DEMO price in EGP. */
  price: number
  /** DEMO price before a reduction. */
  was?: number
  colours?: ColourId[]
  sizes?: string[]
  flavours?: string[]
  description: string
  details: string[]
  /** The first shot is the one on the card. */
  shots: Shot[]
  /** 0 to 100. */
  popularity: number
  /** yyyy-mm-dd, for "newest". */
  added: string
  /** DEMO stock. 0 is sold out. */
  stock: number
  /** Product ids, for "Frequently bought together". */
  pairsWith?: string[]
  nutrition?: NutritionInfo
}

export type Category = { id: CategoryId; name: string; line: string; campaign?: Shot }

export type Collection = {
  id: CollectionId
  name: string
  line: string
  /** Its campaign picture, branded like any product shot. */
  campaign?: Shot
}
