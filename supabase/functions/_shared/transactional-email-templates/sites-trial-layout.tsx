import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from 'npm:@react-email/components@0.0.22'

export interface TrialProps { planName?: string; endsOn?: string; dashboardUrl?: string }

export const TrialEmail = ({ preview, title, lines, cta, dashboardUrl }: {
  preview: string; title: string; lines: string[]; cta: string; dashboardUrl?: string
}) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>LOUMILAB SITES</Text>
        <Heading style={h1}>{title}</Heading>
        {lines.map((l) => <Text key={l} style={text}>{l}</Text>)}
        <Button href={dashboardUrl ?? 'https://loumilab.com/orders/dashboard'} style={button}>{cta}</Button>
        <Text style={small}>No Loumilab platform fees on any plan. Your Free plan never expires.</Text>
      </Container>
    </Body>
  </Html>
)

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '32px 28px', maxWidth: '560px' }
const brand = { fontSize: '11px', letterSpacing: '2px', color: '#6b6b6b', margin: '0 0 16px' }
const h1 = { fontSize: '24px', fontWeight: 700, color: '#0b0b0c', margin: '0 0 16px' }
const text = { fontSize: '15px', lineHeight: '24px', color: '#2b2b2b', margin: '0 0 12px' }
const button = { backgroundColor: '#0b0b0c', color: '#f6f1e7', borderRadius: '999px', padding: '12px 22px', fontSize: '14px', fontWeight: 600, textDecoration: 'none', display: 'inline-block', marginTop: '8px' }
const small = { fontSize: '12px', color: '#7a7a7a', marginTop: '28px' }
