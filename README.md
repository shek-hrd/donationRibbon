# donationRibbon

A polite, smart, self-minimizing donation ribbon for every page and project.

One line to embed. Zero dependencies. Never suggests amounts. Never interrupts.

## Embed

Paste this into any HTML page — that is the entire integration:

```html
<script src="https://cdn.jsdelivr.net/gh/shek-hrd/donationRibbon@main/donation-ribbon.js" defer></script>
```

Works on plain HTML, GitHub Pages, React, Vue, WordPress, anything that renders a page.
For a locked-down version, pin the exact commit instead of `@main`:

```html
<script src="https://cdn.jsdelivr.net/gh/shek-hrd/donationRibbon@6cbc57a/donation-ribbon.js" defer></script>
```

(Once you publish a release tag on GitHub, you can pin that instead, e.g. `@v1.0.0`.)

## How it behaves

- **Waits for a quiet moment** — the ribbon only appears after the visitor has been
  idle for 20 seconds (configurable). It never pops in mid-scroll or mid-typing.
- **Finds the empty corner** — it samples both bottom corners of the page and
  picks the emptier one, so it never sits on top of your content or widgets.
- **Progressive disclosure** — first a small "Support this work" pill; clicking it
  expands into the full card with the ideas globe link, wallet address and actions.
- **Self-minimizing** — if the pill is ignored for a minute, it quietly shrinks to
  a tiny heart dot. If the visitor minimizes it, that choice is remembered
  (localStorage) on every following visit. The dot always remains one click away.
- **No preset amounts** — there are no suggested figures anywhere. The wallet deep
  link opens without an amount, so the giver always chooses.
- **Click to copy** — clicking the address (or Copy) puts the full address on the
  clipboard, with visual confirmation.
- **Rotating encouragement** — the card cycles through short, warm messages.
- **Never renders inside iframes**, never double-initializes, respects
  `prefers-reduced-motion`, isolated in Shadow DOM so host page styles are untouched.

## Configuration

All options are data attributes on the script tag — the defaults work everywhere:

```html
<script src="https://cdn.jsdelivr.net/gh/shek-hrd/donationRibbon@main/donation-ribbon.js" defer
  data-address="UQCBkpiM6CQ3H9RmmRTPZf7lcLQVYeLcT5pHZvw-rHFKbm9O"
  data-idle="30"
  data-side="auto"
  data-messages="Custom line one|Custom line two"></script>
```

| Attribute          | Default                                                   | Meaning                                             |
| ------------------ | --------------------------------------------------------- | --------------------------------------------------- |
| `data-address`     | NC Wallet TON address (below)                              | Wallet address shown and copied                      |
| `data-explorer`    | `https://tonviewer.com/<address>`                          | Block explorer link                                  |
| `data-transfer`    | `ton://transfer/<address>`                                 | Deep link opened by the Send button                  |
| `data-network`     | `TON`                                                      | Network label shown next to the address             |
| `data-globe`       | `https://shek-hrd.github.io/breakthroughIdeas/`             | The ideas globe / portfolio the ribbon points to     |
| `data-globe-label` | `Explore the breakthroughIdeas globe`                      | Text for the globe link                              |
| `data-idle`        | `20` (seconds, minimum 3)                                   | Idle time before the pill appears                    |
| `data-side`        | `auto` (`auto` \| `left` \| `right`)                       | Corner placement; `auto` picks the emptier one      |
| `data-messages`    | built-in set                                               | Pipe-separated encouragement lines                   |

### Using a different network

The widget is chain-agnostic: point it at any address by overriding the four
relevant attributes. Examples:

- **EVM (Ethereum, Base, Polygon...)**: `data-address="0x…" data-network="ETH" data-explorer="https://etherscan.io/address/0x…" data-transfer="ethereum:0x…"`
- **Bitcoin**: `data-address="bc1…" data-network="BTC" data-explorer="https://mempool.space/address/bc1…" data-transfer="bitcoin:bc1…"`
- **Solana**: `data-address="…" data-network="SOL" data-explorer="https://solscan.io/account/…" data-transfer="solana:…"`

## Wallet

The default address is an NC Wallet TON address:

```
UQCBkpiM6CQ3H9RmmRTPZf7lcLQVYeLcT5pHZvw-rHFKbm9O
```

Why TON via NC Wallet:

- **No limits** — NC Wallet imposes no minimums or maximums on sending or receiving,
  and there are no preset amounts anywhere in the widget.
- **Lowest fees** — NC Wallet charges no wallet-side commission; the TON network fee
  is a flat fraction of a cent regardless of the transferred amount.
- **Compatibility** — the single TON address also receives USDT-on-TON and other
  TON jettons. NC Wallet itself supports many chains if you expand later.

Useful links:

- Block explorer: <https://tonviewer.com/UQCBkpiM6CQ3H9RmmRTPZf7lcLQVYeLcT5pHZvw-rHFKbm9O>
- Alternative explorer: <https://tonscan.org/address/UQCBkpiM6CQ3H9RmmRTPZf7lcLQVYeLcT5pHZvw-rHFKbm9O>
- Wallet deep link: `ton://transfer/UQCBkpiM6CQ3H9RmmRTPZf7lcLQVYeLcT5pHZvw-rHFKbm9O`

Note: fresh TON addresses appear as *uninitialized* in explorers until the first
incoming transfer activates the account on-chain — that is normal TON behavior,
not an error. Sending any amount (even a fraction of TON) activates it.

## Demo

Enable GitHub Pages (Settings → Pages → branch `main`, folder `/root`) and the
demo page in this repo (`index.html`) is served at:

```
https://shek-hrd.github.io/donationRibbon/
```

The demo embeds the ribbon exactly the way real pages do, with `data-idle="3"`
so the pill appears quickly.

## Repository layout

```
donation-ribbon.js  — the entire widget (embeddable, no dependencies)
index.html          — demo page (GitHub Pages ready)
README.md           — this file
LICENSE             — MIT
```

## Debug / demo API

A small, optional `window.DonationRibbon` object is exposed:

- `DonationRibbon.show()` — open the card immediately
- `DonationRibbon.minimize()` — minimize to the dot and remember
- `DonationRibbon.reset()` — forget the minimized state and re-arm

## License

MIT — see [LICENSE](LICENSE).
