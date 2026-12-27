# Decision record — roadmap clarification answers (2026-11-28)

Source: user answers to coordinator question tool. Status: accepted. Recorded by coordinator.

1. JWT/JWKS verification: approve adding `jose` to `apps/registry-api` for local bearer-token verification. No hand-rolled verifier.
2. Live verification: code and controlled tests only. No Cloudflare tunnel, live OAuth, live webhook delivery, or live JWKS calls. Secret values in `.env.local` must not be read or logged.
3. Deployment artifacts: add platform configuration and documentation (`vercel.json`, `render.yaml`, env template/docs, deployment guide), but never deploy.
4. IDE files: add `.idea/` to `.gitignore`; preserve existing user files and do not commit them.
5. Dashboard data: Phase F6 uses repository ports with realistic fixtures and honest empty/error states; persistence is connected in P1-P4.
6. Auth pages: `/register` is a truthful GitHub sign-up/sign-in entry point; `/forgot-password` states that password reset is unavailable under GitHub-only auth and offers GitHub sign-in/support guidance. No fake success states.

These answers supplement `.agents/decisions/DECISION-ROADMAP-001.md`. Where they overlap, the later answer wins.
