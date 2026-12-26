# Documentation style guide

This guide keeps Musical Match Saga documentation clear for players, contributors, and maintainers.

## Write for players first

- Explain the goal of a level or feature before its controls.
- Use the same names for tiles, instruments, scores, and buttons as the game.
- Keep instructions short enough to follow on a phone.
- Avoid assuming that every player can hear audio cues or see colour differences.

## Structure a feature guide

1. Say what the feature does.
2. Explain how to start it.
3. Describe the controls for keyboard, mouse, and touch where they differ.
4. State how progress, score, or completion is shown.
5. Note accessibility options and known limits.

## Contributor documentation

- Link setup steps to `CONTRIBUTING.md` instead of repeating them.
- Put commands, file names, and package scripts in code formatting.
- State the Node.js version needed for local development and tests.
- Describe how to run Jest tests when a change affects game logic.

## Images and audio

- Give screenshots and game images descriptive alternative text.
- Caption diagrams that explain matching rules or level flow.
- Describe important sound cues in text.
- Check that example images do not show private player data.

## Review checklist

- Check links to `README.md`, `ROADMAP.md`, and `CONTRIBUTORS.md`.
- Confirm that accessibility notes match `accessibility.html`.
- Confirm that privacy notes match `privacy.html`.
- Remove instructions for removed levels, controls, or features.
