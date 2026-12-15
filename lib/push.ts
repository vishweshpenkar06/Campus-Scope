export type PushPayload = { title: string; body?: string; url?: string }

/** Browser PushSubscription shape, or the flat row stored by /api/push/subscribe. */
export type PushSubscriptionInput =
  | { endpoint: string; keys: { p256dh: string; auth: string } }
  | { endpoint: string; p256dh: string; auth: string }

export type PushResult = 'sent' | 'failed' | 'not-configured'

type WebPushModule = {
  setVapidDetails: (subject: string, publicKey: string, privateKey: string) => void
  sendNotification: (subscription: { endpoint: string; keys: { p256dh: string; auth: string } }, payload?: string) => Promise<unknown>
}

// `web-push` is installed; delivery still requires VAPID_PUBLIC_KEY /
// VAPID_PRIVATE_KEY (optional VAPID_SUBJECT). Without them this honestly
// returns 'not-configured' — never a fake 'sent'.
export async function sendPush(subscription: PushSubscriptionInput, payload: PushPayload): Promise<PushResult> {
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) return 'not-configured'

  let webPush: WebPushModule
  try {
    // Variable specifier: resolves only if integration installs `web-push`,
    // and keeps tsc green while the package is absent.
    const specifier = 'web-push'
    const mod = (await import(/* webpackIgnore: true */ specifier)) as unknown as WebPushModule & { default?: WebPushModule }
    webPush = mod.default ?? mod
    if (typeof webPush.sendNotification !== 'function') return 'not-configured'
  } catch {
    return 'not-configured'
  }

  try {
    webPush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:noreply@campusscope.vercel.app', publicKey, privateKey)
    const keys = 'keys' in subscription ? subscription.keys : { p256dh: subscription.p256dh, auth: subscription.auth }
    await webPush.sendNotification({ endpoint: subscription.endpoint, keys }, JSON.stringify(payload))
    return 'sent'
  } catch {
    return 'failed'
  }
}
