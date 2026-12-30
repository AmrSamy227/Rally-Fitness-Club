'use client'

import React from 'react'

import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { useShop } from '../../shared/shop/store'
import { links } from '../../shared/site/links'
import type { Scope } from '../scope'
import { Catalogue } from './Catalogue'

/** One category, one collection or the wishlist, as a page. */
export function Listing({ scope }: { scope: Scope }) {
  const { saved } = useShop()
  const list = scope.products ?? saved

  if (!list.length) {
    return (
      <Section id="list" tone="paper" edge="ink" className="pt-14 lg:pt-20">
        <SectionHeading
          as="h1"
          sectionId="list"
          title={scope.title}
          layout="stack"
          intro={
            scope.products
              ? 'The first pieces are still being made.'
              : 'Nothing saved yet. Tap the heart on anything you like and it waits here, on this device.'
          }
          action={
            <Button href={links.shop} size="lg" className="mx-2">
              Back to the shop
            </Button>
          }
        />
      </Section>
    )
  }

  return (
    <Catalogue
      as="h1"
      id="list"
      title={scope.title}
      intro={scope.line}
      list={list}
      edge="ink"
      className="pt-14 lg:pt-20"
    />
  )
}
