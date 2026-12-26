# Magic and War
Menu and online lobby. Start: `node server.js` (no packages needed), then open http://localhost:3000
- public/core.js: lobby rules (rooms, groups, invites, chat, ready, countdown)
- public/battle.js: battle rules, all card values (CARDS), walls (WALLS), maps (MAPS), computer player
- public/war.js: battlefield screen and animations
- public/units.js: drawings of all troops, buildings and spells
- public/walls.js: connected walls
- public/fx.js: attack, hit and spell animations (ATK: one line per figure)
- public/art.js: painted scene, towers, crests, bell sound
- public/app.js + index.html: screens
- public/preview.js: example players for the preview only, never served online
On Render: Web Service, start command `node server.js`.
