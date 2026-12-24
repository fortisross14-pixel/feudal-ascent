Game development skills from github.com/gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0),
copied unmodified. See LICENSE and NOTICE.

The five `threejs-*` skills come from github.com/majidmanzarpour/threejs-game-skills
(commit def2d5b, MIT, see LICENSE-threejs-game-skills), copied unmodified. Left out: its model, image
and audio generators, which need paid outside accounts, and the parts for starting a new game.

How they apply to this game: budget per view on a tablet is 150 draw calls and 300k triangles, shadows
included. There is no post-processing on purpose, so read the VFX skill for shape and timing, not for its
bloom, depth or shockwave passes.
