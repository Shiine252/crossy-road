# Pip Hop

An endless cross-the-road arcade game built with plain HTML, CSS and JavaScript. No libraries, no build step.

**Play it live:** https://crossy-road-l03v.netlify.app/

## How to play

Guide Pip, a small square chick, across endless lanes of grass and busy roads. Every time you reach a new furthest row, your score goes up. Your best score is saved in your browser.

| Action | Keyboard | Mobile |
| --- | --- | --- |
| Hop forward | Up arrow or W | Swipe up, tap the screen, or Up button |
| Hop back | Down arrow or S | Swipe down or Down button |
| Hop left | Left arrow or A | Swipe left or Left button |
| Hop right | Right arrow or D | Swipe right or Right button |
| Restart after game over | Enter or Space | Restart button |

You lose if:

- a car or truck hits you, or
- you stay too long and the screen scrolls past you.

Trees block your way, so hop around them.

## Difficulty

The game gets harder as your score grows: vehicles speed up and gaps between them shrink, reaching full difficulty around row 80. Some roads are "rush hour" lanes packed with extra cars and trucks.

## Run it locally

Keep these files in the same folder and open `index.html` in a browser:

- `index.html` for the page structure
- `style.css` for all styling
- `script.js` for all game logic

## Tweaking the game

Open `script.js` and look at the config at the top and the lane functions:

- `HOP_TIME`: how long each hop takes
- `roadLane()`: vehicle speed, gap size and rush-hour chance
- `makeLane()`: the mix of grass and road lanes
- `d` in `makeLane()` (`row / 80`): how quickly difficulty ramps up
