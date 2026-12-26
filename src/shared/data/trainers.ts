/** PLACEHOLDER COACHES. Invented names and bios with generated portraits: replace with the real team. */
import karimCutout from '../../Public/images/trainers/karim.png'
import nourCutout from '../../Public/images/trainers/nour.png'
import omarCutout from '../../Public/images/trainers/omar.png'
import salmaCutout from '../../Public/images/trainers/salma.png'
import youssefCutout from '../../Public/images/trainers/youssef.png'

const image = (id: string) => `https://cdn.magicpatterns.com/patterns/generated-images/${id}.jpg`

export const trainers = [
  {
    id: 'salma' as const,
    first: 'Salma',
    last: 'Nabil',
    focus: 'HIIT & conditioning',
    intro: 'Loud, quick and impossible to coast around. Salma scales every round, so your first class and your fiftieth both feel like work.',
    goodFor: 'Getting fitter when time is short',
    leads: 'HIIT',
    photo: image('2aeb35c5-7b46-46e5-9c27-97c2f55b1c28'),
    cutout: salmaCutout,
    zoom: 1,
  },
  {
    id: 'karim' as const,
    first: 'Karim',
    last: 'Fouad',
    focus: 'Cycling & endurance',
    intro: 'Karim builds rides like playlists: settle in, climb, let go. He will teach you to pace yourself before he asks you to sprint.',
    goodFor: 'Building stamina that lasts',
    leads: 'Indoor Cycling',
    photo: image('4075080e-911c-422c-a387-a9772d28ae0f'),
    cutout: karimCutout,
    zoom: 1.03,
  },
  {
    id: 'omar' as const,
    first: 'Omar',
    last: 'Adel',
    focus: 'Strength training',
    intro: 'Patient with beginners, picky about form. Omar starts with how you move, then adds weight one honest step at a time.',
    goodFor: 'Your first barbell, or a heavier one',
    leads: 'Strength & Conditioning',
    photo: image('3fac6d42-a720-44e8-a077-c3cd86f61ed0'),
    cutout: omarCutout,
    zoom: 1.12,
  },
  {
    id: 'nour' as const,
    first: 'Nour',
    last: 'Hassan',
    focus: 'Yoga & mobility',
    intro: 'The calm one. Nour helps stiff desk backs and tired lifters find range they forgot they had, without the pressure to be bendy.',
    goodFor: 'Moving freely and recovering well',
    leads: 'Yoga, Mobility',
    photo: image('7682689f-8e97-4c07-b424-0de73dd271e3'),
    cutout: nourCutout,
    zoom: 1.02,
  },
  {
    id: 'youssef' as const,
    first: 'Youssef',
    last: 'Samir',
    focus: 'Functional & personal training',
    intro: 'Few words, clear plans. Youssef trains you to carry, push and climb, then checks in to see that you actually did it.',
    goodFor: 'One-to-one coaching with a clear goal',
    leads: 'Functional Training',
    photo: image('f5296474-10bc-4a2c-913c-9ea0e656d2d2'),
    cutout: youssefCutout,
    zoom: 1,
  },
]

export type Trainer = (typeof trainers)[number]
export type TrainerId = Trainer['id']

export const trainerById = (id: string) => trainers.find((t) => t.id === id)
