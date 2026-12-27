# Frontend Development Plan

This is a forward-looking planning document, not a feature-status source of truth. Implemented behavior is summarized in the repository [README](../../README.md) and [project overview](project-overview.md); verified backend source details are in the [API contract](api-contract.md).

## Phase 1: Foundation

- React and TypeScript application scaffolded with Vite; Tailwind CSS 4 is integrated through the Vite plugin.
- Material UI, React Router, Axios, and Recharts are installed; strict TypeScript settings and npm development/build/preview/lint scripts are configured.
- `.env.example` documents the public local backend base URL. Production deployment and environment-specific backend connectivity remain **TODO**.

## Phase 2: Contract and Product Definition

- Backend controllers, DTOs, security configuration, and error handling are documented in `api-contract.md`.
- Product acceptance and release questions remain in `requirements.md`; source review does not replace runtime verification.

## Phase 3: UX and Architecture

- The current navigation, page flows, visual foundation, and API boundary are implemented and summarized in `architecture.md`.
- Accessibility conformance target, supported viewport/browser matrix, and production UX policy remain open.

## Phase 4: Feature Implementation

- Authentication, dashboard, Playground, usage, and budget screens are implemented and integrated with the backend endpoints listed in the API contract.
- Frontend automated tests are not currently configured; runtime end-to-end verification remains open.
- Continue refining features against the reviewed contract, including loading, empty, success, and failure states.
- Backend and frontend source are both in this repository.

## Phase 5: Verification and Release

- Run relevant checks for each change and record results.
- **TODO:** Define release checklist, hosting, and production configuration.

## Planning Notes

- Sequence and owners: **TODO — define**.
- Milestones and dates: **TODO — define**.
- Dependencies and risks: **TODO — assess after scope and stack decisions**.
