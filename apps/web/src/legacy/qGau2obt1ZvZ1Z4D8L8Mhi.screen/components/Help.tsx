'use client'

import React from 'react'
import { Plus } from 'lucide-react'

import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { links } from '../../shared/site/links'

export function Help() {
  return (
    <Section id="shop-help" tone="paper" edge="ink">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-20">
        <div className="lg:sticky lg:top-44 lg:self-start">
          <SectionHeading
            sectionId="shop-help"
            layout="stack"
            title="Before you buy"
            intro="Every size, time and policy here is a placeholder until the club sets the real ones."
            action={
              <Button href={links.contact} variant="line" size="lg" className="mx-2">
                Ask the club
              </Button>
            }
          />
        </div>
        <div className="border-t-2 border-fg">
          <Answer title="Size guide">
            <p>Body measurements in centimetres, demo figures. Between two sizes, take the larger for a looser fit.</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[300px] border-collapse text-left tabular-nums">
                <thead>
                  <tr className="type-label border-b-2 border-fg">
                    <th scope="col" className="py-2 pr-4">Size</th>
                    <th scope="col" className="py-2 pr-4">Chest</th>
                    <th scope="col" className="py-2 pr-4">Waist</th>
                    <th scope="col" className="py-2">Hips</th>
                  </tr>
                </thead>
                <tbody>
                  {SIZES.map(([size, ...cm]) => (
                    <tr key={size} className="border-b border-line">
                      <th scope="row" className="type-label py-2.5 pr-4">{size}</th>
                      {cm.map((range) => (
                        <td key={range} className="py-2.5 pr-4 whitespace-nowrap">{range}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Answer>
          {ANSWERS.map((a) => (
            <Answer key={a.q} title={a.q}>
              <p>{a.a}</p>
            </Answer>
          ))}
        </div>
      </div>
    </Section>
  )
}

function Answer({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group/faq border-b border-line">
      <summary className="type-label flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-xl [&::-webkit-details-marker]:hidden">
        {title}
        <Plus
          aria-hidden="true"
          size={24}
          strokeWidth={2.5}
          className="shrink-0 transition-transform duration-150 ease-run group-open/faq:rotate-45"
        />
      </summary>
      <div className="max-w-[60ch] pb-6 text-lg">{children}</div>
    </details>
  )
}

/** DEMO figures, in centimetres. */
const SIZES = [
  ['S', '88 to 95', '73 to 80', '88 to 95'],
  ['M', '96 to 103', '81 to 88', '96 to 103'],
  ['L', '104 to 111', '89 to 96', '104 to 111'],
  ['XL', '112 to 119', '97 to 104', '112 to 119'],
  ['XXL', '120 to 128', '105 to 113', '120 to 128'],
]

/** PLACEHOLDER policies. */
const ANSWERS = [
  {
    q: 'Shipping',
    a: 'Placeholder policy: 2 to 5 working days within Egypt, or collect from the club. No courier is connected yet, so nothing ships from this demo.',
  },
  {
    q: 'Returns and exchanges',
    a: 'Placeholder policy: 14 days for unworn items with their tags on. Food, drinks and opened hygiene items would not be returnable.',
  },
  {
    q: 'Can I order something today?',
    a: 'Not yet. You can fill a bag and walk through the steps, but no order is placed and no payment is taken.',
  },
  {
    q: 'Do I need to be a member to shop?',
    a: 'No. The shop is planned for everyone, member or not.',
  },
  {
    q: 'Are the nutrition products real?',
    a: 'They are concepts for the brand. Ingredients and nutrition panels are illustrative, and a professional must review them before any real sale.',
  },
  {
    q: 'Where does my wishlist go?',
    a: 'It stays in this browser, on this device. Clearing the browser’s data clears it too.',
  },
]
