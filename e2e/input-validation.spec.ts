import type { Page } from '@playwright/test'
import { expect, test } from './coverage-fixture'

/** The persisted CZ slice, read straight from storage (what the projection actually uses). */
interface StoredAges {
  salary?: number
  currentAge?: number
  retireAge?: number
  lifeExp?: number
}

async function storedCz(page: Page): Promise<StoredAges> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('pension-app-state-v2')
    const parsed = raw
      ? (JSON.parse(raw) as { state: { statesByCountry: { cz?: StoredAges } } })
      : null
    return parsed?.state.statesByCountry.cz ?? {}
  })
}

/** The message a NumInput points at via aria-describedby. */
function describedBy(page: Page, input: ReturnType<Page['getByLabel']>) {
  return input.evaluate((el) => {
    const id = el.getAttribute('aria-describedby')
    return id ? (document.getElementById(id)?.textContent ?? null) : null
  })
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('clearing a field to retype it does not write 0, and an empty blur keeps the old value', async ({
  page,
}) => {
  const salary = page.getByLabel(/^Gross salary/)
  // Make sure something is persisted before we start, so the storage read is meaningful.
  await salary.fill('50000')
  await expect.poll(async () => (await storedCz(page)).salary).toBe(50000)

  await salary.fill('')
  // Mid-edit: the field is empty but the stored value is untouched.
  await expect(salary).toHaveValue('')
  expect((await storedCz(page)).salary).toBe(50000)

  await salary.pressSequentially('6')
  await expect.poll(async () => (await storedCz(page)).salary).toBe(6)
  await salary.fill('')
  await salary.blur()
  await expect(salary).toHaveValue('6')
  await expect(page.getByText("That wasn't a number, so 6 was kept.")).toBeVisible()
  expect((await storedCz(page)).salary).toBe(6)
})

test('a retirement age before the current age is held at the current age, with a message', async ({
  page,
}) => {
  const current = page.getByLabel('Current age', { exact: true })
  const retire = page.getByLabel('Retirement age', { exact: true })

  await current.fill('60')
  await current.blur()
  await expect.poll(async () => (await storedCz(page)).currentAge).toBe(60)

  await retire.fill('55')
  // While typing: flagged and described, but not committed.
  await expect(retire).toHaveAttribute('aria-invalid', 'true')
  expect(await describedBy(page, retire)).toContain(
    "Enter a number from 60 to 80. Retirement can't come before your current age.",
  )
  expect((await storedCz(page)).retireAge).not.toBe(55)

  await retire.blur()
  await expect(retire).toHaveValue('60')
  await expect(retire).not.toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('Changed to 60, the lowest allowed value.')).toBeVisible()
  expect((await storedCz(page)).retireAge).toBe(60)
})

test('raising the current age past retirement moves retirement with it and says so', async ({
  page,
}) => {
  const retire = page.getByLabel('Retirement age', { exact: true })
  await retire.fill('65')
  await retire.blur()

  const current = page.getByLabel('Current age', { exact: true })
  await current.fill('70')
  await current.blur()

  await expect(retire).toHaveValue('70')
  await expect(
    page.getByText('Retirement age moved to 70 to match your current age.'),
  ).toBeVisible()
  const stored = await storedCz(page)
  expect(stored.retireAge!).toBe(70)
  expect(stored.lifeExp!).toBeGreaterThan(70)
})

test('a value above max is clamped on blur, with a message', async ({ page }) => {
  const life = page.getByLabel('Life expectancy', { exact: true })
  await life.fill('150')
  await expect(life).toHaveAttribute('aria-invalid', 'true')
  expect(await describedBy(page, life)).toContain('Enter a number from')
  expect((await storedCz(page)).lifeExp).not.toBe(150)

  await life.blur()
  await expect(life).toHaveValue('110')
  await expect(page.getByText('Changed to 110, the highest allowed value.')).toBeVisible()
  expect((await storedCz(page)).lifeExp).toBe(110)
})

test('a negative contribution is clamped to 0', async ({ page }) => {
  const monthly = page.getByLabel(/monthly contribution$/i).first()
  await monthly.fill('-500')
  await expect(monthly).toHaveAttribute('aria-invalid', 'true')
  await monthly.press('Enter')
  await expect(monthly).toHaveValue('0')
  await expect(page.getByText('Changed to 0, the lowest allowed value.')).toBeVisible()
})

test('a corrupt saved plan loads with repaired ages and no false 100% headline', async ({
  page,
}) => {
  // The review's repro (retirement 15, current age 20), plus a non-numeric salary, as an older
  // or hand-edited save might hold.
  await page.evaluate(() => {
    localStorage.setItem(
      'pension-app-state-v2',
      JSON.stringify({
        state: {
          activeCountry: 'cz',
          statesByCountry: {
            cz: { countryId: 'cz', currentAge: 20, retireAge: 15, lifeExp: 12, salary: null },
          },
        },
        version: 0,
      }),
    )
  })
  await page.reload()

  await expect(page.getByLabel('Retirement age', { exact: true })).toHaveValue('50')
  await expect(page.getByLabel('Life expectancy', { exact: true })).toHaveValue('60')
  await expect(page.getByLabel(/^Gross salary/)).not.toHaveValue('')
  // Ages are consistent after the repair, so the dashboard projects normally.
  await expect(page.getByRole('alert').filter({ hasText: 'no projection' })).toHaveCount(0)
})
