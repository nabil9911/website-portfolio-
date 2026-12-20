import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    category: z.string(),
    year: z.number(),
    role: z.string(),
    stack: z.array(z.string()),
    url: z.string().url().optional(),
    cover: z.string().optional(),
    featured: z.boolean().default(false),
    // Lower shows first; used to pin real projects above placeholders.
    order: z.number().default(99),
  }),
});

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    category: z.string(),
    price: z.string(),
    buyUrl: z.string().url(),
    includes: z.array(z.string()),
    cover: z.string().optional(),
    featured: z.boolean().default(false),
  }),
});

export const collections = { work, products };
