# Integration tests

Run from the repository root:

```sh
pnpm test
```

This builds the plugin, runs its unit tests, and checks the integration fixtures,
the test runner's failure handling, and failure locations for Markdown and JSDoc doctests.

## Inspect doctest transformations

```sh
pnpm build
pnpm --filter test inspect
```

The inspect command starts Vitest UI in watch mode with Vite DevTools enabled.
Open `/__devtools/` on the same host and port printed for Vitest UI, for example
`http://localhost:51204/__devtools/`. Authenticate with the code printed in the
terminal when prompted.

In **Vite → Modules Graph**, select a file under `src/`, then select
**vite-plugin-doctest** in its transform pipeline to compare the original source
with the generated tests.

DevTools is limited to the `ssr` environment because these fixtures run in Node.
The default client environment contains no doctest modules. Inspect mode disables
Vitest's filesystem module cache so the transform hooks run on every startup and
the module list is populated even when the sources have not changed. Regular test
runs keep Vitest's default caching and do not start DevTools or generate static
inspection reports.

When changing the plugin itself, rebuild it with `pnpm build`; the fixtures import
the built package.
