import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { TrialEmail, type TrialProps } from './sites-trial-layout.tsx'

const Email = ({ planName = 'Plus', endsOn = 'in 7 days', dashboardUrl }: TrialProps) => (
  <TrialEmail dashboardUrl={dashboardUrl} preview={`Your Sites ${planName} trial has started`} title={`You're exploring Sites ${planName}.`} cta="Open your dashboard" lines={[`For the next 7 days you have everything in ${planName}. Your trial ends on ${endsOn}.`, "There is no charge during your trial, and we never charge you unless you choose a paid plan.", "When the trial ends you return to the Free plan automatically, unless you pick a plan before then."]} />
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `Your Sites ${d.planName ?? "Plus"} trial has started`,
  displayName: 'Sites trial: welcome',
  previewData: { planName: 'Pro', endsOn: 'December 18, 2026' },
} satisfies TemplateEntry
