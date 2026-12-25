# Leg day

Draw anything, and a small AI teaches it to walk. Then race it.

**[Play it here](https://abhinavkohar.github.io/leg-day/)**

![Hand-drawn creatures with googly eyes running under the words Leg day](https://abhinavkohar.github.io/leg-day/share.jpg)

It runs in your browser, on a phone or a computer. There's no sign-up, and nothing you draw leaves your device unless you share the link.

## What you do

1. **Draw.** A dog, a chair, your initials. Googly eyes land on it as you go.
2. **Watch it learn.** Fifteen copies flail, the best six get copied with small changes, and 40 generations go by in about 12 seconds.
3. **Race.** It has ten seconds. The flags along the track belong to a crew of twelve, from Terry the table (3.44 m) to Bob the ball (34.14 m).
4. **Share.** The link holds the creature, so a friend sees it run and can race against it. You can also save a video of the whole story.

Each day of the week has its own track, and each day has something new to draw, the same for everybody:

| Day | Twist |
|---|---|
| Slope Sunday | Downhill all the way |
| Moon Monday | A fifth of the gravity |
| Trampoline Tuesday | The ground throws you back |
| Windy Wednesday | A headwind |
| Thumpy Thursday | Bumps |
| Frozen Friday | Ice |
| Stairs Saturday | All upstairs |

## How it works

**The body.** The game lays your drawing on a grid, fills in the loops and joins loose parts. Each square has a weight on each corner. Its four sides are muscles that can squeeze or stretch by up to 32%, and its diagonals hold the shape. The physics runs 240 times a second.

**The brain.** A neural network with 45 numbers looks at where a muscle sits and answers with how hard and when it squeezes. The whole body shares one rhythm, between 0.7 and 2.4 beats a second. The brain can't see or feel the track, so what it learns is a gait.

**The learning.** This is evolution, with no examples and no teacher. Each generation has 15 children: changed copies and mixes of the six best so far, plus a random newcomer now and then. The grade is the distance after ten seconds, with points off for lying down. Hopeless tries end early, and the changes get smaller when progress stops. The first training is 600 tries, which is about 45 minutes of practice, and "Keep training" adds 600 more tries.

**The link.** It holds the drawing and the 45 numbers, and no score. The physics uses only operations that come out the same on each device, so your friend's phone runs the race again and gets the same distance, down to the last digit. I checked that in the JavaScript engines behind Chrome and Safari and in QuickJS.

## What to expect

- The same drawing gets the same training each time. Move one line and you may get a different gait.
- Round things roll, and rolling is fast. Beating Bob with something that has legs takes work.
- A stick figure won't jog. It has no sense of balance, so it crawls, cartwheels or slides on its face.
- Evolution gets stuck. More training helps some creatures a lot and others not at all.

## Files

- index.html and style.css: the page and its text
- walk.js: the body, the brain, the physics, the learning and the tracks
- doodle.js: tidies a drawing, places the eyes and turns a creature into a link
- crew.js: the twelve rivals, the daily subjects and the names
- stage.js: draws the track and the creatures
- clip.js: films the video
- game.js: drawing, learning, racing and sharing
- test.js: the checks
- LICENSE and CITATION.cff: the terms, and how to cite the game

There is nothing to install or build. Open index.html in a browser. To run the checks, and then to train 30 random scribbles:

    node test.js
    node test.js 30

The game keeps your creatures in your own browser. The page loads one font from jsDelivr.

## Ideas this builds on

- Karl Sims evolved bodies and brains together in [Evolving Virtual Creatures](https://doi.org/10.1145/192161.192167) (1994).
- Nick Cheney and colleagues evolved soft robots made of muscle in [Unshackling Evolution](https://www.uvm.edu/neurobotics/pubs/pdf/2013_CheneyMacCurdyCluneLipson_UnshacklingEvolution_GECCO.pdf) (2013).
- In Keiwan Donyagard's [Evolution](https://keiwan.itch.io/evolution) you build a creature from joints, bones and muscles, and it learns to move.
- The soft bodies use [Position Based Dynamics](https://doi.org/10.1016/j.jvcir.2007.01.005) by Matthias Müller and colleagues (2007).

## Use it

You can teach with this game, copy it or change it, at school or at work, as long as you cite it. If you change it, say so. The terms are in the [CC BY 4.0 license](LICENSE).

To cite it:

> Kohar, A. (2026). *Leg day: draw anything and AI teaches it to walk* [Computer software]. https://abhinavkohar.github.io/leg-day/

For BibTeX, press "Cite this repository" at the top of the GitHub page.

© 2026 Abhinav Kohar. Views here are my own, not my employer's.
