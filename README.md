# sgu.life

Sarah Gu’s personal site uses the Next.js App Router, React, TypeScript, and Three.js. The home page renders the interactive brain in WebGL and falls back to a set of buttons when WebGL is unavailable.

## Local development

Use Node.js 24 and npm. From the project root, run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The portfolio works without credentials. For chat or analytics, copy `.env.example` to `.env.local` and configure only the services you use. Keep credentials and private text examples out of Git.

## Updating the site

- Edit `data/brain-content.json` for the About page, experience timeline, projects, trips, and music. The first project and first job appear in the homepage previews. Keep slugs stable so shared links keep working.
- Put images in `public/sgu/`. Paths in the content start with `/sgu/`.
- Edit `data/books.json` and add corresponding covers in `public/books/`. The first book marked `reading` appears in the homepage readout.
- Run `npm run sync:substack` to refresh the blog and its covers. Review changes to `data/blog-posts.json` and `public/sgu/blog/` before deploying.
- Run `npm run gen:world-paths` after changing the map projection or source geography. This regenerates `lib/world-paths.generated.ts`.

## AI Twin

The chat is available at `/twin`. Requests to the root of `twin.sgu.life` use the same page. Set `ANTHROPIC_API_KEY` for replies. To enable both models in production, supply `TINKER_API_KEY` at build time and runtime. Development shows both models and expects a local fine-tuned model at `http://127.0.0.1:4478` when no Tinker key is set.

Keep the public facts in `lib/twin/personal.ts` dated. The prompts and example texts can influence replies, so use only material you are comfortable sharing.

`NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` enables browser analytics. Separately, `POSTHOG_KEY` enables server-side chat and vote analytics. With that key configured, PostHog receives the recent message history, the model reply and a persistent visitor ID. The composer discloses this before visitors send a message.

## Checks and production preview

```sh
npm run lint
npm test
npm run build
npm run test:build
npm start
```

The first test suite checks chat limits, content links and images. The second inspects the generated HTML, so run it after a fresh build. Neither suite calls a live AI service.
