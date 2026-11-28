# ByFit

A mobile-first training planner built with plain HTML, CSS and JavaScript.

## Run the web app

Serve this folder over localhost or HTTPS, then open the local address in a browser. For example: python3 -m http.server 8080

The web version is also a PWA with a manifest and offline app shell.

## Included

- Dark, responsive interface designed around a mobile viewport and safe areas.
- Five-step onboarding for goal, experience, available equipment, training days and time per session. Age and weight are optional.
- Instant local routine plus an optional server-side AI planner. The plan adapts to days, duration, goal and available equipment.
- 41 exercise entries with movement cues and schematic SVG animations.
- Local-only demo sign-in and progress storage. Demo code: 246810. No email is sent; this is not secure authentication.

## AI endpoint

The serverless route at api/generate-plan uses an OpenAI-compatible chat completions endpoint. Configure these server environment variables:

- BYFIT_AI_API_KEY: required secret.
- BYFIT_AI_BASE_URL: optional endpoint URL; defaults to the OpenAI chat completions URL.
- BYFIT_AI_MODEL: optional model name.

If the AI route is not configured, the app keeps using its local routine generator. Never put provider keys in config.js or in the mobile app bundle.

## Build for iOS and Android

The repository includes a Capacitor shell. Install Node.js and npm dependencies, then run:

1. npm install
2. npm run build
3. npx cap add android
4. npx cap add ios
5. npx cap sync

Use npm run cap:android or npm run cap:ios to sync and open the platform project after the native project has been created. Android builds need Android Studio and its SDK. iOS builds need macOS, Xcode and CocoaPods. Set config.js to the deployed HTTPS AI endpoint before building native apps.

## Before production or store submission

The email code flow is only a mock and must be replaced with real email OTP authentication. Add a per-user database, account deletion, privacy disclosures and store policies. Review the workout plans with a qualified trainer. The SVG movement illustrations are schematic, not a substitute for exercise coaching. Include suitable supervision guidance for young users. The AI request omits the user name and body weight; it sends only an adult or youth/unknown age band, goal, experience, equipment, available days and duration.

## Exercise references

Movement selection and beginner cues were cross-checked against the NASM Exercise Library and NHS strength exercise resources. Youth guidance is informed by ACSM youth resistance-training materials. The app contains original summaries and schematic SVGs; it does not copy third-party illustrations.

## GitHub Pages publishing

A manual GitHub Actions workflow is included at .github/workflows/pages.yml. In repository Settings → Pages, set the build and deployment source to GitHub Actions, then run the workflow from Actions → Publish ByFit to GitHub Pages. GitHub displays the final site URL after a successful deployment. The workflow publishes the static app only; its AI endpoint still needs a separate server deployment and config.js URL.
