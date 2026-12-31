import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import { BLUE, MUTED, card, container, h1, hr, link, main, small, text, wordmark } from '../email-templates/brand.tsx'

export interface TrialProps { planName?: string; endsOn?: string; dashboardUrl?: string }

/** Sites trial emails in the shared Loumilab look (same card, wordmark and footer as sign-in emails). */
export const TrialEmail = ({ preview, title, lines, cta, dashboardUrl }: {
  preview: string; title: string; lines: string[]; cta: string; dashboardUrl?: string
}) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Container style={{ ...container, maxWidth: '560px' }}>
        <Section style={card}>
          <Text style={wordmark}>
            Loumilab<span style={{ color: BLUE }}>.</span>
            <span style={label}> &nbsp;Sites</span>
          </Text>
          <Heading style={h1}>{title}</Heading>
          {lines.map((l) => <Text key={l} style={{ ...text, margin: '0 0 12px' }}>{l}</Text>)}
          <Button href={dashboardUrl ?? 'https://loumilab.com/orders/dashboard'} style={button}>{cta}</Button>
          <Hr style={hr} />
          <Text style={small}>No Loumilab platform fees on any plan. Your Free plan never expires.</Text>
          <Text style={small}>
            Loumilab · Design. Build. Innovate. Secure. ·{' '}
            <a href="mailto:hello@loumilab.com" style={link}>hello@loumilab.com</a>
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

const label = { fontWeight: 'normal' as const, letterSpacing: '0.14em', fontSize: '12px', color: MUTED }
const button = { backgroundColor: '#18181b', color: '#ffffff', borderRadius: '999px', padding: '12px 24px', fontSize: '14px', fontWeight: 600, textDecoration: 'none', display: 'inline-block', marginTop: '8px' }
