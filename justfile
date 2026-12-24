set positional-arguments := true

# List available recipes.
default:
    @just --list

# Install dependencies on a fresh checkout or when the lockfile changes.
_deps:
    [ node_modules/.package-lock.json -nt package-lock.json ] && node -e 'import("vite")' 2>/dev/null || npm ci

# Install locked dependencies and Chromium if needed.
setup: _deps
    if [ ! -x "${CHROMIUM_PATH:-/usr/bin/chromium}" ]; then npx playwright install chromium; fi

# Start Vite on port 4173.
dev: _deps
    npm start

# Build the static site in dist/.
build: _deps
    npm run build

# Serve a fresh production build on port 4175.
preview: build
    npx vite preview --host 0.0.0.0 --port 4175 --strictPort

# Run all unit and browser tests.
test: _deps
    npm test

# Run Vitest, optionally filtered by file.
unit *args: _deps
    npm run unit -- "$@"

# Run Playwright against a production build.
e2e *args: _deps
    npm run e2e -- "$@"

# Compare screenshots with your local baselines.
visual: _deps
    VISUAL=1 npm run e2e -- -g layouts

# Write local screenshot baselines to contact/.
baseline: _deps
    VISUAL=1 npm run e2e -- -g layouts --update-snapshots

# Check formatting without editing files.
check: _deps
    npx prettier --check src tests *.config.js index.html

# Format the app, tests and configuration.
fmt: _deps
    npx prettier --write src tests *.config.js index.html
