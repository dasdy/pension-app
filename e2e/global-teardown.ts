/** Debug teardown timing — confirms Playwright reaches global teardown after the suite. */
export default async function globalTeardown() {
  // #region agent log
  await fetch('http://127.0.0.1:7924/ingest/fddce08b-6a87-4353-9174-48b66a0cabd4', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': '909bef' },
    body: JSON.stringify({
      sessionId: '909bef',
      location: 'e2e/global-teardown.ts:globalTeardown',
      message: 'globalTeardown reached',
      data: { workers: process.env.PW_WORKERS ?? 'default' },
      timestamp: Date.now(),
      hypothesisId: 'A',
      runId: 'post-fix',
    }),
  }).catch(() => undefined)
  // #endregion
}
