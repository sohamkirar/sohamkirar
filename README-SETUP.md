# Setup

1. Copy this project into the existing `sohamkirar/sohamkirar` profile repository. Keep the repository public.
2. Keep `profile/avatar.webp` as the supplied profile illustration, or replace it with another image you own.
3. Review `profile/config.json`. The role, bio, stack, project list and social URLs are editable there. The current project list intentionally includes only the two public repositories identified for this profile. Remove or edit any technology that you do not personally use.
4. Run locally with Node.js 22+: `npm install`, then `GITHUB_TOKEN=YOUR_TOKEN npm run build`. A fine-grained token with read-only access to public profile/repository data is sufficient for GraphQL contribution calendar data. Do not commit the token.
5. Push the files. GitHub Actions runs daily and on pushes. The workflow uses the repository's built-in `GITHUB_TOKEN`; ensure Settings → Actions → General → Workflow permissions allows read and write access.

If the workflow cannot push, check the repository Actions workflow permissions. The profile README and all generated SVGs are committed to the profile repository.

Note: GitHub README images are static image documents; the small animations are CSS keyframes embedded inside each SVG. Some clients may disable or not animate SVGs. The `prefers-reduced-motion` rule leaves cards in their finished state.
