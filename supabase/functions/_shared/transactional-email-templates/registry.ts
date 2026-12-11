import { template as trialWelcome } from './sites-trial-welcome.tsx'
import { template as trialDiscover } from './sites-trial-discover.tsx'
import { template as trialEnding } from './sites-trial-ending.tsx'
import { template as trialEnded } from './sites-trial-ended.tsx'
import type { ComponentType } from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome.tsx'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'sites-trial-welcome': trialWelcome,
  'sites-trial-discover': trialDiscover,
  'sites-trial-ending': trialEnding,
  'sites-trial-ended': trialEnded,
  // Add templates here as they are created, e.g.:
  // 'welcome': welcomeTemplate,
}
