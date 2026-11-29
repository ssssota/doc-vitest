---
"vite-plugin-doctest": patch
---

Preserve compiler source maps for Markdown doctests so failures point to the original assertion, including multiline blocks, TypeScript transformations, and indented fences.

Support empty fenced blocks, fences that end at EOF, and Markdown with CR line endings.
