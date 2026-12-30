import { photo } from '../photo'
import type { Product } from '../types'

/** Concepts, not real supplements. Amounts stay "XX g" and copy makes no health claims. */
export const nutrition: Product[] = [
  {
    id: 'whey-protein-concentrate',
    name: 'Whey Protein Concentrate',
    kind: 'Protein powder, 900 g',
    category: 'nutrition',
    collections: ['nutrition'],
    price: 1650,
    flavours: ['Chocolate', 'Vanilla', 'Strawberry', 'Cookies & Cream', 'Banana'],
    description: 'A product concept for an everyday whey shake, in five flavours. Mix with water or milk.',
    details: ['900 g tub', 'Scoop included', 'Five flavours'],
    shots: [
      {
        src: photo('aa0a7213-6cc9-4bc6-85a4-cd2bb8e475cf'),
        alt: 'Black Rally whey protein tub with an orange flavour band',
        role: 'main',
        wrap: { x: 50, radius: 22.9, sag: 0.3 },
        marks: [
          { x: 50, y: 46, width: 33, on: 'dark', colour: 'paper', finish: 'print' },
          { x: 50, y: 53, text: 'Whey Protein', size: 4.4, type: 'display', on: 'dark', colour: 'flame' },
          { x: 50, y: 57.5, text: 'Concentrate', size: 2.8, on: 'dark', colour: 'paper' },
          { x: 50, y: 66.2, text: '{flavour}', size: 4, on: 'mid', colour: 'ink', sag: 0.8 },
          { x: 50, y: 70, text: '900 g', size: 2.4, type: 'plain', on: 'mid', colour: 'ink', sag: 1.2 },
        ],
      },
    ],
    popularity: 94,
    added: '2026-12-01',
    stock: 30,
    nutrition: {
      type: 'protein',
      format: 'tub',
      packSize: '900 g',
      servings: 30,
      ingredients: 'Illustrative: whey protein concentrate (milk), cocoa, natural flavouring, sweetener.',
      facts: [
        { label: 'Energy', amount: 'XX kcal' },
        { label: 'Protein', amount: 'XX g' },
        { label: 'Carbohydrate', amount: 'XX g' },
        { label: 'Fat', amount: 'XX g' },
      ],
      usage: 'Illustrative: mix one scoop with cold water or milk.',
      safety:
        'Contains milk. Not a replacement for a varied diet. Ask a doctor first if you are pregnant, have a medical condition or take medication.',
    },
  },
]
