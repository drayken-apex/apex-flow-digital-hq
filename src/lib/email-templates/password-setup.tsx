import * as React from 'react'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

export interface PasswordSetupProps {
  /** Editable copy — falls back to the defaults below. */
  heading?: string
  intro?: string
  buttonLabel?: string
  closing?: string
  signoff?: string
  /** Per-recipient data. */
  fullName?: string
  email?: string
  roleLabel?: string
  position?: string
  actionUrl?: string
  tempPassword?: string
  mode?: 'set_password' | 'temp_password'
}

export const PASSWORD_SETUP_DEFAULTS = {
  subject: 'Set up your Apex Flow Solutions account',
  heading: 'Set up your account',
  intro:
    "You've been given access to the Apex Flow Solutions platform. Use the button below to choose your password — the link is single-use and expires shortly, so set it now if you can.",
  buttonLabel: 'Set my password',
  closing:
    "If you weren't expecting this, you can ignore this email and nothing will change on your account.",
  signoff: 'Drayken — Apex Flow Solutions',
}

const fill = (v: string | undefined, fallback: string) => (v && v.trim() ? v : fallback)

export const PasswordSetupEmail = ({
  heading,
  intro,
  buttonLabel,
  closing,
  signoff,
  fullName = '',
  email = '',
  roleLabel = '',
  position = '',
  actionUrl = '#',
  tempPassword = '',
  mode = 'set_password',
}: PasswordSetupProps) => {
  const h = fill(heading, PASSWORD_SETUP_DEFAULTS.heading)
  const greeting = fullName ? `Hi ${fullName.split(' ')[0]},` : 'Hi there,'
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{`${h} — Apex Flow Solutions`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>APEX FLOW SOLUTIONS</Text>
          <Heading style={h1}>{h}</Heading>
          <Text style={body}>{greeting}</Text>
          <Text style={body}>{fill(intro, PASSWORD_SETUP_DEFAULTS.intro)}</Text>

          {mode === 'temp_password' ? (
            <Section style={card}>
              <Text style={rowLabel}>Temporary password</Text>
              <Text style={mono}>{tempPassword || '••••••••'}</Text>
              <Text style={muted}>Sign in with this password, then change it from your profile.</Text>
            </Section>
          ) : (
            <Section style={{ margin: '24px 0' }}>
              <Button href={actionUrl} style={button}>
                {fill(buttonLabel, PASSWORD_SETUP_DEFAULTS.buttonLabel)}
              </Button>
            </Section>
          )}

          <Section style={card}>
            {email ? <Detail label="Account" value={email} /> : null}
            {roleLabel ? <Detail label="Access level" value={roleLabel} /> : null}
            {position ? <Detail label="Position" value={position} /> : null}
          </Section>

          <Text style={muted}>{fill(closing, PASSWORD_SETUP_DEFAULTS.closing)}</Text>
          <Hr style={hr} />
          <Text style={muted}>{fill(signoff, PASSWORD_SETUP_DEFAULTS.signoff)}</Text>
        </Container>
      </Body>
    </Html>
  )
}

const Detail = ({ label, value }: { label: string; value: string }) => (
  <Text style={row}>
    <span style={rowLabel}>{label}: </span>
    <span style={rowValue}>{value}</span>
  </Text>
)

export const template = {
  component: PasswordSetupEmail,
  subject: (data: Record<string, any>) =>
    (data?.subject && String(data.subject)) || PASSWORD_SETUP_DEFAULTS.subject,
  displayName: 'Account password setup',
  previewData: {
    fullName: 'Jordan Reyes',
    email: 'jordan@organization.org',
    roleLabel: 'Team member',
    position: 'Operations Manager',
    actionUrl: 'https://www.apexflowsolutions.org/reset-password',
    mode: 'set_password',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '32px 28px', maxWidth: '600px', margin: '0 auto' }
const brand = { color: '#64748b', fontSize: '11px', letterSpacing: '2px', margin: '0 0 12px' }
const h1 = { color: '#0f172a', fontSize: '24px', margin: '0 0 16px' }
const body = { color: '#0f172a', fontSize: '15px', lineHeight: '1.6', margin: '0 0 12px' }
const muted = { color: '#64748b', fontSize: '13px', lineHeight: '1.6', margin: '8px 0 0' }
const card = {
  background: '#f8fafc',
  border: '1px solid #e2e8f0',
  borderRadius: '10px',
  padding: '16px 18px',
  margin: '16px 0',
}
const row = { margin: '4px 0', fontSize: '14px', color: '#0f172a', lineHeight: '1.5' }
const rowLabel = { color: '#64748b', fontWeight: 600 }
const rowValue = { color: '#0f172a' }
const mono = {
  color: '#0f172a',
  fontSize: '18px',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  margin: '4px 0',
}
const button = {
  backgroundColor: '#0f172a',
  borderRadius: '999px',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 600,
  padding: '14px 28px',
  textDecoration: 'none',
}
const hr = { borderColor: '#e2e8f0', margin: '24px 0 12px' }
