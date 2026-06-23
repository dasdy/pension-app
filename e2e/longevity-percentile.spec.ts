import { expect, test } from './coverage-fixture'

test('longevity-percentile chips derive lifeExp and a manual edit unlocks to custom', async ({
  page,
}) => {
  await page.goto('/')

  const inputs = page.getByRole('form', { name: 'Your inputs' })
  // Section "1. About you" is open by default.
  const lifeExp = inputs.getByRole('spinbutton', { name: 'Life expectancy', exact: true })
  const initial = Number(await lifeExp.inputValue())
  expect(initial).toBeGreaterThan(0)

  // Default horizon is a manually-set (custom) age.
  await expect(page.getByRole('radio', { name: 'Custom' })).toBeChecked()

  // Picking the 90th percentile pushes the horizon out and frames the tail.
  // The radios are visually hidden chips, so click the label as a user would.
  const chip = (label: string) => inputs.locator('.longevity-modes-opt', { hasText: label })
  await chip('90th').click()
  await expect(page.getByRole('radio', { name: '90th' })).toBeChecked()

  const derived = Number(await lifeExp.inputValue())
  expect(derived).toBeGreaterThan(initial)

  const readout = page.locator('.longevity-readout')
  await expect(readout).toContainText(`Planning to age ${derived}`)
  await expect(readout).toContainText(/about \d+% of \d+-year-olds/i)

  // A higher percentile pushes the age out further still.
  await chip('95th').click()
  await expect(page.getByRole('radio', { name: '95th' })).toBeChecked()
  expect(Number(await lifeExp.inputValue())).toBeGreaterThan(derived)

  // Typing an age manually unlocks the percentile lock back to custom.
  await lifeExp.fill('99')
  await lifeExp.blur()
  await expect(page.getByRole('radio', { name: 'Custom' })).toBeChecked()
  await expect(page.getByRole('radio', { name: '95th' })).not.toBeChecked()
  await expect(lifeExp).toHaveValue('99')
})
