# FARAD Document Intelligence

Build a minimal, professional frontend for FARAD (Fingerprint-based Attribution and Retrieval of AI-generated Documents).

Tech: React, TypeScript, Tailwind CSS.

Design: Clean cybersecurity/research aesthetic. Dark navy background, subtle blue accents, readable typography. Responsive layout.

Core interface:

Header: FARAD logo/name and subtitle: AI Document Attribution & Retrieval.

Navigation: Two tabs:

Document Retrieval

Watermark Verification

Document Retrieval:

Text input for user query.

Search button.

Results area displaying retrieved document text, source/model information, and similarity score.

Loading and empty states.

Watermark Verification:

Text area to paste a document or passage.

Verify button.

Results showing predicted provider, confidence/score, and verification status.

Clear error and loading states.

Implementation constraints:

Build only these two functional workflows.

Use reusable React components.

Keep API calls isolated in a service file.

Use configurable API base URL (VITE_API_BASE_URL).

Use placeholder API endpoints only until the actual backend routes are available.

Do not fabricate results or simulate successful verification.

No authentication, database, payment system, charts, admin panel, or unnecessary features.

Keep the code simple and easy to connect to an existing Python backend.

Deliver a working frontend with clean component structure.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/50993b1c-10f8-46b3-bedd-cc79b773b23d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
