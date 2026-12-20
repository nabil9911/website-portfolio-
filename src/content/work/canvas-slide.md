---
title: Canvas Slide
summary: A tool that turns a topic or your own script into an editable slide deck, then exports it to PowerPoint or PDF.
category: Tool
year: 2026
role: Design & development
stack: [Next.js, React, Konva, Zustand, Tailwind CSS, Cloudflare D1, Vercel]
url: https://canvas-slide.vercel.app/
cover: /covers/canvas-slide.png?v=3
featured: true
order: 3
---
Canvas Slide is for people who need a presentation fast but still want to control every slide. You bring the topic, an AI chat writes the content, and Canvas Slide lays it out into real slides you can edit, present and export.

## Four steps
1. **Idea.** Enter the topic, or paste your own script. Choose the language, number of slides, purpose, audience, theme and ratio (16:9 or 4:3).
2. **Prompt.** Canvas Slide writes a ready-made prompt to copy into Claude. Long decks are split into batches so nothing gets cut off.
3. **Paste JSON.** Paste the answer back. Each slide is placed into one of eight layouts: cover, bullet points, two columns, image and text, quote, stats, timeline and closing.
4. **Studio.** Edit text and images on a canvas, switch themes, then present full screen or export.

## What I built
- A slide engine on Konva that measures text and fits every layout to the chosen theme and ratio.
- 16 themes, basic and premium, from Minimal and Korporat to Hitam Emas and Cat Air, with optional brand colour.
- Stock photos picked automatically from each slide's image keyword.
- A presenter mode with keyboard controls and slide animations.
- Export to PPTX and PDF.
- Accounts with email or Google sign-in, with projects saved to the cloud so they open on any device.
