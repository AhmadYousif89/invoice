# Invoice App

A responsive invoice management app built for the Frontend Mentor Invoice App challenge.

The project supports core invoice workflows end to end, including create, edit, delete, status updates, filtering, theme switching, and persistent local data.

![Invoice App Preview](./preview.jpg)

## Links

- Solution URL: [Github](https://github.com/AhmadYousif89/invoice)
- Live Site URL: [Invoice App](https://ahmadyousif89.github.io/invoice)

## Features

- Responsive layout for mobile, tablet, and desktop
- Light and dark theme toggle with preference persistence
- Invoice list and detail views
- Status filters for draft, pending, and paid invoices
- Create new invoice
- Edit existing invoice
- Delete invoice with confirmation modal
- Mark pending invoice as paid
- Save invoice as draft
- Form validation for required fields
- Dynamic invoice item rows with live line totals
- Local persistence using browser storage
- Keyboard support and screen-reader friendly interactions

## Accessibility Highlights

- Semantic landmarks and heading structure
- Skip link for keyboard navigation
- Visible focus styles across interactive controls
- Drawer and modal use dialog semantics with focus trapping
- Escape key support for overlays and filter popover
- Live region announcements for important actions

## Built With

- HTML5
- CSS3 (custom properties, grid, flexbox, responsive breakpoints)
- Vanilla JavaScript
- LocalStorage for client-side persistence

## Data and Persistence

- Seed invoice data is loaded from data.json on first run.
- After first load, app data is stored in localStorage and becomes the source of truth.
- Theme preference is also stored in localStorage.

If you want to reset state, clear localStorage for this site and reload.

## Project Structure

- index.html: main app shell and accessible markup
- styles.css: app styling, responsive layout, and theme system
- app.js: state, rendering, interactions, validation, and persistence
- data.json: initial invoice dataset
- assets: icons, logo, empty state illustration, and avatar

## Known Scope

- This is a front-end implementation with client-side persistence.
- No backend or authentication is included.

## Continued Improvements

- Add dedicated invoice route support for deep linking
- Add automated tests for form validation and status workflows
- Add reduced motion preference handling for transitions
- Add locale and currency configuration options

## AI Collaboration

AI assistance was used during implementation and review.

- Tool: GitHub Copilot
- Modal: GPT-5.3 Codex
- Usage: scaffold refinement, bug fixing, accessibility review, and documentation polish
- Outcome: faster iteration and improved consistency across behavior and UX

## Author

- Ahmad Yousif
- Frontend Mentor: [@AhmadYousif89](https://www.frontendmentor.io/profile/AhmadYousif89)
- GitHub: [@AhmadYousif89](https://github.com/AhmadYousif89)
