# AI Development Instructions

- Before implementing a feature, read the relevant project documentation in `docs/`, especially `project-overview.md`, `requirements.md`, `architecture.md`, and `api-contract.md`.
- Follow the established project architecture, naming, styling, and code conventions. If the repository does not establish a convention, make the smallest consistent change and document a lasting decision where appropriate.
- Do not invent backend endpoints, request payloads, response fields, authentication behavior, or error structures. Verify them against the current backend source or an authoritative API specification; mark unresolved details as TODO.
- Keep changes focused on the LLM Gateway frontend. Do not modify the sibling backend project as part of frontend work.
- Avoid unnecessary dependencies. Prefer existing project capabilities and add a dependency only when it solves a concrete requirement.
- Do not expose secrets, credentials, or private tokens in source, browser bundles, documentation, or logs.
- Include accessible interaction states and handle loading, empty, success, and failure conditions for user-facing flows.
- Test changes using the relevant existing project checks, and report which checks were run and their results. Add or update tests when appropriate for the change.
- Do not create application code or components when the task is documentation-only.
