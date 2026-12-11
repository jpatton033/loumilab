import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { TrialEmail, type TrialProps } from './sites-trial-layout.tsx'

const Email = ({ planName = 'Plus', endsOn = 'in 7 days', dashboardUrl }: TrialProps) => (
  <TrialEmail dashboardUrl={dashboardUrl} preview={`Your ${planName} trial ends ${endsOn}`} title={`Your trial ends soon.`} cta="Choose a plan" lines={[`Your Sites ${planName} trial ends on ${endsOn}.`, "To keep these features, choose monthly or yearly billing (yearly saves 20%). You'll see the exact amount and date before you confirm.", "If you do nothing, you return to the Free plan. Nothing is deleted: your pages, products, orders and customers are all kept."]} />
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `Your Sites ${d.planName ?? "Plus"} trial ends soon`,
  displayName: 'Sites trial: ending soon',
  previewData: { planName: 'Pro', endsOn: 'December 18, 2026' },
} satisfies TemplateEntry
