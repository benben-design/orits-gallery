---
paths:
  - 'app/**/*.js'
  - 'components/**'
  - 'lib/**/*.js'
  - 'scripts/**'
---

# Code Style

- ES modules, JavaScript, no TypeScript. JSDoc on an exported function whose shape is not obvious. Import with the `@/` alias.
- Section-divider comments in longer files. Callbacks are named `on<Event>`.
- **Comment the why, not the what.** The files in `lib/` set the standard: they explain the rule a future reader would otherwise break.
- **Exported constants over repeated literals**: `WORK_STATUSES`, `WORK_CATEGORIES`, `IMAGE_TYPES`.
- **No state management library.** Local state, lifted to the nearest common ancestor. The cart uses a React context because that ancestor is the public layout, a server component that
  cannot hold state. Reach for one only then, not because passing a prop down two levels feels tedious.
- **Keep dependencies minimal.** Prefer a platform feature or twenty lines to a package. `server-only` and `lucide-react` are deliberate exceptions.

## Icons

**`lucide-react` is the one icon set**, at `strokeWidth={1.5}` to sit with the hairlines. It is not a licence for a component library.

- **Every lucide icon is a client component. Never put one in `ArtworkCard` or `ArtworkFrame`**, or the gallery grid goes to the browser.
- **Every button pairs an icon with its label**, or carries the label as `aria-label` when it shows the icon alone. 14px beside small text, 16px in navigation, 18px on a full-size
  control.
- An underlined label puts the underline on a `<span>` around the words. A rule running under an icon reads as a mistake.
- **Brand logos come from Tabler's outline set**, because lucide dropped them, and are drawn **in ink**, never in the brand's colour.

**One icon means one action, everywhere:**

| Action | Icon |
|---|---|
| Add to cart, the cart | `ShoppingBag` |
| Buy now, checkout, purchase | `CreditCard` |
| Remove | `Trash2` |
| Close a panel | `X` |
| View full screen | `Maximize2` |
| Previous, next image | `ChevronLeft`, `ChevronRight`, swapped in Hebrew |
| Sign in, sign out | `LogIn`, `LogOut` |
| Save | `Save` |
| Translate, approve | `Languages`, `Check` |
| Stop, play the hero loop | `Pause`, `Play` |
| Try again | `RotateCcw` |
| Call, write | `Phone`, `Mail` |
| Star for the homepage | `Star`, filled when on |
| WhatsApp, Instagram, Facebook | `WhatsAppIcon`, `InstagramIcon`, `FacebookIcon` in `components/ui` |

**`X` means close and nothing else.** One symbol cannot mean both "shut this panel" and "delete this".
