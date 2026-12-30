/** PREVIEW IMAGES. Generated scenes: replace with photographs of the real club, in the order you walk it. */
const image = (id: string) => `https://cdn.magicpatterns.com/patterns/generated-images/${id}.jpg`

export const facilities = [
  {
    id: 'strength' as const,
    name: 'Strength floor',
    about: 'Racks, barbells and a long wall of dumbbells, with room to lift properly.',
    alt: 'A lifter mid-deadlift on a gym floor lined with racks and dumbbells',
    src: image('ae01c164-d35b-475a-bb95-564a479f8210'),
    focus: '71% 50%',
  },
  {
    id: 'cardio' as const,
    name: 'Cardio deck',
    about: 'A line of treadmills by the windows. Run easy, run hard, run side by side.',
    alt: 'Two people running on a long row of treadmills beside tall windows',
    src: image('042b0bb0-8d56-48b2-b3fd-06824a9f322a'),
    focus: '62% 50%',
  },
  {
    id: 'functional' as const,
    name: 'Functional zone',
    about: 'Turf, sleds, kettlebells and a rig. This is where the noise comes from.',
    alt: 'A woman driving a weighted sled along a strip of turf',
    src: image('5dea13f6-63d9-4481-8ca5-32c27cc96034'),
    focus: '50% 50%',
    /** Reprinted in black and orange, because the original turf is green. */
    duotone: true,
  },
  {
    id: 'cycling' as const,
    name: 'Cycling room',
    about: 'Lights low, music up, everyone climbing the same hill.',
    alt: 'Riders silhouetted against orange light in a dark cycling studio',
    src: image('538adad2-b769-491f-ae44-588b4e9df6ba'),
    focus: '53% 50%',
  },
  {
    id: 'studio' as const,
    name: 'Studio',
    about: 'Wooden floor, soft light and enough quiet to hear yourself breathe.',
    alt: 'A yoga group holding warrior pose in a sunlit studio',
    src: image('0d34a604-f901-4940-a0d9-62dc127ca72e'),
    focus: '36% 50%',
  },
  {
    id: 'changing' as const,
    name: 'Changing rooms',
    about: 'Drop your bag, lace up, and head back out to your day feeling fresh.',
    alt: 'Towels, a bottle and training shoes on a bench in front of dark lockers',
    src: image('3dd2bcd7-ab96-4ee9-92ed-2bfa060de9a8'),
    focus: '44% 50%',
  },
]

export type Facility = (typeof facilities)[number]
export type FacilityId = Facility['id']
