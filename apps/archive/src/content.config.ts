import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { checkMedia } from '../media.mjs';

const text = z.string().trim().min(1);
const optional = z.string().nullish();
const entries = defineCollection({
  loader: glob({ pattern: '*/*.md', base: './src/content/entries' }),
  schema: z.object({
    title: text, description: text, date: z.coerce.date(),
    tags: z.array(text).nullish().transform(tags => tags ?? []),
    category: optional,
    draft: z.boolean().default(true),
    example: z.boolean().default(false),
    featured: z.boolean().default(false),
    cover: optional, alt: optional, caption: optional,
    illustration: optional, illustrationAlt: optional, illustrationCaption: optional,
    photo: optional, photoAlt: optional, photoCaption: optional,
    photoCredit: optional, photoCatalogue: optional, photoMetadata: optional,
    attachment: optional,
  }).superRefine((data, ctx) => {
    for (const [image, alt, library] of [
      [data.photo, data.photoAlt, 'photographs'],
      [data.cover, data.alt, 'covers'],
      [data.illustration, data.illustrationAlt, 'illustrations']
    ]) {
      if (!image) continue;
      checkMedia(image, library);
      if (!alt?.trim()) ctx.addIssue({code:'custom', message:'Add alternative text for '+image});
    }
    if (data.attachment) checkMedia(data.attachment, 'attachments');
  }),
});
export const collections = { entries };
