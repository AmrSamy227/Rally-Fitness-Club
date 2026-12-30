'use client'

import React, { useRef, useState } from 'react'
import { X } from 'lucide-react'

import { egyptianMobile, goals, nameError, phoneError, spaced, times } from '../../shared/data/inquiry'
import { egp, plans, termLabel, terms, type Term } from '../../shared/data/plans'
import { classTypes } from '../../shared/data/schedule'
import { setTerm, useTerm } from '../../shared/data/term'
import { trainers } from '../../shared/data/trainers'
import { Choices } from '../../shared/join/Choices'
import { Field } from '../../shared/join/Field'
import { Button } from '../../shared/kit/Button'
import { useJoin, type Interest } from '../../shared/kit/join'
import { links } from '../../shared/site/links'
import { QuestionField } from './QuestionField'
import { Receipt } from './Receipt'

/** One form for every reason to write. It opens on whatever the visitor picked on the way here. */
export function ContactForm({ state }: { state: string }) {
  const { interest, setInterest } = useJoin()
  const { plan: planId, about } = interest
  const term = useTerm()
  const example = state === 'sent'
  const [topic, setTopic] = useState<Topic>(() => topicFrom(interest))
  const [name, setName] = useState(example ? 'Mariam' : '')
  const [phone, setPhone] = useState(example ? '010 0000 0000' : '')
  const [question, setQuestion] = useState('')
  const [goal, setGoal] = useState('')
  const [time, setTime] = useState('')
  const [checked, setChecked] = useState(() => {
    const all = state === 'errors'
    return { name: all, phone: all, question: all }
  })
  const [sent, setSent] = useState(example)
  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const questionRef = useRef<HTMLTextAreaElement>(null)

  const plan = plans.find((p) => p.id === planId)
  const coach = trainers.find((t) => about?.includes(t.first))
  const type = classTypes.find((c) => about?.includes(c.name))
  const asking = topic === 'question'
  const questionError = asking && question.trim().length < 5 ? 'Write your question so the club can answer it.' : ''
  /** Said by a picker below already, so it need not be said twice. */
  const shownBelow =
    (topic === 'coach' && coach && about === withCoach(coach.first)) || (topic === 'class' && type && about === type.name)

  if (sent) {
    return (
      <Receipt
        name={name.trim()}
        reason={TOPICS.find((t) => t.value === topic)!.reason}
        details={[
          ['Here for', TOPICS.find((t) => t.value === topic)!.label],
          ['Mobile', spaced(egyptianMobile(phone) ?? phone)],
          ['Plan', topic === 'member' ? (plan ? `${plan.name}, ${termLabel(term)}` : 'Not sure yet') : ''],
          ['Asked about', about ?? ''],
          ['Main goal', topic === 'member' ? goal : ''],
          ['Best time', asking ? '' : time],
          ['Question', asking ? question.trim() : ''],
        ]}
        focus={!example}
        onEdit={() => setSent(false)}
      />
    )
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setChecked({ name: true, phone: true, question: true })
    if (questionError) return questionRef.current?.focus()
    if (nameError(name)) return nameRef.current?.focus()
    if (phoneError(phone)) return phoneRef.current?.focus()
    const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '')
    if (apiUrl) {
      const normalizedPhone = egyptianMobile(phone) ?? phone.trim()
      void fetch(`${apiUrl}/leads/public`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name.trim(),
          phone: normalizedPhone,
          source: 'WEBSITE',
          interestedService: about || TOPICS.find((t) => t.value === topic)?.label || 'Club Inquiry',
          notes: [
            topic === 'member' && plan ? `Plan: ${plan.name} (${termLabel(term)})` : '',
            topic === 'member' && goal ? `Goal: ${goal}` : '',
            time ? `Best time: ${time}` : '',
            question.trim() ? `Question: ${question.trim()}` : '',
          ]
            .filter(Boolean)
            .join(' | '),
        }),
      }).catch(() => undefined)
    }
    setSent(true)
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Inquiry" className="grid gap-9">
      <Choices
        name="topic"
        legend="What brings you here?"
        options={TOPICS}
        value={topic}
        onChange={(next: string) => {
          setTopic(next as Topic)
          setInterest({ about: undefined })
        }}
      />

      {about && !shownBelow && (
        <p className="flex items-center justify-between gap-4 border-y border-line py-2">
          <span>
            Asking about <strong>{about}</strong>
          </span>
          <button
            type="button"
            aria-label={`Remove ${about}`}
            onClick={() => setInterest({ about: undefined })}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </p>
      )}

      {topic === 'member' && (
        <div>
          <Choices
            name="plan"
            legend="Plan"
            options={[...plans.map((p) => ({ value: p.id, label: p.name })), { value: '', label: 'Not sure yet' }]}
            value={planId ?? ''}
            onChange={(id: string) => setInterest({ plan: id || undefined })}
          />
          {plan && (
            <div className="mt-6">
              <Choices
                name="length"
                legend="Length"
                options={terms.map((t) => ({ value: String(t.months), label: t.label }))}
                value={String(term)}
                onChange={(months: string) => setTerm(Number(months) as Term)}
              />
            </div>
          )}
          <p className="mt-3 text-soft">
            <span aria-live="polite">
              {plan
                ? `${egp(plan.total[term])} for ${termLabel(term)}. Demo price.`
                : 'No problem. It is easier to choose after a visit.'}
            </span>{' '}
            <a href={links.memberships} className={LINK}>
              Compare plans
            </a>
          </p>
        </div>
      )}

      {topic === 'coach' && (
        <div>
          <Choices
            name="coach"
            legend="Who with?"
            options={[...trainers.map((t) => ({ value: t.first, label: t.first })), { value: '', label: 'No preference' }]}
            value={coach?.first ?? ''}
            onChange={(first: string) => setInterest({ about: first ? withCoach(first) : undefined })}
          />
          <p className="mt-3 text-soft">
            <span aria-live="polite">{coach ? `${coach.focus}.` : 'Say what you want to work on and we can suggest someone.'}</span>{' '}
            <a href={coach ? links.trainer(coach.id) : links.trainers} className={LINK}>
              {coach ? `Read about ${coach.first}` : 'Meet the trainers'}
            </a>
          </p>
        </div>
      )}

      {topic === 'class' && (
        <div>
          <Choices
            name="class"
            legend="Which class?"
            options={[...classTypes.map((c) => ({ value: c.name, label: c.name })), { value: '', label: 'Not sure yet' }]}
            value={type?.name ?? ''}
            onChange={(picked: string) => setInterest({ about: picked || undefined })}
          />
          <p className="mt-3 text-soft">
            <span aria-live="polite">{type ? type.about : 'Have a look at the week, then come back.'}</span>{' '}
            <a href={type ? links.classType(type.id) : links.classes} className={LINK}>
              See class times
            </a>
          </p>
        </div>
      )}

      {asking && (
        <QuestionField
          ref={questionRef}
          value={question}
          onChange={setQuestion}
          onBlur={() => question && setChecked((c) => ({ ...c, question: true }))}
          error={checked.question ? questionError : ''}
        />
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          ref={nameRef}
          id="inquiry-name"
          label="Name"
          autoComplete="name"
          value={name}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
          onBlur={() => name && setChecked((c) => ({ ...c, name: true }))}
          error={checked.name ? nameError(name) : ''}
        />
        <Field
          ref={phoneRef}
          id="inquiry-phone"
          label="Mobile"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          hint="11 digits, like 01X XXXX XXXX"
          value={phone}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPhone(e.target.value)}
          onBlur={() => {
            if (!phone) return
            const mobile = egyptianMobile(phone)
            if (mobile) setPhone(spaced(mobile))
            setChecked((c) => ({ ...c, phone: true }))
          }}
          error={checked.phone ? phoneError(phone) : ''}
        />
      </div>

      {topic === 'member' && (
        <Choices
          name="goal"
          legend="Main goal"
          optional
          options={goals.map((g) => ({ value: g, label: g }))}
          value={goal}
          onChange={setGoal}
        />
      )}
      {!asking && (
        <Choices
          name="time"
          legend="Best time to train"
          optional
          options={times.map((t) => ({ value: t, label: t }))}
          value={time}
          onChange={setTime}
        />
      )}

      <div className="border-t border-line pt-8">
        <div className="px-2">
          <Button type="submit" size="lg" className="w-full px-4">
            {asking ? 'Ask the club' : 'Ask for a call back'}
          </Button>
        </div>
        <p className="mt-4 text-sm text-soft">This page is a demo: nothing you type is sent or stored.</p>
      </div>
    </form>
  )
}

type Topic = 'member' | 'coach' | 'class' | 'question'

const TOPICS: { value: Topic; label: string; reason: string }[] = [
  { value: 'member', label: 'Membership', reason: 'I’d like to join' },
  { value: 'coach', label: 'Personal training', reason: 'I’d like to train with a coach' },
  { value: 'class', label: 'A class', reason: 'I’d like to try a class' },
  { value: 'question', label: 'Something else', reason: 'I have a question' },
]

const LINK = 'inline-block py-1 font-semibold text-fg underline decoration-flame decoration-2 underline-offset-4 hover:decoration-ink'

const withCoach = (first: string) => `Training with ${first}`

/** A plan means joining, unless they asked about something else since. Otherwise read the class or coach out of the words the visitor arrived with. */
function topicFrom({ plan, about, latest }: Interest): Topic {
  if (!about || (plan && latest !== 'about')) return 'member'
  if (/personal training|training with/i.test(about)) return 'coach'
  if (/class/i.test(about) || classTypes.some((c) => about.includes(c.name))) return 'class'
  if (trainers.some((t) => about.includes(t.first))) return 'coach'
  return 'member'
}
