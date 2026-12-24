# leanSPHINCS · A visual guide to hash-based signatures

*author note: i had fun with this one, hope it provides others some usefulness and enjoyment too! of course it is 110% LLM coded, i built it as a learning exercise, let me know in the issues if you find anything amiss...*

Flip one bit, follow the hashes, and see how a verifier reconstructs a public key. Start with an eight-bit message in **TOY**, then switch to **FULL** to see how a 6,772-byte leanSPHINCS sig fits together.

[Run locally](#run-locally) · [Follow one chain](#follow-one-chain) · [Compare modes](#compare-modes) · [On a phone](#on-a-phone) · [Development](#development)

![FULL mode: 17 FORS trees feed three WOTS+C layers up to the green public root, with the message and sig details beside them](docs/full.png)

*FULL · Read from the bottom up. The 17 trees at the bottom feed the first layer. Follow the dotted lines from left to right to reach the green public root.*

> [!WARNING]
> **Educational software.** FULL uses a public, all-zero demo seed. Anyone can reproduce the key and sign with it. The upstream scheme is under audit. Never use this demo key for funds or authentication.

## Run locally

With [just](https://just.systems/) and **Node.js 24** installed, run

```sh
just dev
```

It installs the dependencies on the first run. Without just, use `npm ci && npm start`.

Open [TOY](http://localhost:4173/), [MIDI](http://localhost:4173/?profile=midi) or [FULL](http://localhost:4173/?profile=full). The switch beside **leanSPHINCS** takes you between them. All three run in your browser. Reloading or switching modes starts a fresh session.

## Follow one chain

Open TOY with the initial message `01101011`. Turn on **# Hashes** and select the green hexagon. The inspector shows the public root, `cf5b9f`. Flip a bit and watch which paths change while the root stays fixed.

![TOY mode with hash values shown, the public root selected and its inspector open](docs/toy.png)

**Where does Alice stop hashing?** Restore the starting bits and open **EXPLAIN → SIGN**. In layer 0, chain 2, the digit is **2**. Alice hashes twice and puts `b32e57` in the sig.

In **VERIFY**, Bob independently derives the same digit. The chain ends at position 3, so he hashes `b32e57` **once** to get `c6e0fb`. He combines all four endpoints into the one-time public key `647601`. Alice can be offline for the entire verification.

| Alice · SIGN | Bob · VERIFY | Saved sigs · LOG |
| :---: | :---: | :---: |
| <img src="docs/sign.png" alt="Alice’s digits, hash counts and published values" width="280"> | <img src="docs/verify.png" alt="Bob’s remaining hashes and the endpoints he reconstructs" width="280"> | <img src="docs/log.png" alt="Two saved messages that landed on the same leaf" width="280"> |

- **SIG** links the values in the panel to the tree. Cyan triangles mark published values. Magenta circles mark values Bob computes. Hover or tap a node to inspect it. From the keyboard, Tab to the diagram, move with the arrow keys and press Enter.
- **EXPLAIN** separates signing from verification. Its **BDAY** tab covers the birthday example in every mode. FULL adds a **BYTES** tab for the sig layout.
- **LOG** stores one entry per message. Choose **Sign & remember**, edit the message, then replay the saved entry. **Details** opens a record without changing the live diagram. **Forget** removes just that record.

## Compare modes

| | TOY | MIDI | FULL |
| :--- | :--- | :--- | :--- |
| Message | 8 flippable bits | 16 flippable bits | 40 editable bytes |
| Hypertree heights, bottom first | 2 + 2 | 2 + 2 | 5 + 5 + 20 |
| FORS | 3 trees × 4 leaves | 4 trees × 8 leaves | 17 trees × 1,024 leaves |
| WOTS+C per layer | 4 chains × 4 positions | 8 chains × 4 positions | 40 chains × 16 positions |
| Digit sum | 7 | 13 | 375 |
| Birthday clash | Same leaf among 256 messages | Same leaf among 65,536 messages | Any pair among 2²⁰ kept leaves |
| Tree values | 24-bit toy mixer | 32-bit toy mixer | 160 bits · Keccak-256 and SHAKE256 |

**MIDI** keeps every node visible while doubling the number of chains in each layer. Select a FORS value in **SIG** to see where it sits in the tree. Each opening now includes one secret and three siblings. TOY and MIDI use a teaching model with a simple mixer. **Birthday clash** works in both. MIDI searches 65,536 messages for one that lands on the current leaf, and each tree holds eight secrets instead of four, so a forger needs more clashes before a fresh message is fully covered.

![MIDI mode with eight chains in each layer and four FORS trees](docs/midi.png)

FULL implements the [leanSPHINCS:160-v1 Standard profile](https://github.com/ethereum/lean-sphincs/tree/f563f22fd4c0b08921627a74915a1b9e7422285d). Select any byte, then use the eight bit buttons to edit it. Choose **2×** to pan through the paths, or select a chain to inspect its full 20-byte value.

A Web Worker builds the key once per visit. The Standard profile keeps 1,024 top-tree leaves and uses ten surrogate siblings above them. For each edit, the worker signs the latest message and verifies it using only the public key, message and serialized sig. The diagram draws the verified paths. **Birthday clash** runs a second worker that draws random messages until two land on one of the 1,048,576 kept hypertree leaves, usually after about 1,300 tries, then signs and remembers both. The Automated profile is outside the scope of this demo.

## On a phone

| TOY | MIDI | FULL |
| :---: | :---: | :---: |
| <img src="docs/phone-toy.png" alt="TOY on a phone" width="260"> | <img src="docs/phone-midi.png" alt="MIDI on a phone" width="260"> | <img src="docs/phone-full.png" alt="FULL on a phone" width="260"> |

## Development

Vue handles the controls and session state. D3 positions the TOY and MIDI graphs. Vite bundles the app, including the locally served Inter and IBM Plex Mono fonts. Run `npm run build` to produce the static site in `dist/`.

| Task | npm | [just](https://just.systems/) |
| :--- | :--- | :--- |
| Start the dev server | `npm start` | `just dev` |
| Run Vitest | `npm run unit` | `just unit` |
| Run Playwright | `npm run e2e` | `just e2e` |
| Run both suites | `npm test` | `just test` |
| Compare screenshots | `VISUAL=1 npm run e2e -- -g layouts` | `just visual` |
| Write screenshot baselines | `VISUAL=1 npm run e2e -- -g layouts --update-snapshots` | `just baseline` |

Playwright starts a production preview on port 4174. It uses Chromium at `/usr/bin/chromium` when available. Otherwise run `npx playwright install chromium` or set `CHROMIUM_PATH`. On a fresh checkout, `just setup` installs dependencies and handles the browser check.

**Reference checks.** The [scheme tests](src/standard/scheme.test.js) compare the public key and SHA-256 checksums of complete sigs against Ethereum’s [Python signer](https://github.com/ethereum/lean-sphincs/blob/f563f22fd4c0b08921627a74915a1b9e7422285d/evm/sphincs.py). The messages are 40 zero bytes and a byte ramp from 0 to 39. The [browser tests](tests/standard.spec.js) also check the downloaded sig.

**Visual checks.** The browser tests check layout and behaviour, and skip screenshot comparison by default. Screenshots depend on the machine, so none are committed. Run `just baseline` once, then `just visual` to compare your changes.

<details>
<summary>Source map</summary>

- [TOY and MIDI model](src/toy.js) · [Session state](src/session.js) · [Node inspector](src/explanations.js)
- [Graph](src/diagram/graph.js) · [Renderer](src/diagram/renderer.js) · [Hash label placement](src/diagram/labels.js)
- [FULL scheme](src/standard/scheme.js) · [Worker](src/standard/worker.js) · [Verified paths](src/standard/StandardTree.vue)
- [Vue entry point](src/main.js) · [Shared tabs](src/PanelTabs.vue)

The four control icons are from [Emoji One](https://github.com/EmojiTwo/emojitwo), taken from `@iconify-json/emojione@2.3.0` and licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The build ships credits in `THIRD-PARTY-NOTICES.txt` and library licenses in `THIRD-PARTY-LICENSES.md`.

</details>

## License

The code is [MIT](LICENSE). Fonts, libraries and emoji keep their own licenses, credited in [THIRD-PARTY-NOTICES.txt](public/THIRD-PARTY-NOTICES.txt) and in the `THIRD-PARTY-LICENSES.md` that each build generates.
