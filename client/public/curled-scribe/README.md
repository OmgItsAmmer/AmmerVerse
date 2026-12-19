# Curled Scribe

Stack the SVGs from back to front in this order.

1. `body.svg`
2. `hair-left.svg`
3. `hair-right.svg`
4. `head.svg`
5. `eyes.svg`

Every layer uses the same 400 × 500 canvas. Left and right refer to the viewer. Rotate the head, both antennae and eyes together around `neck`. Within that group, sway each antenna around its own root. For a blink, scale each eye path vertically around its matching point, in left-to-right order. Bounds include the ink and use [x, y, width, height].

| Part | Fill | Shade |
| --- | --- | --- |
| Ink and eyes | #0D0C17 | |
| Mask | #E8DFE6 | #C9C2D3 |
| Antennae and binding | #A8A6C3 | #797A99 |
| Neck and limbs | #B7B2C5 | #89869F |
| Shell | #626982 | #414961 |
| Robe | #323D5A | #202A43 |
| Hem | #DEBFB3 | #B08D8B |
