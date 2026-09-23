import { createEmailWebhookHandler } from '@lovable.dev/email-js'
import { createFileRoute } from '@tanstack/react-router'

// Records terminal delivery outcomes against the project's own history tables so
// the owner console keeps showing bounces, complaints and unsubscribes.
// Notification-only: suppression itself is enforced by Lovable at send time.

type Outcome = {
  reason: 'bounce' | 'complaint' | 'unsubscribe'
  logStatus: 'bounced' | 'complained' | 'suppressed'
  message: string
}

const OUTCOMES: Record<'bounce' | 'complaint' | 'unsubscribe', Outcome> = {
  bounce: {
    reason: 'bounce',
    logStatus: 'bounced',
    message: 'Permanent bounce — email address is invalid or rejected',
  },
  complaint: {
    reason: 'complaint',
    logStatus: 'complained',
    message: 'Spam complaint — recipient marked email as spam',
  },
  unsubscribe: {
    reason: 'unsubscribe',
    logStatus: 'suppressed',
    message: 'Recipient unsubscribed',
  },
}

async function record(
  kind: 'bounce' | 'complaint' | 'unsubscribe',
  event: { event_id: string; data: Record<string, any> },
) {
  const outcome = OUTCOMES[kind]
  const recipient = String(event.data?.recipient ?? '').toLowerCase()
  if (!recipient) {
    console.error('Email event without a recipient', { event_id: event.event_id })
    return
  }

  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const admin = supabaseAdmin as any

  const { error: suppressError } = await admin.from('suppressed_emails').upsert(
    { email: recipient, reason: outcome.reason, metadata: null },
    { onConflict: 'email' },
  )
  if (suppressError) {
    console.error('Failed to record email outcome', {
      event_id: event.event_id,
      code: suppressError.code,
      message: suppressError.message,
    })
    throw new Error('Failed to record email outcome')
  }

  const { error: logError } = await admin.from('email_send_log').insert({
    message_id: event.data?.message_id ?? null,
    template_name: 'system',
    recipient_email: recipient,
    status: outcome.logStatus,
    error_message: outcome.message,
    metadata: null,
  })
  if (logError) {
    console.error('Failed to append email history row', {
      event_id: event.event_id,
      code: logError.code,
      message: logError.message,
    })
    throw new Error('Failed to append email history row')
  }
}

export const Route = createFileRoute("/lovable/email/events")({
  server: {
    handlers: {
      POST: ({ request }) => {
        const apiKey = process.env['LOVABLE_API_KEY']
        if (!apiKey) {
          console.error('Missing required environment variables')
          return Response.json({ error: 'Server configuration error' }, { status: 500 })
        }
        const handler = createEmailWebhookHandler({
          apiKey,
          on: {
            'email.bounced': async (event) => {
              await record('bounce', event as any)
            },
            'email.complaint': async (event) => {
              await record('complaint', event as any)
            },
            'email.unsubscribed': async (event) => {
              await record('unsubscribe', event as any)
            },
          },
        })
        return handler(request)
      },
    },
  },
})
