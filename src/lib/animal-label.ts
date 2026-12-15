import type { Animal, AnimalAgeGroup } from './api'

/**
 * Options of the age filter. The API groups ages as puppy (under 1 year),
 * adult and senior (8 years or more), but the site never says "filhote",
 * "adulto" or "idoso": it shows the age.
 */
export const animalAgeRanges: Record<AnimalAgeGroup, string> = {
  puppy: 'Menos de 1 ano',
  adult: 'De 1 a 7 anos',
  senior: '8 anos ou mais',
}

/** The age as the API writes it ("6 meses", "1 ano", "3 anos"), "~" if estimated. */
export function formatAnimalAge(
  animal: Pick<Animal, 'age' | 'isAgeApproximate'>
) {
  return animal.age ? `${animal.isAgeApproximate ? '~' : ''}${animal.age}` : null
}

type Labeled = Pick<Animal, 'name' | 'isMale' | 'age' | 'isAgeApproximate'>

/**
 * Visible title: "Nome · 3 anos" (only the age when it has no name). The sex
 * comes after it as an icon (`AnimalTitle.astro`).
 */
export function getAnimalTitle(animal: Labeled) {
  return [animal.name?.trim(), formatAnimalAge(animal)]
    .filter(Boolean)
    .join(' · ')
}

/** The title in words, for alt texts and labels: "Nome · 3 anos · Fêmea". */
export function getAnimalLabel(animal: Labeled) {
  return [getAnimalTitle(animal), animal.isMale ? 'Macho' : 'Fêmea']
    .filter(Boolean)
    .join(' · ')
}
