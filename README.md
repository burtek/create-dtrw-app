# @dtrw/create-dtrw-app

CLI for scaffolding and managing `@dtrw` monorepos.

## Requirements

- Node.js 24 or newer
- pnpm 8 or newer
- Git

The generator must be run outside an existing Git repository. It creates a
Git repository in the generated project automatically.

## Installation and usage

Run the generator without installing it globally:

```bash
npx @dtrw/create-dtrw-app my-app
```

or:

```bash
pnpm dlx @dtrw/create-dtrw-app my-app
```

The project name is normalized to the `dtrw-` prefix. For example, `my-app`
creates `dtrw-my-app`; passing `dtrw-my-app` is also valid and does not add
the prefix twice.

## CLI options

The executable is `create-dtrw-app`.

```text
Usage: @dtrw/create-dtrw-app [options] [name]

Create a dtrw-app using one or more predefined presets

Arguments:
  name                             name of the project to create.
                                   Prefixed with dtrw- unless already prefixed.
                                   Required unless --list-available-configs is used.

Options:
  -w, --with <template:name>       add a package to the generated project
  -s, --starter <name>             use a predefined starter configuration
  -l, --list-available-configs     list all available starters and presets
  --no-commit                      do not commit the project after creation
  --no-install                     do not install dependencies after creation
  --create-github-repo <visibility> create a GitHub repository
                                   (choices: "public", "private")
  --no-create-github-repo          disable GitHub repository creation
  -V, --version                    output the version number
  -h, --help                       display help
```

### Presets

Use `--with <preset>:<package-name>` for each additional package. Package names
must be unique within a project.

| Preset | Package contents |
| --- | --- |
| `reactjs` | Unstyled React UI package |
| `nodejs` | Fastify Node.js backend package |
| `nodejs-sqlite` | Fastify Node.js backend with SQLite and Drizzle |

The workspace root is created by an internal `workspace-root` preset and is
not directly available through `--with`.

List the presets and starters from the package:

```bash
npx @dtrw/create-dtrw-app --list-available-configs
```

### Starter presets

A starter adds a fixed set of packages:

| Starter | Packages |
| --- | --- |
| `ui-only` | `frontend` using `reactjs` |
| `fullstack` | `frontend` using `reactjs`; `backend` using `nodejs` |
| `fullstack-sqlite` | `frontend` using `reactjs`; `backend` using `nodejs-sqlite` |

A starter may be combined with `--with`, provided that neither option declares
the same package name.

Examples:

```bash
# React UI
npx @dtrw/create-dtrw-app shop --starter ui-only

# React UI plus a Node.js API
npx @dtrw/create-dtrw-app shop --starter fullstack

# React UI plus a SQLite-backed API
npx @dtrw/create-dtrw-app shop --starter fullstack-sqlite

# Custom package names
npx @dtrw/create-dtrw-app shop \
  --with reactjs:web \
  --with nodejs-sqlite:api

# Generate without installing or committing
npx @dtrw/create-dtrw-app shop --starter fullstack --no-install --no-commit

# Create a private GitHub repository
npx @dtrw/create-dtrw-app shop --starter fullstack --create-github-repo private
```

GitHub repository creation requires the GitHub CLI (`gh`) to be installed and
authenticated. If either condition is not met, creation is skipped. The default
visibility is `public`; pass `--no-create-github-repo` to disable it.

## Generated workspace

A generated workspace uses a pnpm monorepo layout:

```text
dtrw-my-app/
├── packages/
│   ├── frontend/
│   └── backend/
├── docker-compose.yml
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── .github/
```

The workspace template includes:

- pnpm workspace configuration
- TypeScript project configuration
- Vitest configuration
- Docker Compose services
- GitHub Actions workflows
- release, commit lint, Husky, Renovate, and VS Code configuration
- shared validation and parallel task scripts

React presets generate an unstyled Vite application. Node.js presets generate
a Fastify package. The SQLite variant adds Drizzle configuration, schema
directories, and SQLite-backed Docker settings.

Each preset adds a Docker Compose service for its package. Generated packages
are also recorded in the root `package.json` under
`create-dtrw-app.templatesUsed`.

## Creation workflow

1. Commander validates CLI syntax and preset names.
2. The create handler performs Git prerequisites checks.
3. `scaffoldContext` creates a filesystem-aware project context and resolves
   project and package paths.
4. The internal `workspace-root` preset copies the shared workspace template.
5. Selected presets copy and render their package templates.
6. Git is initialized; dependencies and tests run according to CLI options.
7. Files are committed unless `--no-commit` is used.
8. Optionally, `gh` creates a GitHub repository and adds it as the `origin`
   remote.

## Architecture

```text
src/cli/create/
├── index.ts       Commander CLI definition
├── handler.ts     prechecks and create orchestration
└── utils.ts       prerequisite checks and preset normalization

src/commands/create/
└── index.ts       scaffold execution and post-generation steps

src/core/
├── const.ts       shared project-name prefix
└── context.ts     filesystem and generator context

src/presets/
├── index.ts       preset and starter registry
├── internal/      base preset and template-source abstractions
└── presets/       React, Node.js, SQLite, and workspace presets

src/external-tools/
└── git and gh     prerequisite and repository integration

templates/
├── workspace-root/
├── reactjs/
├── nodejs/
└── nodejs-sqlite/
```

### Presets

Presets are stateful about configuration but receive all generated values
through `ProjectContext`. Each preset executes a source strategy and may add
extra project actions, such as Docker Compose services.

### Sources

`TemplateSource` copies template directories and renders `.hbs` files with
Handlebars substitutions. `nodejs-sqlite` renders the base `nodejs` template
and then overlays the `nodejs-sqlite` template.

`CommandSource` and `WebSource` interfaces are reserved for future preset
implementations.

### The `dtrw-scripts` executable

The package also exposes a `dtrw-scripts` binary with helper commands for
workspace maintenance:

- `dtrw-scripts validate-workspace` (`vw`) validates package names against
  their paths.
- `dtrw-scripts run-parallel <arg>` (`rp`) runs a script or executable across
  packages in parallel.

## Development

```bash
pnpm install
pnpm build
pnpm test
```

Run the create CLI directly during development:

```bash
pnpm dev:create -- my-app --starter fullstack
```
