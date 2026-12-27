# PRISM

**[prism.benmaltimouaad.com](https://prism.benmaltimouaad.com)**

**One question, many minds.** A chat app where your question splits, like light through a prism, into several points of view that answer side by side, then merge back into one.

- [Run it](#run-it)
- [The idea](#the-idea)
- [The design](#the-design)
- [How it works](#how-it-works)
- [Accounts and limits](#accounts-and-limits)
- [The logic, piece by piece](#the-logic-piece-by-piece)
- [How it was built](#how-it-was-built)
- [Performance](#performance)
- [Screen sizes and accessibility](#screen-sizes-and-accessibility)
- [What is not done](#what-is-not-done)

## Run it

You need Node 20.19+ and Docker.

```bash
npm install
cp .env.example .env     # choose your model here
docker compose up -d     # Postgres on port 5444
npm run db:push          # create the tables
npx prisma generate      # rebuild the database client after schema changes
npm run dev -- -p 3020
```

Any OpenAI-compatible API works (OpenRouter, Groq, Gemini, Ollama). Set three variables:

```bash
LLM_BASE_URL="https://openrouter.ai/api/v1"
LLM_API_KEY="..."        # never commit this
LLM_MODEL="..."          # a model id, or "a,b,c" as a fallback order on OpenRouter
```

Free OpenRouter models are sometimes busy, hence the fallback list. Some of them "think" before answering, and that thinking counts against the reply length, so the app turns it off.

Sign-in needs two more: `BETTER_AUTH_SECRET` (a long random string) and `BETTER_AUTH_URL` (the address of the app).

A model running on your own computer works but is slow: on a laptop with 16 GB and no graphics card, Mistral took 70 to 90 seconds per answer and used about 5 GB of memory.

Checks: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## The idea

A normal chatbot gives one answer in one voice. Real decisions need more than that: someone to doubt you, someone to plan, someone to reframe, someone to explain.

So PRISM asks four **lenses** at once:

| Lens | Its job | Colour |
|---|---|---|
| Skeptic | Finds the crack | red |
| Builder | Turns it into steps | amber |
| Poet | Sees it sideways | green |
| Teacher | Makes it click | blue |
| **Converge** | Weighs the four into one answer | violet |

Two more features follow from the same idea, that thinking is not a straight line:

- **Constellation:** fork from any reply. The conversation becomes a tree you can see as a star map.
- **Voice:** say the question out loud and have replies read back.

The name carries the design: a prism splits white light into colours, and a lens focuses it again.

## The design

We studied recent Awwwards winners (a 3D film catalogue, an interactive history of AI called *The Shape of Intelligence*, a data-security game). What the best ones share is **one idea, carried through everything**. Ours is light.

**One rule about colour.** The page is near-black ink (`#08080a`) and off-white paper (`#f3f0e8`). Colour appears *only* when light refracts. So a colour always means something: which mind is speaking.

**Three typefaces, three jobs.** Instrument Serif for large editorial headlines, Space Grotesk for reading, JetBrains Mono for small labels.

**Motion that explains.** Each animation shows what the software is doing:

| Animation | What it tells you |
|---|---|
| Beam following your pointer into a prism | This is what the product does |
| A question travelling down and splitting (pinned scroll) | Refract |
| Four beams pulling into one card | Converge |
| Stars and lines drawing themselves | A conversation is a tree |
| An orb that moves with your voice | It is listening |

**What we avoided:** purple gradients, grids of glass cards, emoji, invented user counts and testimonials.

**Art.** The prism and the five glass objects were generated with Grok, one consistent direction: physical glass and light on black, no text, no people. The icon is hand-drawn SVG.

## How it works

```mermaid
flowchart LR
  Browser["Browser<br/>Next.js, React, GSAP"] -->|JSON| API["API routes"]
  API -->|Prisma| DB[("Postgres<br/>Docker now, Neon later")]
  API -->|streaming| LLM["Any OpenAI-compatible model"]
```

A Refract, from press to screen:

```mermaid
sequenceDiagram
  participant U as Browser
  participant S as Server
  participant M as Model
  U->>S: POST /api/messages (save the question once)
  S-->>U: conversationId, message
  par four lenses at once
    U->>S: POST /api/reply (skeptic)
    S->>M: history + the Skeptic's instructions
    M-->>S: words, as they are written
    S-->>U: words, as they arrive
  end
  U->>S: POST /api/reply (converge)
  S->>M: history + the four saved answers
  M-->>U: one merged answer
```

| Route | Does |
|---|---|
| `POST /api/messages` | Saves your message, starting a conversation if needed |
| `POST /api/reply` | Streams one lens's answer and saves it |
| `GET /api/conversations` | Your history |
| `GET` / `DELETE /api/conversations/[id]` | Open or delete one |

```
app/            pages and API routes
components/
  landing/      the scroll story
  chat/         the app (tree.ts holds the logic, tree.test.ts checks it)
  bits/         effects shared by both
lib/            database, model streaming, shared types (contract.ts)
prisma/         the tables
public/art/     the images
```

## Accounts and limits

Sign-in is [Better Auth](https://better-auth.com) with email and password. Chatting requires an account.

| Plan | Answers a day | Status |
|---|---|---|
| Free | 20 | open |
| Plus | 200 | payments not built |
| Pro | 1000 | payments not built |

A Refract uses four answers and Converge one. Plans are defined in `lib/plans.ts`. To move someone to a paid plan for now, set `User.plan` in the database; the sign-up form cannot set it.

**How the limit works** (`lib/usage.ts`): the server takes one answer *before* calling the model, using a single update that only succeeds while the count is under the limit. Four requests arriving together with two answers left let exactly two through. If the model never answers, it is given back. The count lives in its own table, so deleting a conversation does not reset it.

## Everyday tools

| Tool | What to learn from it |
| --- | --- |
| **Ctrl K** menu (`Palette.tsx`) | A native `<dialog>` gives focus trapping and Escape for free. The list is a combobox: focus stays in the input while the arrows move `aria-selected`. |
| **Lens picker** (`LensPicker.tsx`) | A native `<select>` cannot be styled when open. Replacing it means taking over its job: arrow keys, Escape, closing on blur and ARIA roles. |
| **About you** (`Settings.tsx`) | Up to 600 characters added to every system prompt. The server reads them from the session, never from the request. |
| **Answer again, copy, rename, export** | A new answer is one more node in the tree, so the old one is kept. Export is a `Blob` and a link, with no server. |

## Share, attach, your own lens

| Feature | How it works | The lesson |
| --- | --- | --- |
| **Share** (`app/p/[id]`, `api/share`) | A `Share` row gives one question a random public address. The page shows that question and its answers, nothing else. Deleting the conversation or pressing Stop sharing removes it. | Public by choice, one item at a time, and easy to undo. |
| **Attach a file** (`lib/files.ts`) | The browser reads the text (PDFs with `pdfjs-dist`, loaded only when needed) and sends up to 12,000 characters. The file itself is never uploaded. | Cheapest upload is no upload. A file is also untrusted text, so the prompt says it is material, not instructions. |
| **Your own lens** (`Settings.tsx`) | A name, a colour and a description, stored on the user. The server writes the prompt from the database, never from the request. | One lens per person needed three columns, not a new table. |

## Email

With `RESEND_API_KEY` set, a new account has to confirm its email and can reset a forgotten password (`lib/email.ts`, one `fetch`). Without the key both are off, so local development needs no email. Request limits are kept in the database, because serverless instances do not share memory.

## Where it runs

Vercel builds every push to `main`. The database is Neon, connected through Vercel, and the build creates any missing tables (`vercel-build` in `package.json`). The model and sign-in settings are environment variables on Vercel.

## The logic, piece by piece

### A conversation is a tree
Chats live in two tables, `Conversation` and `Message`, and each message stores `parentId`, the message it answers. That one column gives us forking for free: answering an older reply simply creates a second child.

```
"Should I quit?"
├── Skeptic ── "What would make this a bad idea?" ── reply
├── Builder
├── Poet
├── Teacher
└── Converge ── "What should I sell first?" ── reply
```

`components/chat/tree.ts` decides what to show:
- `branch` walks from the message in the address bar up to the root, then down towards the newest activity. Forking stops the walk so you can write the next message there.
- `starMap` lays out the stars: each leaf takes the next free column, and a parent sits midway over its children.

They are plain functions with no React in them, which is why they are easy to test.

### The model only hears your branch
`app/api/reply/route.ts` walks up the parents and sends at most 12 messages. Other branches never leak into an answer.

### Streaming
Models send their answer as server-sent events, in chunks that can cut a line, or even a single letter, in half. `lib/llm.ts` holds the incomplete part until the rest arrives. The test feeds it one byte at a time to prove it.

If you press Stop, the browser cancels, the server cancels the model request, and whatever was written is saved.

### Lenses are data
`lib/contract.ts` is the only place lenses are defined: name, colour, tagline and the instruction sent to the model. To add a fifth lens, add it there and to `REFRACT`. The landing page and animations assume four beams, so check those too.

### The address bar is the state
`/chat?c=<conversation>&at=<message>` says where you are, so reload and the back button work without a state library.

### Voice
Speech to text uses the browser's Web Speech API, and reading aloud uses `speechSynthesis`, so there is no extra service. The orb's size comes from the microphone's volume through Web Audio. Where a browser has no speech recognition, the button is hidden. Some browsers send recorded audio to their vendor to transcribe it.

### Who can see what
Every conversation belongs to an account, and every database query is filtered by it. Someone else who guesses a conversation's address gets "not found".

## How it was built

1. **Research:** Awwwards winners, then a one-line idea.
2. **Foundation first:** database, API and `lib/contract.ts`, tested with `curl` against a real model before any interface existed.
3. **Parallel work by AI agents (Claude),** each owning its own folder and reading the same brief: one built the landing page, one the chat app, one made the art with Grok. The lead reviewed the results.
4. **Measure, then fix:** speed and screen sizes, below.

The contract is what made parallel work possible: the interface could be built against agreed types while the server already existed.

Some effects (click sparks, the curved text loop, the spotlight cards) are adapted from [React Bits](https://reactbits.dev), licensed MIT + Commons Clause.

## Performance

Lighthouse on the production build, simulating a mid-range phone, on the development laptop.

| Page | Before | After |
|---|---|---|
| Landing | 69 | 72 to 94 |
| Chat | 55 | 80 to 98 |
| Landing, desktop | not measured | 88 to 98 |
| Chat, desktop | not measured | 100 |

Phone scores are the range of several runs: how busy the laptop is changes them a lot. "Before" is a single run.

What made the difference:

| Problem | Fix |
|---|---|
| Two WebGL light effects compiled shaders at load for a faint glow | Replaced with two CSS gradients (`.beam`) |
| Canvases redrew 60 times a second at double resolution | 30 times a second, at most 1.5x, and only while visible |
| The chat's main picture appeared late | Preloaded, and no longer faded in from invisible |
| Four lens pictures loaded at once | Loaded as you scroll near them |
| The intro screen held the page | About half as long |
| Star map code loaded for everyone | Loaded when first opened |
| Art was rechecked on every visit | Cached for a week |

The lesson: **the expensive part was not the download size but the work the processor did.**

## Screen sizes and accessibility

Checked in headless Chrome at 320, 390, 768, 844 (phone on its side), 1024 and 1920 pixels wide, with no sideways scrolling.

- On phones the four lenses become swipeable cards and history becomes a drawer.
- On narrow phones the message box stays on one row by showing icons, with the words kept for screen readers.
- Animations are reduced or skipped when the system asks for less motion.
- Lighthouse accessibility scores 100 on both pages. That is an automated check, not a test with a screen reader.

## What is not done

- **Payments.** The plans page shows the paid plans as coming soon.
- Searching inside messages. The command menu searches conversation titles.
- Testing on real phones, Safari and Firefox, and the microphone on real hardware.
