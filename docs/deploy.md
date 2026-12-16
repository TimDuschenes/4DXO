# Deploy checklist (GitHub Pages + 4DXO.com)

Not started. Do in order. Steps 1–2 belong to sub-phase 1i; steps 3–4 to Phase 2 step 2a; step 5 to 2c.

## Open questions (answer before starting)
- [x] Do I own `4DXO.com`? Where is it registered? (Yes, registered.)
- [x] Public repo OK? (Yes.)
- [x] SSH key per account, or `gh auth login` per account? (SSH key per account.)

## 1. Repo on the personal account
- [x] Create an empty repo under the personal account
- [x] Set up auth for that account (SSH key + host alias in `~/.ssh/config`, or `gh auth login`)
- [x] Set repo-local `user.name` and `user.email` so commits use the right identity (done via folder rule in `~/.gitconfig`)
- [x] Check nothing private is in the files or history before the first push
- [x] Never commit the Supabase `service_role` key (the anon key is fine; row-level security protects the data)
- [x] Add the remote, push

## 2. Phase 1 deploy to the default github.io URL
- [x] Add a GitHub Actions workflow: install, build with Vite, publish to Pages
- [x] Repo Settings > Pages: source = GitHub Actions
- [x] Confirm `https://<account>.github.io/<repo>/` loads and a full game completes (1i check)

## 3. Custom domain
- [x] Register `4DXO.com` if not owned (Cloudflare Registrar charges at cost; Namecheap is fine)
- [x] Verify the domain in the GitHub account's Pages settings (stops others claiming it)
- [x] DNS: A records for the apex to GitHub's Pages IPs, plus AAAA records (current values: GitHub docs, "Managing a custom domain for your GitHub Pages site")
- [x] DNS: `www` CNAME to `<account>.github.io`
- [x] Add a `CNAME` file containing `4dxo.com` to the build output (e.g. `apps/web/public/CNAME`)
- [x] Set the custom domain in repo Settings > Pages
- [x] Set Vite `base` to `/`
- [x] Wait for the certificate (minutes to an hour), then tick "Enforce HTTPS"

## 4. Routing fallback (Phase 2 step 2a)
- [x] Copy `index.html` to `404.html` in the build so `/<game-code>` paths load the app (Vite plugin in `vite.config.ts`)
- [ ] The app decides whether the code exists and shows its own 404 screen (2e; for now any unknown path shows 404)

## 5. Supabase (Phase 2 step 2c)
- [x] Create a free account at supabase.com (no credit card). Use the personal GitHub account (`TimDuschenes`, log into it in the browser first) or a personal email, not the work account. The login is only for the dashboard; the site never uses it
- [x] Choose the Free plan on the organization Supabase creates
- [x] Create a project (e.g. `4dxo`) in the region closest to you and your players
- [x] Set the database password and save it in a password manager (never in the repo; Claude doesn't need it)
- [x] Authentication > Sign In / Providers: enable anonymous sign-ins (this is how players are identified, separate from your own login)
- [x] Set the site URL to `https://4DXO.com`
- [x] Store the project URL and anon key as repo variables; read them at build time
- [ ] Never commit the `service_role` key (see step 1)
- [ ] Note: free projects pause after about a week of inactivity
