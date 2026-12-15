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

/** "Nome · Fêmea · 3 anos" (without the name when it has none). */
export function getAnimalLabel(
  animal: Pick<Animal, 'name' | 'isMale' | 'age' | 'isAgeApproximate'>
) {
  const sex = animal.isMale ? 'Macho' : 'Fêmea'

  return [animal.name?.trim(), sex, formatAnimalAge(animal)]
    .filter(Boolean)
    .join(' · ')
}
