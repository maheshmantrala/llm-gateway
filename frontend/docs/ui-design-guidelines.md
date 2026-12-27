# UI Design Guidelines

## Product Fit

Design for the LLM Gateway's confirmed domain: account access, LLM generation, usage tracking, and budgets. Include only flows confirmed as part of the frontend scope.

## Visual System

- The implemented interface uses a dark canvas/surface palette with indigo and violet accents, DM Sans body text, Manrope display text, rounded cards, and compact spacing. Source tokens are in `src/index.css`.
- Tailwind CSS 4 supplies layout and utility styling; Material UI supplies selected form controls, dialogs, tables, feedback, and icons. Keep token choices consistent across both.
- Use consistent hierarchy and readable layouts for prompts, generated output, and usage information.

## Interaction Patterns

- Communicate submission progress and prevent accidental duplicate actions where needed.
- Preserve user input when a recoverable request fails.
- Present costs and token counts with clear labels; preserve backend meanings and do not imply a currency for usage records that do not return one.
- Budget updates currently use a confirmation dialog before submission. Account-change confirmation patterns remain out of current scope.

## Accessibility and Responsive Design

- Use semantic controls, visible focus states, and labels that work with assistive technology.
- Do not communicate status by color alone.
- The interface includes responsive layouts and reduced-motion handling, but a formal accessibility conformance target and supported browser/breakpoint matrix remain **TODO**.

## Content and Error Messages

- Use concise, actionable language without exposing internal details or secrets.
- Map known API failures to user-facing messages using the source-reviewed contract; verify the mapping against running services before release.
- **TODO — define** terminology and tone.
