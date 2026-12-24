# Public GitHub Sync Checklist

Use this quick checklist before flipping your repository from **private** to **public**.

## 1. Move Unfiled IP & Legal Drafts to a Private Repo
Publishing draft patent claims publicly before filing starts public-disclosure clocks in many jurisdictions. Keep these out of a public repo unless counsel confirms they are already filed or cleared:
- `docs/PATENT_SPECIFICATION.md`
- `docs/OWNERSHIP_VESTING_DECLARATION.md`
- `docs/NON_DISCLOSURE_AGREEMENT.md`
- `docs/BIG_TECH_PROP_LETTERS.md`

## 2. Review Public Contact Info
- `overly.averted@icloud.com` is intentionally listed in `README.md`, `public/privacy.html`, and legal/venue templates. Keep it only if you want it publicly reachable; otherwise swap it for a dedicated project alias (e.g., `privacy@yourdomain.org`).
- Your personal account email is **not** present anywhere in the codebase.

## 3. Secrets & Local Artifacts (Already Protected)
- `.env*` (except placeholder `.env.example`), `*.pem`, `*.key`, `*.p12`, `*.jks`, `*.keystore`, `*.mobileprovision`, `*.bbvault.json`, `service-account*.json`, and `firebase-applet-config.json` are excluded in `.gitignore`.
- No hardcoded API keys or private keys exist in source files.

## 4. Run Pre-Push Verification
```bash
npm run lint
npm test
node production_assets/sdk/verify_conformance.mjs
npm run build
```
