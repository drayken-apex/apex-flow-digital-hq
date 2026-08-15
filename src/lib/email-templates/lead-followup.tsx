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
  Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  firstName?: string
  source?: string
  bookingUrl?: string
}

const LeadFollowUpEmail = ({
  firstName = 'there',
  source = 'contact',
  bookingUrl = 'https://www.apexflowsolutions.org/consultation',
}: Props) => {
  const context =
    source === 'consultation'
      ? "you asked about booking Discovery"
      : source === 'referral'
        ? 'you sent an organization our way'
        : 'you reached out through the site'

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{`Following up on your note, ${firstName}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>Still happy to help</Heading>

          <Text style={body}>Hi {firstName},</Text>

          <Text style={body}>
            A couple of days ago {context} — I wanted to follow up personally rather than let it
            sit in an inbox somewhere.
          </Text>

          <Text style={body}>
            If the timing was off, no problem at all. If you're still weighing it, the fastest
            next step is a short Discovery session: we map the tools you're running today, model
            where the gaps are costing you, and you leave with a plan whether or not you work
            with us.
          </Text>

          <Button href={bookingUrl} style={button}>
            Book Discovery
          </Button>

          <Text style={body}>
            Or just reply to this email and tell me what you're trying to fix — I read every one.
          </Text>

          <Hr style={hr} />
          <Text style={muted}>
            Drayken
            <br />
            Apex Flow Solutions LLC
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

const main = { backgroundColor: '#0b0d11', fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif' }
const container = { margin: '0 auto', padding: '32px 24px', maxWidth: '560px' }
const h1 = { color: '#e8edf6', fontSize: '24px', fontWeight: 600, margin: '0 0 20px' }
const body = { color: '#c2cbd9', fontSize: '15px', lineHeight: '24px', margin: '0 0 16px' }
const muted = { color: '#8b96a8', fontSize: '13px', lineHeight: '20px', margin: 0 }
const hr = { borderColor: '#22272f', margin: '28px 0 20px' }
const button = {
  backgroundColor: '#2f6df6',
  borderRadius: '10px',
  color: '#ffffff',
  display: 'inline-block',
  fontSize: '14px',
  fontWeight: 600,
  padding: '12px 20px',
  textDecoration: 'none',
  margin: '4px 0 20px',
}

export const template: TemplateEntry = {
  component: LeadFollowUpEmail,
  subject: (data) => `Following up, ${data?.firstName || 'quick note'}`,
  displayName: 'Lead follow-up (2 days)',
  previewData: {
    firstName: 'Jordan',
    source: 'consultation',
    bookingUrl: 'https://www.apexflowsolutions.org/consultation',
  },
}

export default LeadFollowUpEmail
