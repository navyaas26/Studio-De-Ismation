# Studio De Ismation

Local portfolio and reusable single-admin CMS built with SolidJS 2, TypeScript, Vite, Tailwind CSS, and components from the shadcn-solidjs registry.

## Run locally

Use Node.js 22.13 or newer.

```sh
npm ci
npm run admin:password
npm run dev
```

Open the URL Vite prints. Append `/admin` and enter the generated password to edit projects, upload and reorder images, and edit Home, About, Services, and Contact. Run the password command again to reset the credential and invalidate existing admin sessions.

The server binds to loopback. SQLite stores content, the password hash, and uploaded files under `.data/`. Back up that folder to preserve local edits. The browser shares saved content across sessions on the same local server. For a production hosting decision, the local Vite integration and local password setup will need a deployment-specific configuration.

## Verify the build

```sh
npm run check
npm run build
npm run preview
```

Preview runs the same local CMS API as development.

## Reuse the CMS

- `src/ui/` holds the Solid 2 shadcn primitives. The shared canvas, pencil, and component tokens are in `src/style.css`.
- `src/cms/fields.tsx` provides reusable text, choice, file, and ordered image inputs.
- `src/cms/content.mjs` defines editable fields, project validation, and dummy data. The page editor takes its field labels and controls from this schema.
- `src/cms/api.ts` and `server/` handle content, sign-in, uploads, and persistence.
- `src/flipbook.tsx` takes an ordered list of images and uses the supplied Grafitec sheet-turn logic for desktop spreads and single mobile pages.

The portfolio uses the approved canvas texture at 12% opacity, the design-preview logo, and sample imagery. Final client copy, images, and the logo PDF are pending. Replace the preview logo with the converted vector when the PDF arrives.
