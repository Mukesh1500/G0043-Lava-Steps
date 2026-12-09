# Lava Steps

A single-screen 2D platformer built with vanilla HTML, CSS, JavaScript, and the HTML Canvas API. Cross crumbling platforms, avoid hazards, and escape the rising lava across a 10-stage campaign.

## Run locally

No build step or external dependencies are required.

1. Download or clone this repository.
2. Open `index.html` in a modern browser.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `A` / `D` or `←` / `→` | On-screen left/right buttons |
| Jump | `W`, `↑`, or `Space` | On-screen Jump button |
| Restart stage | `R` | Restart button |
| Return to menu | `Esc` | Main Menu button |

## Campaign

1. **First Steps** — Learn jumping and disappearing platforms.
2. **Magma Shaft** — Choose a route and time a swinging hazard.
3. **Twin Sparks** — Activate two targets while avoiding the pendulum.
4. **Caldera Exit** — Climb past timed lava vents.
5. **Shifting Ground** — Ride moving platforms and choose between routes.
6. **The Narrow Crossing** — Use a checkpoint to practice precise transfers.
7. **Split Path** — Activate targets along two checkpointed branches.
8. **Rising Inferno** — Escape faster-rising lava after activating a target.
9. **Ember Gauntlet** — Combine checkpoints, targets, moving platforms, and vents.
10. **The Final Ascent** — Complete the campaign by activating both targets and reaching the exit.

## Features

- Ten playable stages with an increasing difficulty curve
- Crumbling and disappearing platforms
- Rising lava, moving platforms, pendulum hazards, and timed lava vents
- Targets, checkpoints, locked exits, and campaign completion
- Responsive menu and touch controls
- Sound and motion settings saved in browser local storage
- No libraries, packages, or build tools

## Project files

- `index.html` — Menu, game interface, dialogs, and decorative background
- `styles.css` — Responsive layout and visual styling
- `main.js` — Canvas rendering, input, physics, stage layouts, and game state

## Browser storage

Options such as sound volume, music volume, and reduced motion are saved in the browser's local storage on the device. Clearing browser site data resets those preferences.


## Stage and feature notes

- **Stage 1 tutorial:** The first jumps teach movement and crumbling platforms before the final step introduces a visible, learnable drop trap.
- **Rising lava:** Lava begins below the route and steadily limits how long players can wait between jumps.
- **Stage 2 routes:** A wider upper path offers more room, while the shorter lower route asks for tighter jumps.
- **Pendulum hazard:** The swinging rock follows a predictable arc so players can watch and time a crossing.
- **Target gates:** Stages with targets keep the exit locked until the required glowing targets are activated.
- **Target feedback:** The HUD tracks objective progress, and activated targets change appearance to confirm success.
- **Lava vents:** Vents cycle through a warning, burst, and cooldown, giving players a readable timing window.
- **Vent warnings:** A marked vertical danger zone shows where a burst can hit before the vent fires.
- **Moving stones:** Platforms travel along fixed paths and carry the player while they stand on them.
- **Platform path cues:** Track lines, endpoint markers, and direction arrows help players plan transfers.
- **Route choices:** Some stages offer a safer longer route alongside a faster, narrower route.
- **Checkpoints:** Later stages activate safe ledges that become respawn points after a fall.
- **Checkpoint progress:** Target progress is preserved when a checkpoint respawn is used in stages that support it.
- **Branching stages:** Split routes let players decide which target branch to tackle first.
- **Platform recovery:** Temporary platforms return after a delay in branch layouts, preventing dead ends.
- **Fast-lava stage:** Stage 8 increases time pressure while keeping the familiar hazard signals.
- **Locked exits:** Attempting to leave before meeting objectives explains what the player still needs to do.
- **Gauntlet stage:** Stage 9 combines a checkpoint, target detour, moving platform, disappearing steps, and a vent.
- **Final ascent:** Stage 10 combines two targets, checkpoint recovery, a moving platform, disappearing steps, and a final vent crossing.
- **Quick retry:** Press `R` during play to restart the current stage.
- **Failure recovery:** Lava and hazard collisions trigger a short restart sequence instead of a long game-over flow.
- **Canvas gameplay:** Stage layouts, hazards, characters, and lava are drawn in the browser with the Canvas API.
- **Touch play:** On-screen movement and jump controls support touch devices.
- **Keyboard access:** Menu controls support keyboard navigation, and focus styles make the selected control visible.
- **Sound settings:** Sound effects and music levels can be adjusted from the Options panel.
- **Reduced motion:** The Options panel can reduce decorative background movement.
- **Saved preferences:** Audio and motion settings persist in local browser storage.
- **Simple setup:** The project uses plain HTML, CSS, and JavaScript; there is no package installation or build command.