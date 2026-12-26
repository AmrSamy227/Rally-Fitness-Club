import React from 'react'
import { MessageCircle } from 'lucide-react'

import { club } from '../../shared/data/club'
import { InquiryForm } from '../../shared/join/InquiryForm'
import { Button } from '../../shared/kit/Button'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

export function Join() {
  return (
    <Section id="join" tone="flame" edge="ink">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeading
            sectionId="join"
            layout="stack"
            title="Make the first move"
            intro="Leave a name and a number. The club calls you back to talk plans and arrange a visit. No payment here."
          />
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 px-2 lg:mt-12">
            <Button href={club.whatsappHref} target="_blank" rel="noreferrer" size="lg" variant="line">
              <MessageCircle aria-hidden="true" size={20} strokeWidth={2.5} />
              Ask on WhatsApp
            </Button>
            <p className="font-semibold">Quicker than a form.</p>
          </div>
        </div>
        <div className="tone-paper -mx-5 bg-paper px-5 py-10 sm:mx-0 sm:rounded-[3px] sm:p-10 lg:p-12">
          <InquiryForm />
        </div>
      </div>
    </Section>
  )
}
