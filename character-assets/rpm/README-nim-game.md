# NIM for Yum Kaax

`nim-canon-v5-game.glb` is a runtime derivative of `nim-base-v5-canon-v5.glb`.
The body was decimated in Blender, preserving its skin weights, 11-bone rig,
separate eyes and animation clips. The game paints role colors on the skinned
surface and attaches headwear and props to the rig in
`yum-kaax-nim-wardrobe.js`.

Rebuild with Blender 4.x using `blender -b -t 2 -P tools/build_nim_game.py`.
Review the resulting mesh and animation in the character studio before release.

The NIM game adapter adds a 4.2 s breathing cycle in `nim-game-motion.js`.
Only the upper body moves. The studio starts at the beginning of the cycle
and restaurant actors have separate phases. Reduced motion at mount keeps
the idle pose still and disables the blink. The apron uses a seated morph
target, with one shared geometry per uniform. To check the back and the
transition, open `nim-studio.html?rol=cook&vista=espalda`, then switch between
idle, walk and sit. Run `node yum-kaax-nim-smoke.mjs` for the rig checks.
