# vite-plugin-doctest

## 3.0.1

### Patch Changes

- [`5acaf75`](https://github.com/ssssota/doc-vitest/commit/5acaf7561bab51a2beda1975c44e4d5d039ce0a9) Thanks [@ssssota](https://github.com/ssssota)! - Map failures in JavaScript and TypeScript JSDoc doctests back to the original lines and columns within their comments.

- [#176](https://github.com/ssssota/doc-vitest/pull/176) [`c3649c7`](https://github.com/ssssota/doc-vitest/commit/c3649c7953b9020b29136d65c702d53d7631d0cb) Thanks [@ssssota](https://github.com/ssssota)! - Preserve compiler source maps for Markdown doctests so failures point to the original assertion, including multiline blocks, TypeScript transformations, and indented fences.
  
  Support empty fenced blocks, fences that end at EOF, and Markdown with CR line endings.

## 3.0.0

### Major Changes

- [#111](https://github.com/ssssota/doc-vitest/pull/111) [`6a2ec33`](https://github.com/ssssota/doc-vitest/commit/6a2ec3351b0c91aa5751964325ae6c770f21a93e) Thanks [@mspiess](https://github.com/mspiess)! - Update minimum version of all peer dependencies:

  - Version of `vite` must be 8.0.0 or later
  - Version of `vitest` must be 4.1.0 or later
  - Version of `typescript` must be 5.0.0 or later

- [#154](https://github.com/ssssota/doc-vitest/pull/154) [`82f5fd2`](https://github.com/ssssota/doc-vitest/commit/82f5fd2e1a6a57773f7da3d4c6a5e7742e85e572) Thanks [@ssssota](https://github.com/ssssota)! - **Breaking:** Replace `markdownSetup` with `markdown.preamble`.

  ```ts
  // Before
  doctest({ markdownSetup: 'import path from "node:path";\n' });

  // After
  doctest({ markdown: { preamble: 'import path from "node:path";\n' } });
  ```

## 2.0.0

### Major Changes

- [#134](https://github.com/ssssota/doc-vitest/pull/134) [`f2ea9a3`](https://github.com/ssssota/doc-vitest/commit/f2ea9a32156e2c0e88b02416f0d2fadcc012757f) Thanks [@mspiess](https://github.com/mspiess)! - Update minimum version of peer dependencies vite and vitest

  Vite >=6 and Vitest >=4 are now required.

## 1.2.2

### Patch Changes

- [#129](https://github.com/ssssota/doc-vitest/pull/129) [`48dec2b`](https://github.com/ssssota/doc-vitest/commit/48dec2ba33d89e700839cb5c48baa520740e8901) Thanks [@simonvarey](https://github.com/simonvarey)! - Fix markdown transformation with extra lines

## 1.2.1

### Patch Changes

- [#124](https://github.com/ssssota/doc-vitest/pull/124) [`d0c8b3b`](https://github.com/ssssota/doc-vitest/commit/d0c8b3beebedffee2a38eb051288b3f5d9f2632d) Thanks [@mspiess](https://github.com/mspiess)! - Do not include "@import.meta.vitest" in the Markdown test name

- [#121](https://github.com/ssssota/doc-vitest/pull/121) [`1c2a37e`](https://github.com/ssssota/doc-vitest/commit/1c2a37e87d4868a9bfa56ee2614bf8d454994975) Thanks [@mspiess](https://github.com/mspiess)! - Fix code generation when markdown file would end on a closing code fence without line break afterward

## 1.2.0

### Minor Changes

- [#112](https://github.com/ssssota/doc-vitest/pull/112) [`0ab2299`](https://github.com/ssssota/doc-vitest/commit/0ab22990e5676d4f3a331a5b9a346c95a8e89af3) Thanks [@mspiess](https://github.com/mspiess)! - Add `markdownSetup` option for providing setup code without polluting code blocks

## 1.1.1

### Patch Changes

- [#95](https://github.com/ssssota/doc-vitest/pull/95) [`dbd29fb`](https://github.com/ssssota/doc-vitest/commit/dbd29fbba2c505c8ab4dbff2bd4e6cff3cca7afc) Thanks [@ssssota](https://github.com/ssssota)! - Fix unexpected skip testing

## 1.1.0

### Minor Changes

- [#92](https://github.com/ssssota/doc-vitest/pull/92) [`1e1d1a3`](https://github.com/ssssota/doc-vitest/commit/1e1d1a3bfab139ce8bdc7a050ca246044502a103) Thanks [@ssssota](https://github.com/ssssota)! - Make ESM package

## 1.0.0

### Major Changes

- [#69](https://github.com/ssssota/doc-vitest/pull/69) [`aadc3e6`](https://github.com/ssssota/doc-vitest/commit/aadc3e6191e667e6521219e693e95a801bef584b) Thanks [@ssssota](https://github.com/ssssota)! - Use `@example` tag instead of `@import.meta.vitest`

## 0.1.3

### Patch Changes

- [#59](https://github.com/ssssota/doc-vitest/pull/59) [`cd0b935`](https://github.com/ssssota/doc-vitest/commit/cd0b935e8201c65ef18ad65fd7b2f0e98c47c32d) Thanks [@ssssota](https://github.com/ssssota)! - Fix behavior for multiple class members

## 0.1.2

### Patch Changes

- [#36](https://github.com/ssssota/doc-vitest/pull/36) [`1809be9`](https://github.com/ssssota/doc-vitest/commit/1809be90fbbeaa8591ccded0ee87a8cd29f8bfc4) Thanks [@ssssota](https://github.com/ssssota)! - Bumpup unified version

- [#14](https://github.com/ssssota/doc-vitest/pull/14) [`9032f92`](https://github.com/ssssota/doc-vitest/commit/9032f9286cf82ace6d201b8a563099be040e1212) Thanks [@ssssota](https://github.com/ssssota)! - organize deps

## 0.1.1

### Patch Changes

- [#7](https://github.com/ssssota/doc-vitest/pull/7) [`a31cc9e`](https://github.com/ssssota/doc-vitest/commit/a31cc9e2bf8c94e3ae14e3018ffdb0bf28916ee9) Thanks [@ssssota](https://github.com/ssssota)! - Markdown support
