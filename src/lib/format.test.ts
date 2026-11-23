import { describe, expect, it } from 'vitest'
import { getCountry } from './countries'
import { fmt } from './format'

/** Intl uses NBSP / narrow NBSP for grouping and before "%"; compare on plain spaces. */
const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ')

const CZK = getCountry('cz').currency
const UAH = getCountry('ua').currency
const USD = getCountry('us').currency

describe('fmt.decimal', () => {
  it('uses the locale decimal separator with fixed digits', () => {
    expect(fmt.decimal(6.8, 2, 'cs-CZ')).toBe('6,80')
    expect(fmt.decimal(6.8, 2, 'uk-UA')).toBe('6,80')
    expect(fmt.decimal(6.8, 2, 'en-US')).toBe('6.80')
    expect(fmt.decimal(-0.25, 1, 'en-US')).toBe('-0.3')
    expect(fmt.decimal(42, 0, 'cs-CZ')).toBe('42')
  })

  it('returns an em dash for non-finite input', () => {
    expect(fmt.decimal(Number.NaN, 1, 'en-US')).toBe('—')
  })
})

describe('fmt.pct', () => {
  it('formats a 0–1 fraction with locale digits and an unspaced % (matches catalog strings)', () => {
    expect(fmt.pct(0.068, 1, 'cs-CZ')).toBe('6,8%')
    expect(fmt.pct(0.068, 1, 'uk-UA')).toBe('6,8%')
    expect(fmt.pct(0.068, 1, 'en-US')).toBe('6.8%')
    expect(fmt.pct(0.5, 0, 'en-US')).toBe('50%')
  })

  it('defaults to en-US and one decimal', () => {
    expect(fmt.pct(0.068)).toBe('6.8%')
  })
})

describe('compact money', () => {
  it('keeps the k / M suffix but follows the locale decimal separator', () => {
    expect(plain(fmt.moneyShort(1.9e6, CZK))).toBe('1,9M Kč')
    expect(plain(fmt.moneyShort(1.25e6, UAH))).toBe('1,25M ₴')
    expect(fmt.moneyShort(1.9e6, USD)).toBe('$1.9M')
    expect(fmt.moneyShort(12.34e6, USD)).toBe('$12.3M')
    expect(plain(fmt.moneyShort(5236, CZK))).toBe('5 k Kč')
    expect(fmt.moneyShort(950, USD)).toBe('$950')
  })

  it('numberShort takes an optional locale', () => {
    expect(fmt.numberShort(1.5e6)).toBe('1.5M')
    expect(fmt.numberShort(1.5e6, 'cs-CZ')).toBe('1,5M')
    expect(plain(fmt.numberShort(2400, 'cs-CZ'))).toBe('2 k')
    expect(fmt.numberShort(-3.2e6, 'en-US')).toBe('-3.2M')
  })
})

describe('unchanged formatters', () => {
  it('money groups digits by locale and places the symbol', () => {
    expect(plain(fmt.money(1234567, CZK))).toBe('1 234 567 Kč')
    expect(fmt.money(1234567, USD)).toBe('$1,234,567')
    expect(fmt.money(Number.POSITIVE_INFINITY, USD)).toBe('—')
  })

  it('number groups digits; age rounds', () => {
    expect(fmt.number(1234567)).toBe('1,234,567')
    expect(plain(fmt.number(1234567, 'cs-CZ'))).toBe('1 234 567')
    expect(fmt.number(Number.NaN)).toBe('—')
    expect(fmt.age(64.6)).toBe('65')
  })
})
