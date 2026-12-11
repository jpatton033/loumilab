import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { TrialEmail, type TrialProps } from './sites-trial-layout.tsx'

const Email = ({ planName = 'Plus', endsOn = 'in 7 days', dashboardUrl }: TrialProps) => (
  <TrialEmail dashboardUrl={dashboardUrl} preview={`Get more from your ${planName} trial`} title={`Halfway through your ${planName} trial.`} cta="Explore premium features" lines={["Try removing Loumilab branding, adding more pages and products, and the enhanced SEO and analytics tools.", `Your trial ends on ${endsOn}.`]} />
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `Get more from your Sites ${d.planName ?? "Plus"} trial`,
  displayName: 'Sites trial: day 4',
  previewData: { planName: 'Pro', endsOn: 'December 18, 2026' },
} satisfies TemplateEntry
