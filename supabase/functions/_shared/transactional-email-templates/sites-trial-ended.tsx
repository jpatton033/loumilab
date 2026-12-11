import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { TrialEmail, type TrialProps } from './sites-trial-layout.tsx'

const Email = ({ planName = 'Plus', endsOn = 'in 7 days', dashboardUrl }: TrialProps) => (
  <TrialEmail dashboardUrl={dashboardUrl} preview={`Your ${planName} trial has ended`} title={`Your trial has ended.`} cta="See your plan" lines={["If you chose a paid plan, it starts now at the price you confirmed. Otherwise you are back on the Free plan, which never expires.", "Your website, products, orders and customers are all still there. You can upgrade anytime."]} />
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `Your Sites ${d.planName ?? "Plus"} trial has ended`,
  displayName: 'Sites trial: ended',
  previewData: { planName: 'Pro', endsOn: 'December 18, 2026' },
} satisfies TemplateEntry
