import { expect, test } from './coverage-fixture'

test("Real toggle flips between today's and future money", async ({ page }) => {
  await page.goto('/')

  const group = page.getByRole('group', { name: 'Money display mode' })
  const today = group.getByRole('button', { name: /Today's/ })
  const future = group.getByRole('button', { name: /Future/ })

  // Default state: nominal (Future) is on per useAppStore.realMode initial value.
  // We don't assume which one is on — we just verify clicking flips aria-pressed.
  const initialTodayPressed = await today.getAttribute('aria-pressed')
  const initialFuturePressed = await future.getAttribute('aria-pressed')
  expect(initialTodayPressed).not.toBe(initialFuturePressed)

  await today.click()
  await expect(today).toHaveAttribute('aria-pressed', 'true')
  await expect(future).toHaveAttribute('aria-pressed', 'false')

  await future.click()
  await expect(today).toHaveAttribute('aria-pressed', 'false')
  await expect(future).toHaveAttribute('aria-pressed', 'true')
})
