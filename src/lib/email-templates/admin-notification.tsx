import * as React from 'react'
import {
  Body,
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

interface Props {
  source?: string
  fullName?: string
  email?: string
  phone?: string
  businessName?: string
  message?: string
  referrerPath?: string
  metadataJson?: string
  submittedAt?: string
}

const AdminNotificationEmail = ({
  source = 'unknown',
  fullName = '',
  email = '',
  phone = '',
  businessName = '',
  message = '',
  referrerPath = '',
  metadataJson = '',
  submittedAt = '',
}: Props) => {
  const heading = `New ${source.replace(/_/g, ' ')} submission`
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{`${fullName || email || 'Someone'} just submitted a form on Apex Flow Solutions`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>{heading}</Heading>
          <Text style={muted}>Apex Flow Solutions — inbound lead</Text>

          <Section style={card}>
            <Row label="Source" value={source} />
            <Row label="Name" value={fullName} />
            <Row label="Email" value={email} />
            <Row label="Phone" value={phone} />
            <Row label="Business" value={businessName} />
            <Row label="Page" value={referrerPath} />
            <Row label="Submitted" value={submittedAt} />
          </Section>

          {message ? (
            <>
              <Heading as="h2" style={h2}>Message</Heading>
              <Text style={body}>{message}</Text>
            </>
          ) : null}

          {metadataJson && metadataJson !== '{}' ? (
            <>
              <Hr style={hr} />
              <Heading as="h2" style={h2}>Additional details</Heading>
              <Text style={mono}>{metadataJson}</Text>
            </>
          ) : null}

          <Hr style={hr} />
          <Text style={muted}>
            This is an internal notification. Reply directly to {email || 'the lead'} to follow up.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

const Row = ({ label, value }: { label: string; value?: string }) => {
  if (!value) return null
  return (
    <Text style={row}>
      <span style={rowLabel}>{label}: </span>
      <span style={rowValue}>{value}</span>
    </Text>
  )
}

export const template = {
  component: AdminNotificationEmail,
  subject: (data: Record<string, any>) =>
    `[Apex Flow] New ${(data?.source ?? 'lead').toString().replace(/_/g, ' ')} — ${data?.fullName || data?.email || 'unknown'}`,
  displayName: 'Admin lead notification',
  to: 'drayken@apexflowsolutions.org',
  previewData: {
    source: 'consultation',
    fullName: 'Jane Doe',
    email: 'jane@example.com',
    phone: '555-1212',
    businessName: 'Doe Co',
    message: 'I would like to book a consultation.',
    referrerPath: '/consultation',
    submittedAt: new Date().toISOString(),
    metadataJson: '{"availability":"Tue afternoon"}',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '32px 28px', maxWidth: '600px', margin: '0 auto' }
const h1 = { color: '#0f172a', fontSize: '22px', margin: '0 0 4px' }
const h2 = { color: '#0f172a', fontSize: '16px', margin: '24px 0 8px' }
const muted = { color: '#64748b', fontSize: '13px', margin: '0 0 16px' }
const card = { background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px 18px', margin: '8px 0 4px' }
const row = { margin: '6px 0', fontSize: '14px', color: '#0f172a', lineHeight: '1.5' }
const rowLabel = { color: '#64748b', fontWeight: 600 }
const rowValue = { color: '#0f172a' }
const body = { color: '#0f172a', fontSize: '14px', lineHeight: '1.6', whiteSpace: 'pre-wrap' as const }
const mono = { color: '#334155', fontSize: '12px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', whiteSpace: 'pre-wrap' as const }
const hr = { borderColor: '#e2e8f0', margin: '20px 0' }
