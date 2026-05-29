export type Detent = 'peek' | 'half' | 'full'

const ORDER: Detent[] = ['peek', 'half', 'full']

export function nextDetent(d: Detent): Detent {
  return ORDER[(ORDER.indexOf(d) + 1) % ORDER.length]
}
