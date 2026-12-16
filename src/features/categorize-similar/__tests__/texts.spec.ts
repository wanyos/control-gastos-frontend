import { describe, it, expect } from 'vitest'

import { MAX_IDS } from '@/shared/movements'

import { parseSimilar } from '../service'
import {
  CHECK_FAILED,
  NO_CATEGORY,
  ONLY_THIS_ONE,
  changeButtonLabel,
  changedLine,
  chunksOf,
  initiallyTicked,
  partialLine,
  questionHeadline,
  sourceLabel,
  withoutChosenCategory,
} from '../texts'
import { CONTRACT_EXAMPLE, manyLike } from './fixtures'

const EXAMPLE = parseSimilar(CONTRACT_EXAMPLE).movements

describe('categorize-similar texts (feature 45)', () => {
  it('ticks every movement except those set by hand', () => {
    // 530: no category, 497: closing, 461: by hand.
    expect(initiallyTicked(EXAMPLE)).toEqual([530, 497])
  })

  it('ticks nothing when every movement was set by hand', () => {
    const allByHand = EXAMPLE.map((m) => ({ ...m, categorySource: 'manual' as const }))
    expect(initiallyTicked(allByHand)).toEqual([])
  })

  it('leaves out the movements that already have the chosen category', () => {
    expect(withoutChosenCategory(EXAMPLE, 12).map((m) => m.movementId)).toEqual([530, 497])
    expect(withoutChosenCategory(EXAMPLE, 4).map((m) => m.movementId)).toEqual([530, 461])
    expect(withoutChosenCategory(EXAMPLE, 77)).toHaveLength(3)
  })

  it('splits the ticked ids in requests of 200 at most', () => {
    const ids = parseSimilar(manyLike(370)).movements.map((m) => m.movementId)

    const chunks = chunksOf(ids, MAX_IDS)

    expect(MAX_IDS).toBe(200)
    expect(chunks.map((chunk) => chunk.length)).toEqual([200, 170])
    expect(chunks.flat()).toEqual(ids)
    expect(chunksOf(ids.slice(0, 200), MAX_IDS)).toHaveLength(1)
    expect(chunksOf(ids.slice(0, 205), MAX_IDS).map((c) => c.length)).toEqual([200, 5])
    expect(chunksOf([], MAX_IDS)).toEqual([])
  })

  it('says the headline in plural and in singular', () => {
    expect(questionHeadline(24, 'fruteria los olivos norte', 'Ocio')).toBe(
      '24 other movements contain "fruteria los olivos norte". Change them to Ocio too?',
    )
    expect(questionHeadline(1, 'fruteria los olivos norte', 'Ocio')).toBe(
      '1 other movement contains "fruteria los olivos norte". Change it to Ocio too?',
    )
  })

  it('says the button in plural and in singular', () => {
    expect(changeButtonLabel(24)).toBe('Change 24 movements')
    expect(changeButtonLabel(1)).toBe('Change 1 movement')
    expect(changeButtonLabel(0)).toBe('Change 0 movements')
  })

  it('says how many changed in plural and in singular', () => {
    expect(changedLine(24, 'Ocio')).toBe('Changed 24 other movements to Ocio.')
    expect(changedLine(1, 'Ocio')).toBe('Changed 1 other movement to Ocio.')
  })

  it('says how many changed and how many not', () => {
    expect(partialLine(200, 370, 'Ocio')).toBe(
      "Changed 200 of 370 movements to Ocio. Couldn't change the other 170.",
    )
    expect(partialLine(0, 1, 'Ocio')).toBe(
      "Changed 0 of 1 movement to Ocio. Couldn't change the other 1.",
    )
  })

  it('names where each category came from, and nothing without one', () => {
    expect(sourceLabel('manual')).toBe('Set by you')
    expect(sourceLabel('rule')).toBe('Set by a rule')
    expect(sourceLabel('closing')).toBe('Set when the import was closed')
    expect(sourceLabel(null)).toBeNull()
  })

  it('keeps the fixed texts of the question', () => {
    expect(ONLY_THIS_ONE).toBe('No, only this one')
    expect(NO_CATEGORY).toBe('No category')
    expect(CHECK_FAILED).toBe("Couldn't check for other movements like this one.")
  })
})
