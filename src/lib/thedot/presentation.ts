import { z } from 'zod';
const text = (limit: number) => z.string().max(limit).regex(/^[^<>]*$/, 'Use plain text without markup.').default('');
export const presentationSchema = z.object({
  layout: z.enum(['classic', 'cover', 'photo']).default('classic'),
  theme: z.enum(['ivory', 'monochrome', 'burgundy', 'forest']).default('ivory'),
  pull_quote: text(600), attribution: text(120), question: text(300), perspective: text(2000),
}).strict();
export type DotPresentation = z.infer<typeof presentationSchema>;
export const defaultPresentation = (): DotPresentation => presentationSchema.parse({});
export const normalizePresentation = (value: unknown): DotPresentation => {
  const parsed = presentationSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : defaultPresentation();
};
export const hasReflection = (value: DotPresentation) => Boolean(value.question.trim() && value.perspective.trim());
