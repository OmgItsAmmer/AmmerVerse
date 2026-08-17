# Crazy Particle Portfolio — One-Shot Reconstruction Specification

> **Purpose:** This document is an implementation-grade prompt/specification for an AI coding agent.  
> The goal is to rebuild the particle-driven portfolio website shown in the supplied reference video with extremely high visual and interaction fidelity, including particle behavior, morphs, scroll choreography, timing, hover states, custom cursor behavior, section transitions, glow, depth, constellations, contact-particle tunnel, and responsive behavior.
>
> **Important:** Do not treat this as a loose design inspiration. Recreate the experience as closely as technically practical.

---

## 0. AGENT EXECUTION INSTRUCTIONS

Build the complete experience in one pass.

1. **First inspect the existing repository** and understand its framework, routing, styling approach, component conventions, and dependencies.
2. **Do not unnecessarily rewrite or break working code.**
3. If this is an existing React/Next.js project, integrate into it cleanly.
4. If the project is effectively greenfield, use:
   - React / Next.js
   - TypeScript
   - Three.js or `@react-three/fiber` for the particle/WebGL layer
   - GSAP + ScrollTrigger for master scroll choreography
   - Lenis or an equivalent smooth-scroll controller
   - CSS Modules, Tailwind, or the repository's existing styling system
5. Prefer a **single reusable GPU particle system** that morphs between targets rather than creating a different expensive canvas for every heading.
6. The implementation must work when scrolling **forward and backward**. Do not make the main experience a one-way autoplay.
7. Do not stop at scaffolding. Finish the UI, animations, interactions, responsive behavior, and runtime cleanup.
8. Run the project's relevant build/lint/typecheck after implementation and fix errors.
9. Do not ask the user to manually wire obvious pieces that the agent can implement.
10. When an exact asset from the source recording is unavailable, recreate a visually equivalent asset locally rather than leaving a blank placeholder.

---

# 1. CRITICAL SOURCE-VIDEO INTERPRETATION

The supplied video is a vertical social-media composition containing a landscape website recording in its center.

## DO NOT IMPLEMENT THESE REEL OVERLAYS

The following are editing overlays from the social-media video and are **not part of the website**:

- Large white text near the top:
  - `Crazy Particle Portfolio`
- Large techno-style text below the landscape website:
  - `Comment "CRAZY" for code`

Do **not** put either of those elements into the web page.

The website itself is the dark landscape viewport between those overlays.

The actual portfolio contains:

- fixed top navigation:
  - `INTRO`
  - `EXPERIENCE`
  - `PROJECTS`
  - `CONTACT`
- WebGL particle/star environment
- custom cursor
- tiny right-side scroll-progress indicator
- small circular sound/ambient-control button in the lower-right
- particle text morphs
- an intro/profile scene
- experience section
- education section
- projects title transition
- constellation-based interactive project browser
- contact form surrounded by rushing blue-white particles

---

# 2. OVERALL EXPERIENCE / ART DIRECTION

The site should feel like a combination of:

- deep space
- dust/ice particles
- scientific visualization
- futuristic portfolio
- cinematic WebGL sequence
- restrained premium typography
- extremely dark interface with icy-blue light

The page must **not** feel like a normal SaaS landing page.

Avoid:

- bright cards everywhere
- generic gradients
- glassmorphism panels
- giant colored buttons
- decorative blobs
- excessive rounded rectangles
- standard scroll-reveal templates
- random Framer Motion animations that are disconnected from scroll
- large visible browser scrollbars
- cartoonish particle effects

The experience should feel continuous, quiet, dark, precise, and atmospheric.

---

# 3. COLOR / LIGHTING SYSTEM

Use a near-black base.

Suggested tokens:

```css
--bg: #020205;
--bg-deep: #000003;
--text: #f3f5f7;
--text-muted: #9ca2ad;
--text-dim: #606672;
--ice: #dcecff;
--ice-blue: #aac8ff;
--blue: #7199e7;
--violet: #8d7bdc;
--line: #7182b5;
--line-soft: rgba(155, 176, 225, 0.32);
--hairline: rgba(255,255,255,0.14);
--glow-blue: rgba(104, 150, 236, 0.50);
```

## Background

Base:

```css
background:
  radial-gradient(circle at 50% 105%, rgba(105,145,220,.28), transparent 38%),
  #020205;
```

However, the dominant background should still visually read as **black**.

The lower atmospheric glow is visible mainly in:

- intro/profile
- experience
- education
- projects-title transition

It should be subtle and strongest near the bottom center.

## Project section

Shift slightly toward:

- black/navy
- violet-black
- desaturated blue

Do not make it obviously purple.

---

# 4. TYPOGRAPHY

The regular UI typography is geometric, clean, light, and modern.

Recommended:

- Body/UI: `Poppins`, `Inter`, or equivalent geometric sans-serif.
- Section target typography: `Montserrat`, `Inter`, or similar uppercase geometric sans.
- The large section headings are primarily perceived as **particle structures**, not normal HTML text.

General hierarchy:

### Navigation
- uppercase
- ~11–13px desktop
- weight 400–500
- letter spacing 0.02em–0.05em
- inactive opacity ~0.45–0.60
- active opacity 1

### Large particle headings
Examples:
- `KAMIL NOWAK`
- `EXPERIENCE`
- `EDUCATION`
- `PROJECTS`

They should appear around 54–80px depending on viewport size, but rendered as a particle mask.

### Role/title text
- 20–24px at a full desktop viewport
- medium weight
- white

### Body
- 13–16px
- line-height ~1.55
- text color around 75–88% white

### Meta labels
Dates, company names, technology labels:
- 10–12px
- muted gray

---

# 5. GLOBAL PAGE ARCHITECTURE

Use a long scroll journey with a **sticky 100vh visual stage**.

Recommended structure:

```text
<App>
  <GlobalParticleCanvas fixed />
  <FixedNavigation />
  <ScrollProgress />
  <CustomCursor />
  <SoundControl />

  <ScrollJourney>
    HeroScrollCue
    IntroMorph
    IntroProfile
    Experience
    Education
    ProjectsTitle
    ProjectsConstellation
    Contact
  </ScrollJourney>
</App>
```

The particle canvas remains fixed behind/around HTML content.

DOM text/content layers fade and move over the WebGL stage.

A master ScrollTrigger/scroll timeline should map the complete page progress into scene progress.

Do not build every transition as an isolated one-off page animation. They must feel like parts of one continuous state machine.

---

# 6. RECOMMENDED SCROLL LENGTH / MASTER TIMELINE

Use approximately **900–1050vh** total scroll length on desktop.

A practical layout:

| Scroll range | Scene |
|---|---|
| 0–90vh | initial starfield + scroll prompt |
| 90–180vh | starfield → sphere → horizontal particle beam |
| 180–270vh | beam → `KAMIL NOWAK` + profile copy |
| 270–440vh | `EXPERIENCE` + scrolling experience entries |
| 440–550vh | `EDUCATION` + education/certification entries |
| 550–670vh | `PROJECTS` particle title |
| 670–860vh | constellation project browser |
| 860–930vh | constellations fade / contact transition |
| 930–1030vh | contact form + edge particle tunnel |

These ranges can be tuned for visual fidelity.

The recording timestamps below are **reference observations**, not fixed autoplay times.

---

# 7. REFERENCE VIDEO EVENT TIMELINE

Approximate observed visual states:

| Video time | Visible state |
|---:|---|
| 0.0s | black space + sparse drifting particles |
| 0.5s | particle density increases |
| 0.8–1.0s | fixed nav becomes visible |
| 1.2s | particle `scroll / TO DIVE IN` prompt forms |
| 1.2–4.1s | prompt holds while star field subtly moves |
| 4.2s | scroll prompt starts dissolving |
| 4.5–5.5s | particles contract into a dense 3D sphere |
| 5.7–6.2s | sphere compresses into a horizontal luminous particle cloud |
| 6.3–6.8s | cloud retargets into `KAMIL NOWAK` |
| 7.0–8.3s | name is sharp; profile copy fades in |
| 8.4–9.2s | name/profile smear and dissolve horizontally |
| 9.3–10.2s | `EXPERIENCE` forms; job entries appear |
| 10.2–11.0s | experience content scrolls while heading disperses |
| 11.1–11.7s | `EDUCATION` forms |
| 11.7–12.4s | education content scrolls |
| 12.5–13.2s | education heading smears; `PROJECTS` forms |
| 13.2–14.0s | `PROJECTS` holds |
| 14.0–15.2s | title dissolves into particle mass/starfield |
| 15.5–16.5s | constellation lines/nodes draw in |
| 16.5–21.2s | project stars are selected; project card changes |
| 21.2–22.4s | constellation scene dims/fades |
| 22.5–23.2s | contact form materializes |
| 23.3–24.2s | dense blue-white particles rush in around the outer edges |

Again: convert this into reversible scroll-linked progress.

---

# 8. TIME-BASED EVENTS VS SCROLL-BASED EVENTS

This distinction is important.

## Time-based / idle animation

These can run independent of scroll:

- particle twinkle
- subtle particle Brownian motion/noise
- star brightness pulsing
- tiny background parallax
- selected constellation node pulse
- contact tunnel particle travel
- audio-icon micro animation
- cursor easing
- initial load fade
- delayed initial appearance of nav
- delayed initial formation of the scroll prompt

Suggested initial load:

```text
0ms      page black
150ms    begin starfield fade
450ms    stars noticeably visible
700ms    nav starts fading in
1000ms   nav fully visible
1050ms   scroll prompt starts materializing
1450ms   scroll prompt complete
```

After the prompt has formed, hold it until the user scrolls.

## Scroll-based

Do NOT autoplay these after a timer:

- scroll cue → sphere
- sphere → beam
- beam → KAMIL NOWAK
- intro → experience
- experience → education
- education → projects
- projects title → constellation scene
- constellation scene → contact
- contact edge-particle reveal amount

Every major transition must be scrubbed by scroll and reversible.

---

# 9. SMOOTH SCROLL

Use smooth scrolling.

Desired behavior:

- wheel input feels weighted
- no abrupt section snapping
- scroll-linked animations lag the raw wheel very slightly
- visual timeline should feel fluid rather than mechanically attached to every mouse-wheel notch

Recommended:

```text
Lenis lerp: ~0.08–0.12
or equivalent damping
ScrollTrigger scrub: ~0.7–1.2
```

Do not make scrolling sluggish.

Navigation clicks should smoothly animate to their corresponding scene positions.

---

# 10. GLOBAL WEBGL PARTICLE SYSTEM

Use a full-screen fixed WebGL canvas.

## Renderer

- transparent or black WebGL canvas
- `antialias: true`
- alpha enabled if useful
- cap device pixel ratio:
  - desktop <= 1.5 or 1.75
  - mobile <= 1.25–1.5
- additive blending for luminous points
- disable depth write for particle sprites
- use GPU-friendly point rendering
- avoid thousands of DOM nodes

## Particle count

Target desktop:
- ~8,000–18,000 total active points depending on GPU cost

Tablet:
- 6,000–10,000

Mobile:
- 3,500–7,000

Use adaptive quality if needed.

## Particle appearance

Most particles:
- 0.6–1.5px apparent diameter
- low-medium alpha

A small percentage:
- 2–4px
- brighter
- bloom/soft halo

Color distribution:
- ~65% near white
- ~20% pale icy blue
- ~10% desaturated violet/blue
- ~5% brighter highlight particles

Avoid rainbow colors.

## Sprite shape

Use a soft radial circle:

```text
white core
soft outer alpha falloff
no hard square point sprites
```

## Motion

Particles should never be perfectly static.

Add:

- very slow 3D drift
- low-amplitude simplex/perlin noise
- mild sinusoidal brightness modulation
- slight camera/mouse parallax

Typical idle motion:
- 0.3–1.5px apparent movement per second for far particles
- slightly larger drift for close particles

The scene must feel alive without looking like snow.

---

# 11. SHARED PARTICLE MORPH ENGINE

The large visual transitions are the signature of the site.

Implement a target-driven particle morph engine.

Create target position buffers for:

1. diffuse star field
2. `scroll`
3. `TO DIVE IN`
4. sphere
5. horizontal beam/cloud
6. `KAMIL NOWAK`
7. `EXPERIENCE`
8. `EDUCATION`
9. `PROJECTS`
10. diffuse project starfield
11. contact edge/tunnel distribution

A single shared pool should interpolate between target buffers.

## Text target generation

Generate target points from text using an offscreen canvas:

1. render word to high-resolution canvas
2. sample opaque pixels every ~2–4px
3. normalize point positions
4. center geometry
5. add small z depth variation
6. randomize assignment to particles once, then keep stable mappings

Use sufficient density so the letters read clearly as particles.

Do not render the particle headings as normal DOM text with a grain filter. They must actually read as individual particles.

## Morph equation

Conceptually:

```text
position =
  mix(sourceTarget, destinationTarget, easedProgress)
  + transitionNoise
  + idleNoise
```

During the middle of a morph, temporarily increase turbulence:

```text
transitionNoiseAmplitude ∝ sin(progress * PI)
```

This creates a dusty breakup rather than linear point-to-point movement.

Use `smoothstep`, `power2.inOut`, `power3.inOut`, or custom cubic easing.

---

# 12. PARTICLE TEXT CHARACTER

Particle headings must look:

- crisp enough to read
- imperfect
- dusty
- slightly unstable
- icy
- faintly luminous

Inside letters:
- dense particles
- some missing gaps
- some surrounding stray points

Around letter edges:
- 3–8% particles should wander outside the ideal glyph mask

Brightness:
- not uniform
- random shimmer on individual particles

The word should feel formed from particulate matter, not like a rasterized dotted font.

---

# 13. HORIZONTAL SMEAR TRANSITION

This effect occurs repeatedly.

When leaving a text state:

1. letters lose edge definition
2. points stretch primarily along X
3. vertical distribution compresses
4. center becomes slightly brighter
5. word becomes a fuzzy luminous horizontal band
6. band disperses or retargets to next structure

Suggested transformation over progress `p`:

```text
scaleX: 1.0 -> 1.7 -> 2.1
scaleY: 1.0 -> 0.22 -> 0.08
noiseX: 0 -> high
noiseY: medium -> low
opacity: 1 -> .8 -> .2
```

The recording shows this behavior between:

- KAMIL NOWAK → EXPERIENCE
- EXPERIENCE → EDUCATION
- EDUCATION → PROJECTS
- PROJECTS → diffuse field

---

# 14. FIXED NAVIGATION

Position:
- fixed
- centered horizontally
- near top of viewport
- approximately `20–30px` top on desktop

Items:

```text
INTRO
EXPERIENCE
PROJECTS
CONTACT
```

Suggested gap:
- 36–52px

No nav background.
No border.
No pill container.

Inactive:
- white at 42–58% opacity

Active:
- white at 95–100%

Hover:
- opacity rises
- slight text glow
- transition 180–250ms

Active mapping:

- Intro scene + profile = `INTRO`
- Experience + Education = `EXPERIENCE`
- Projects title + constellation browser = `PROJECTS`
- Contact scene = `CONTACT`

The active state should update based on scroll position.

Nav should remain visually stable even while particles move behind it.

---

# 15. RIGHT-SIDE SCROLL PROGRESS INDICATOR

The recording contains a very thin vertical white marker near the right edge.

Implement:

- fixed on right
- approximately 10–16px from edge
- no obvious thick scrollbar
- use a nearly invisible track or no visible track
- a thin 1px bright vertical thumb/marker
- thumb length ~20–28px
- marker moves vertically according to normalized scroll progress

Opacity:
- ~0.5–0.8

Keep it understated.

Do not use the browser's default chunky scrollbar as the primary visual indicator.

---

# 16. CUSTOM CURSOR

On desktop/fine-pointer devices only.

Base cursor:

- hide native cursor over the immersive stage
- outer circular ring:
  - diameter ~16–22px
  - 1px border
  - white at ~40–55% opacity
- tiny inner dot:
  - 2–3px
  - near white

Movement:
- inner dot follows pointer directly or nearly directly
- outer ring eases behind:
  - lerp ~0.15–0.25

On interactive objects:
- ring expands to ~30–42px
- border brightens
- optionally add one subtle pulse
- cursor may display a tiny contextual hint beside it

On project stars:
- outer circle becomes larger and aligns around the star
- selected star also receives its own luminous halo

On touch/mobile:
- disable custom cursor entirely.

---

# 17. LOWER-RIGHT CIRCULAR CONTROL

A small circular fixed control appears near the lower-right of the viewport.

Visual:
- ~24–30px diameter
- very faint border
- dark/transparent interior
- tiny waveform/equalizer-style icon
- fixed around `18–24px` from bottom/right

Hover:
- border becomes more visible
- icon brightens
- slight scale to ~1.05

Purpose:
- treat as ambient sound toggle / sound-state control

Do not autoplay audible audio without user interaction.

If the project does not contain an ambience asset:
- preserve the visual control
- default it to muted
- allow it to toggle an internal state
- do not throw errors

---

# 18. SCENE 1 — INITIAL STAR FIELD

Initial visual:

- almost-black screen
- sparse particles appear first
- additional points fade in
- central area slightly denser than edges
- no large text initially

Over the first ~1 second:
- particle field becomes fully visible
- nav fades in

Particle depth:
- include at least 3 depth bands
- far stars move very little
- close points can drift slightly faster

Mouse:
- slight field parallax:
  - X movement maybe ±8–14px
  - Y movement ±5–10px
- keep subtle

---

# 19. SCENE 2 — `SCROLL TO DIVE IN`

Centered around the middle/lower-middle of the stage.

Particle text:

```text
scroll
TO DIVE IN
```

`scroll`:
- lowercase
- larger
- rough particle lettering

`TO DIVE IN`:
- uppercase
- smaller
- directly below

Below that:
- small mouse/scroll-wheel icon
- thin outline
- faint downward hint

The text should materialize from nearby free particles rather than just fading in.

Entrance:
- opacity 0 → 1
- particles converge over ~350–500ms
- slight vertical jitter
- settle into readable shapes

Idle:
- minor particle breathing/twinkle
- tiny debris around the letters

When the user begins the major scroll:
- text loses shape
- particles pull inward toward center
- background particles also start contributing to the upcoming sphere

---

# 20. SCENE 3 — STAR FIELD → 3D SPHERE

This transition is very important.

As scroll progresses:

1. text cue disintegrates
2. free star points accelerate toward center
3. points form a spherical cloud
4. cloud appears three-dimensional
5. sphere subtly rotates
6. center is slightly darker/denser
7. edges reveal round silhouette via point density

Sphere:
- around 30–38vw wide on desktop
- centered
- made entirely of points
- pale white/blue
- soft and volumetric

Suggested target:
- Fibonacci sphere or randomized spherical coordinates
- z-depth affects point size/alpha
- subtle rotation around Y

Do not render a solid ball.

---

# 21. SCENE 4 — SPHERE → HORIZONTAL PARTICLE BEAM

As scrolling continues:

- sphere compresses vertically
- stretches horizontally
- becomes an elliptical nebula / luminous particle bar
- center becomes brighter for a moment
- outer particles trail slightly

Shape:
- wide, low-height particle cloud
- around 35–50vw wide
- only ~4–10vh tall at its tightest moment

This is a transitional bridge into the name.

---

# 22. SCENE 5 — `KAMIL NOWAK`

The beam reorganizes into:

```text
KAMIL NOWAK
```

Large uppercase particle heading.

Position:
- upper-middle of viewport
- around 24–33% from the top

Visual:
- icy-white particle points
- faint blue tint
- moderate halo
- slight breathing motion

Do not make it razor-sharp static text.

## Profile copy

Below the name, fade in the following visible copy:

```text
Senior Full-stack Developer
Blending art, motion, and engineering
Bringing immersive ideas to life through robust web solutions
```

Layout:
- centered
- each line vertically spaced
- first line slightly stronger
- second line may emphasize:
  - `art`
  - `motion`
  - `engineering`
  with subtle italic styling, matching the recording's feel
- third line slightly smaller / softer

Entrance sequence:
- heading settles first
- copy begins ~150–250ms later
- lines can stagger by ~80ms
- opacity + 6–10px upward translation

Bottom horizon glow should be visible here.

---

# 23. INTRO EXIT

When scrolling out of intro:

- profile copy fades first or together with name
- name begins horizontal particle smear
- particles lose letter identity
- band shifts slightly upward
- experience content starts emerging below

No hard cut.

The nav active state transitions:
- `INTRO` → `EXPERIENCE`

---

# 24. SCENE 6 — EXPERIENCE

Particle heading:

```text
EXPERIENCE
```

Centered near upper quarter.

Heading entrance:
- a horizontal dusty band resolves into the word
- letters sharpen through particle convergence
- hold readable briefly

Below it is a professional timeline/list.

Desktop content width:
- approximately 62–70vw
- centered

Each entry uses a two-column structure:

```text
[DATE / COMPANY]     [ROLE]
                     [DESCRIPTION]
                     Technologies: ...
```

Left meta column:
- 16–20% width
- muted
- small

Right body:
- remainder
- role in white and semi-bold
- description muted white
- technology row very small

Spacing:
- 28–42px between jobs

Visible recording content includes at least:

### Job 1

**Jul 2019 — Sep 2021**  
StoneX Group Inc.

**Software Engineer**

Approximate visible description:

> Developed client-facing web applications and internal APIs supporting client acquisition, onboarding and servicing workflows. Built RESTful services alongside front-end functionality with HTML, CSS and JavaScript. Added automated test coverage and worked with TeamCity continuous integration.

Technology row visually contains items such as:

```text
C#
ASP.NET Core MVC
ASP.NET MVC
JavaScript
T-SQL
ActiveMQ
MSTest
NUnit
FluentAssertions
SpecFlow
TeamCity
```

### Job 2

**Oct 2018 — Jun 2019**  
ABB

**Junior C# .NET Software Developer**

Approximate visible description:

> Developed and maintained an internal group-level web portal within an Agile team. Implemented full-stack functionality and supported internal systems and business-critical applications.

Technology row includes items such as:

```text
C#
ASP.NET Core MVC
Angular
JavaScript
HTML
SCSS
Entity Framework Core
Microsoft SQL Server
```

### Job 3

**Jul 2018 — Sep 2018**  
Motorola Solutions

**C# .NET Software Developer Intern**

Approximate visible description:

> Contributed to the design, implementation, testing and maintenance of a Key Variable Loader application. Developed Android functionality, added automated tests and worked with Jenkins-based continuous integration, cryptography and security-related features.

### Job 4

**Apr 2018 — Jun 2018**  
Cracow University of Technology — IT Students Scientific Association

**Leader of C#/.NET Students Scientific Association**

Approximate visible description:

> Led an on-site student team at the IT Students Scientific Association at Cracow University of Technology in developing a full-stack web application. Coordinated development work, contributed across the stack and supported less-experienced members.

Use the wording above when exact source copy is not available.

## Experience scrolling behavior

The heading initially dominates.

As scroll continues:
- content moves upward through the viewport
- heading gradually smears into a horizontal particle band
- list remains readable
- bottom horizon glow remains fixed
- background stars continue drifting

The content should feel like it passes through a fixed atmospheric scene.

---

# 25. SCENE 7 — EDUCATION

Education lives under the `EXPERIENCE` nav state.

Particle heading:

```text
EDUCATION
```

Entrance:
- previous horizontal band retargets into EDUCATION
- letters become crisp particles

Visible content:

### Education 1

**Feb 2020 — Jul 2021**  
AGH University of Krakow

**Master of Engineering in Computer Science**

```text
Faculty of Electrical Engineering, Automatics, Computer Science and Biomedical Engineering
Thesis: "Real-Time Groupware Synchronization Application"
```

### Education 2

**Oct 2016 — Jan 2020**  
Cracow University of Technology

**Bachelor of Engineering, Computer Science**

```text
Faculty of Electrical and Computer Engineering
Thesis: "A web-based groupware application that provides a knowledge management solution"
Activities: Leader of .NET Students Scientific Association; student group representative
```

### Certification

Label:

```text
CERTIFICATION
```

Date:

```text
Issued Jun 2023
```

Title:

```text
Cambridge English C1 Advanced
```

Subtext:

```text
Cambridge English Scale score: 192
```

## Education exit

Heading smears horizontally.
Education rows fade/move out.
The particle band becomes the seed for the next word.

---

# 26. SCENE 8 — `PROJECTS` TITLE

Large centered particle heading:

```text
PROJECTS
```

This scene briefly clears the body content and gives the title space.

Position:
- roughly center/upper-middle

Appearance:
- large
- icy-white
- highly legible
- dense particle lettering

Hold during a short scroll range.

Then:

1. letters become fuzzy
2. particles move inward
3. word turns into a wide soft cloud
4. cloud expands/disperses
5. the project starfield appears
6. constellation lines begin drawing

The transition must look like the word itself becomes the stars of the project section.

---

# 27. SCENE 9 — PROJECT CONSTELLATION BROWSER

This is the most interactive section.

## Background

- black/navy star field
- faint violet-blue haze
- sparse dust
- subtle vignette
- no bottom bright horizon dominance here

## Layout

Three constellation groups spread horizontally:

```text
LEFT            CENTER             RIGHT
Front-end       Full-Stack         Back-end
```

Approximate horizontal centers:

- left: 20%
- middle: 50%
- right: 76%

Approximate category labels:
- near bottom quarter
- low opacity
- centered below each constellation

## Constellation 1 — Front-end

Rough shape:
- irregular quadrilateral
- one extended lower-left/tail star
- one upper extension

Use ~5–7 meaningful nodes.

## Constellation 2 — Full-Stack

Rough shape:
- irregular square/diamond
- upper-right branch
- 5–7 nodes

## Constellation 3 — Back-end

Rough shape:
- triangle / open triangular shape
- ~3–5 nodes

Do not use perfect symmetrical polygons.

Lines:
- 1px or thinner
- pale blue/lilac
- low-medium alpha
- slight glow

Nodes:
- tiny bright white core
- soft halo
- selected node glows significantly brighter

## Constellation entrance

Animate in stages:

1. project title disappears
2. star field stabilizes
3. faint nodes appear
4. lines draw between nodes
5. labels fade in
6. project helper text appears
7. project preview card becomes available

Line drawing duration:
- ~500–900ms equivalent scroll range

Nodes may brighten in a slight stagger.

---

# 28. PROJECT NODE LABELS

Small labels sit close to stars.

They should be subtle:
- 9–11px
- opacity ~0.35–0.6
- not all equally bright

Examples visible in the recording include labels related to technologies/projects such as:

```text
TIAA
Help Center
Custom Sync
ShareOwner
Onboarding
Authentication
C#
.NET
Full-Stack
```

Exact tiny labels are less important than:
- their restrained appearance
- correct attachment to nodes
- spatial variation
- readable-on-hover behavior

---

# 29. PROJECT SELECTION INTERACTION

A helper near the cursor/center reads approximately:

```text
Select a project star to learn more
```

Interaction:

### Desktop
- hovering a node:
  - cursor ring expands
  - node halo intensifies
  - nearby line gets slightly brighter
- clicking a node:
  - marks it selected
  - project card changes
- optionally preview on hover, commit on click

### Touch
- single tap selects

Selected node:
- 3–5px bright core
- 16–30px glow
- expanding/pulsing ring
- ring opacity decays over ~700ms
- selected state stays visible until another node is selected

Card change:
- image fades/slides ~8px
- body copy crossfades
- duration ~180–300ms
- no dramatic page transition

---

# 30. PROJECT DETAIL CARD

The card is visually light and minimal, not a big opaque panel.

Desktop placement:
- right side of constellation canvas
- around `78–96%` horizontal region depending on card width
- lower-middle

Structure:

```text
[preview image]
SMALL CATEGORY / CONSTELLATION LABEL
Project title
Short 1–2 line description
[tag] [tag] [tag]
```

Preview:
- ~16:9 rectangle
- small
- crisp
- can be a locally recreated UI thumbnail

Text:
- project title white
- category uppercase and tiny
- description muted
- tags as tiny low-contrast pills

Tag pills:
- border `rgba(255,255,255,.12)`
- dark transparent background
- 8–10px text
- 4–8px horizontal padding

A small close/X circle may appear near the card's upper-right.
Implement it subtly.

## Visible project examples

Use these projects so the content resembles the recording:

### IT Services Platform

Category:
```text
FRONT-END CONSTELLATION
```

Description concept:
```text
A responsive custom-built platform for presenting IT services and handling client-facing content.
```

Tags:
```text
Front End
HTML
CSS
```

### Master's Thesis: Real-Time Groupware Synchronization

Category:
```text
FULL-STACK CONSTELLATION
```

Description concept:
```text
A research-driven groupware application exploring real-time synchronization across distributed clients.
```

Tags:
```text
Full Stack
React
.NET
```

### ShareOwner Online

Category:
```text
FULL-STACK CONSTELLATION
```

Description visible in spirit:
```text
A fintech platform for managing shareholder accounts, transactions and dividend reinvestment.
```

Tags:
```text
Full Stack
C#
ASP.NET MVC
```

### Test AI Accelerator (TAIA)

Category:
```text
FRONT-END CONSTELLATION
```

Description:
```text
An AI-assisted platform that accelerates acceptance-test-driven development by turning requirements into executable test flows.
```

Tags:
```text
Front End
TypeScript
AI Integration
```

### FOREX.COM Onboarding Solution

Category:
```text
BACK-END / FULL-STACK CONSTELLATION
```

Description:
```text
A regulated fintech platform supporting client acquisition, onboarding and lifecycle workflows.
```

Tags:
```text
Back End
C#
ASP.NET Core
```

Create enough additional nodes/projects to make all three constellations visually populated.

---

# 31. CONSTELLATION MICRO-ANIMATIONS

Lines should not be perfectly static.

Add extremely subtle:

- luminosity breathing
- occasional travel pulse along a line
- tiny node twinkle
- background drift
- parallax with cursor

Suggested parallax:
- back stars: 2–4px
- constellation group: 4–8px
- selected project card: 1–3px opposite direction or none

Do not make constellations wobble aggressively.

---

# 32. CONSTELLATION EXIT

As user scrolls toward contact:

1. card fades first
2. node labels fade
3. constellation lines dim
4. bright nodes remain for a moment
5. nodes fade to black
6. background stars become sparse
7. center becomes almost completely dark
8. contact form begins appearing

The transition should temporarily create a nearly empty black frame.

This empty breath is important.

---

# 33. SCENE 10 — CONTACT

Navigation active item:
```text
CONTACT
```

The contact form appears centered.

## Form width

Desktop:
- approximately 44–50vw
- max width ~620–700px

## Top tabs

Two small uppercase tabs:

```text
CONTACT
RECOMMENDATIONS
```

`CONTACT` active by default.

Active:
- white
- thin underline

Inactive:
- muted gray

Tabs should be centered above the form.

## Intro copy

Centered:

```text
Have a project, opportunity, or idea in mind? Let's talk.
```

`Let's talk.` can be slightly italic or stronger.

## Inputs

Fields:

```text
NAME
EMAIL
MESSAGE
```

Style:
- no boxed inputs
- transparent background
- small uppercase labels
- long thin bottom borders
- border color around `rgba(255,255,255,.12)`
- focused border brightens to ~0.45 opacity

Message:
- taller textarea
- same minimal underline/bottom boundary concept

Button:
```text
SEND MESSAGE
```

Style:
- centered
- text-only/minimal
- uppercase
- small
- generous hit area even if visual footprint is tiny

Hover:
- brighten
- slight letter spacing increase
- tiny glow

At the very bottom:
- tiny email icon + `EMAIL` label/link can appear.

---

# 34. CONTACT EDGE PARTICLE TUNNEL

This is another signature effect.

Once contact is reached, thousands of larger blue-white points surround the **outer edges** while keeping the central form readable.

Distribution:
- dense left wall
- dense right wall
- some upper-corner particles
- some lower-corner particles
- central ~45–55% width remains relatively empty

Particles should feel closer to the camera than previous star particles.

Visual traits:
- different apparent sizes
- some bokeh-like circles
- white/blue/lilac palette
- depth-based blur/alpha
- radial perspective

Motion:
- particles drift/stream toward camera
- apparent size increases as Z approaches
- recycle behind camera to create endless motion

This should feel like moving through a particle tunnel.

## Contact entrance

Scroll-linked amount:

```text
0.00 -> form faint, edges nearly empty
0.25 -> first blue particles appear at corners
0.50 -> side walls become visible
0.75 -> particle density increases
1.00 -> full edge tunnel, central form still clear
```

Keep the form on top of particles with sufficient contrast.

---

# 35. RECOMMENDATIONS TAB

The recording shows the `RECOMMENDATIONS` tab but does not demonstrate it.

Do not leave it completely broken.

Implement a simple secondary state using the same center panel.

On click:
- underline slides/crossfades to `RECOMMENDATIONS`
- contact form fades out over ~180ms
- recommendation/testimonial content fades in over ~220ms

Keep it minimal so it does not visually deviate from the source.

Example:
- 2–3 short recommendation quotes
- name and role
- no giant cards

Switching back restores form.

---

# 36. CONTENT LAYERING / Z-INDEX

Suggested:

```text
z -10  WebGL background clear
z 0    particle canvas
z 5    atmospheric CSS glow
z 10   section DOM content
z 20   project card
z 40   nav / progress / sound control
z 50   custom cursor
```

Particle canvas should never intercept pointer events except where you intentionally raycast constellation nodes.

Use a transparent interaction layer or raycasting for nodes.

---

# 37. PROJECT RAYCASTING

For project stars, use either:

- Three.js raycasting against invisible larger hit spheres, or
- synchronized DOM hit targets positioned over projected node coordinates

The actual visible star may be only a few pixels, but hit area must be at least:
- 24–36px desktop
- 40–48px touch

Never require pixel-perfect clicking.

---

# 38. ANIMATION EASING

Use restrained cinematic easing.

Recommended:

### UI fades/slides
```text
power2.out
power3.out
cubic-bezier(.22,.61,.36,1)
```

### Particle morphs
```text
power2.inOut
power3.inOut
smoothstep
```

### Cursor
spring-ish / exponential interpolation

Avoid:
- bounce
- elastic
- overshoot-heavy springs
- playful easing

---

# 39. TRANSITION DURATIONS

When a transition is not directly scrubbed, use roughly:

```text
nav fade          250–450ms
body line fade    250–500ms
card switch       180–300ms
tab switch        180–260ms
cursor scale      120–220ms
node pulse        500–800ms
line draw         500–900ms
```

Scroll-controlled particle morphs should be driven by progress rather than literal milliseconds.

---

# 40. SCROLL REVERSIBILITY

This is mandatory.

If the user scrolls upward:

- CONTACT tunnel must recede
- contact form must fade back out
- project constellations must redraw/reappear
- PROJECTS title must reform
- EDUCATION must reform
- EXPERIENCE must reform
- KAMIL NOWAK must reform
- sphere/scroll cue should be recoverable

Do not destroy geometry after the forward transition unless it can be reconstructed deterministically.

---

# 41. NAVIGATION JUMPS

Clicking nav items should seek the master scroll timeline.

Suggested target points:

```text
INTRO       ~ 20–24%
EXPERIENCE  ~ 34–38%
PROJECTS    ~ 58–62%
CONTACT     ~ 92–95%
```

Use the actual final section offsets once built.

Navigation should not reload the page.

---

# 42. RESPONSIVE BEHAVIOR

The reference is a desktop landscape site. Desktop fidelity is the priority.

## Desktop >= 1024px

Use full three-column constellation composition.

Experience/Education:
- two-column meta/content rows

Contact:
- centered 45–50vw form

## Tablet 768–1023px

- slightly reduce particle count
- decrease nav gap
- keep constellation groups visible but scale inward
- project card can overlap right constellation less aggressively
- content width ~82vw

## Mobile < 768px

Preserve the art direction but adapt composition.

Navigation:
- reduce gap significantly
- font ~9–10px
- keep one-line nav if possible
- if width is extremely small, use controlled spacing rather than hamburger unless unavoidable

Particle headings:
- use `clamp()`
- do not clip

Experience/Education:
- stack meta above role/body
- maintain muted hierarchy

Projects:
- keep constellations scaled to fit
- category labels remain
- selected project details may become a bottom sheet/card below the constellation rather than sitting at far right

Contact:
- width ~88–92vw
- edge particles reduced in count
- preserve clear center

Custom cursor:
- disabled on coarse pointers

---

# 43. VIEWPORT RESIZE

On resize:

- recompute text-particle target buffers
- recalculate constellation projected positions
- update camera aspect
- update renderer size
- update ScrollTrigger positions
- do not leak old geometries/materials

Debounce expensive regeneration where useful.

---

# 44. PERFORMANCE REQUIREMENTS

Target:
- smooth 60fps on modern desktop
- acceptable 30–60fps on mid-tier mobile

Do:

- use `BufferGeometry`
- update typed arrays efficiently
- avoid per-frame allocations
- use one shader/material where possible
- cap DPR
- pause RAF when page is hidden
- dispose geometry/material/texture on unmount
- lazy-load project thumbnails
- reduce particle count on weaker/coarse-pointer devices

Do not:

- create 10,000 React components for particles
- animate thousands of CSS divs
- allocate vectors inside every render loop
- run expensive text-mask generation every frame

---

# 45. ACCESSIBILITY

The visual experience is heavily animated, but basic accessibility must remain.

## `prefers-reduced-motion`

If enabled:

- remove large 3D travel
- reduce particle drift
- disable intense tunnel motion
- make section changes simple fades
- keep all content readable
- constellation project selection must still work

## Keyboard

- nav links focusable
- project stars accessible through an alternate keyboard list or hidden semantic buttons
- form fields properly labeled
- tabs use semantic tab behavior if practical
- send button accessible

## Contrast

All important body copy must remain readable against moving particles.

---

# 46. FORM BEHAVIOR

Implement basic validation:

Name:
- optional or required based on project convention

Email:
- validate format

Message:
- required

When submitted:
- if backend/contact endpoint exists, use it
- otherwise keep a clean client-side mock success state instead of a broken request

Success:
- small inline message
- no giant toast

Error:
- understated inline error text

Do not let form submission reload the page.

---

# 47. PARTICLE SHADER DETAILS

For best fidelity, use a custom point shader.

Vertex shader responsibilities:
- position interpolation between morph targets
- idle noise displacement
- mouse parallax offset
- size attenuation by depth
- selected section-specific scale

Fragment shader:
- radial alpha falloff
- soft circular point
- bright center
- optional subtle blue tint
- discard transparent outer region

Pseudo logic:

```glsl
float d = length(gl_PointCoord - vec2(0.5));
float alpha = smoothstep(0.5, 0.0, d);
float core = smoothstep(0.17, 0.0, d);
vec3 color = mix(particleColor, vec3(1.0), core * 0.5);
```

Use additive blending carefully. Too much additive bloom will wash text into solid white.

---

# 48. TEXT-MORPH TARGET DENSITY

Do not assign the exact same number of visible particles to every word.

Suggested:

```text
scroll / TO DIVE IN : 2,500–4,000 target points
KAMIL NOWAK         : 4,000–6,000
EXPERIENCE          : 4,500–7,000
EDUCATION           : 4,000–6,500
PROJECTS            : 3,500–6,000
sphere              : use most/all available active particles
contact tunnel      : use separate/reconfigured pool as needed
```

If using one pool larger than each text target:
- unused particles remain as nearby dust/background stars

This is desirable.

---

# 49. ATMOSPHERIC BOTTOM GLOW

The visible site repeatedly contains a blue-white atmospheric wash at the bottom.

Implement as either:
- CSS radial gradient overlay, or
- large blurred plane/sprite in WebGL

Properties:
- centered horizontally
- brightest exactly at bottom edge
- fades upward over ~22–35vh
- very low saturation
- opacity section-dependent

Approximate:

```css
background:
  radial-gradient(
    ellipse at 50% 110%,
    rgba(138, 174, 245, .50) 0%,
    rgba(83, 109, 169, .22) 24%,
    rgba(4, 6, 12, 0) 64%
  );
```

Use lower opacity than this code if it becomes too obvious.

---

# 50. VIGNETTE

Add a subtle global vignette:

```css
background:
radial-gradient(
  ellipse at center,
  transparent 45%,
  rgba(0,0,0,.28) 76%,
  rgba(0,0,0,.72) 100%
);
```

Keep particles visible near edges.

---

# 51. STAR TWINKLE

Twinkle should be random and slow.

Do not blink every particle simultaneously.

Each particle can use:
- random phase
- random frequency

Example:
```text
brightness = base + 0.15 * sin(time * frequency + phase)
```

Frequency:
- 0.3–1.4Hz depending on point

Only a minority should visibly pulse.

---

# 52. MOUSE PARALLAX

Normalize pointer to `[-1,1]`.

Smooth it.

Apply very small camera/group movement:

```text
targetYaw   = pointerX * 0.006–0.012 rad
targetPitch = pointerY * 0.004–0.008 rad
```

Never make users seasick.

Contact form DOM should stay stable; only particles move.

---

# 53. SECTION HTML ENTRANCE STYLE

HTML body copy should not use generic bouncy animation.

Preferred:
- opacity 0 → 1
- translateY 8–16px → 0
- slight blur 3px → 0 optionally
- 250–450ms
- stagger 50–100ms

Exit:
- opacity 1 → 0
- translateY -6–12px
- slight blur

Particle headings carry the dramatic motion; body content stays elegant.

---

# 54. SECTION SPACING

Maintain large negative space.

Approximate desktop layout:

```text
top nav              4–7vh
particle heading     14–28vh
section body begins  42–52vh
bottom glow          70–100vh
```

Do not pack content densely against the heading.

---

# 55. EXPERIENCE / EDUCATION STICKINESS

The reference feels as if the environment is fixed while the content advances through it.

A good implementation:

- keep particle heading stage sticky/fixed
- animate heading according to section progress
- body rows translate upward inside the master scene
- bottom atmospheric glow stays fixed
- nav stays fixed

Avoid a normal document layout where the heading simply scrolls offscreen immediately.

---

# 56. PROJECT CARD THUMBNAILS

If original images are not available, create local visual replicas.

Use:
- dark IDE screenshot mock
- light dashboard/form mock
- fintech web interface mock
- blue-white enterprise interface mock

Important:
- thumbnails must look like real software screenshots
- avoid Unsplash photos
- avoid gradient placeholders with text
- keep them low-key and small

---

# 57. CONTACT PARTICLE DEPTH MODEL

For tunnel particles:

Store:
```text
x
y
z
speed
size
color
phase
```

Initialize particles outside central safe zone.

Safe central region:
```text
abs(normalizedX) < ~0.30
```

Bias particle density toward:
- x < -0.45
- x > 0.45
- corners

As z approaches camera:
- size increases
- opacity increases slightly then fades out
- x/y project farther from center
- reset to far z

This creates a natural rushing-wall effect.

---

# 58. NOISE / RANDOMNESS MUST BE SEEDED

For stable scroll reversibility, avoid regenerating random particle positions on every scene transition.

Use a seeded PRNG or precomputed arrays.

The same scroll progress should produce nearly the same geometry every time.

Time-based micro-noise can continue, but macro shape should be deterministic.

---

# 59. SOUND CONTROL MICRO-STATE

State:
```text
muted
playing
```

Default:
```text
muted
```

Icon:
- 3 tiny vertical waveform bars
- animate bars only when playing

On click:
- if an audio asset exists, fade volume in/out over ~250ms
- otherwise simply change visual state without error

Do not block the main experience if audio cannot load.

---

# 60. FOCUS / HOVER STATES

Everything interactive must have a subtle but visible state.

Navigation:
- brighter

Project star:
- brighter halo
- cursor expansion

Tabs:
- underline/opacity

Send:
- brighter text

Sound:
- brighter border

Inputs:
- brighter bottom line

Avoid bright blue default browser outlines; replace them only if an equally visible accessible focus ring is supplied.

---

# 61. PROJECT CARD ANIMATION

When switching from one selected node to another:

```text
current thumbnail opacity 1 -> 0
current content translateY 0 -> 5px
new thumbnail/content swap
new content translateY 5px -> 0
opacity 0 -> 1
```

Total:
- 220–300ms

Do not slide the whole card across the screen.

---

# 62. ACTIVE PROJECT STAR

Use two halos:

1. static small bloom
2. transient expanding ring

Example:

```text
core radius:       2–4px
static halo:       10–18px
pulse ring start:  8px
pulse ring end:    30px
pulse duration:    650ms
```

Looping pulse can be very subtle after selection.

---

# 63. LINE DRAW EFFECT

Use line draw progress rather than opacity-only.

Possible implementations:

- shader progress along segment
- `Line2` geometry with reveal
- animate segment endpoint from start node to end node

Stagger each connected edge slightly:
- 40–90ms equivalent

After drawn:
- hold low opacity
- selected-star connected lines brighten by ~15–25%

---

# 64. CONTACT FORM PARTICLE OCCLUSION

The particle tunnel must never obscure input text.

Implement one or more:

- central particle exclusion zone
- depth fade behind form region
- DOM form with dark transparent mask layer behind it
- reduce particle opacity when projected into center

The reference has a noticeably clear central corridor.

---

# 65. LOADING STATE

Avoid flashing uninitialized canvas.

Before WebGL ready:
- full black screen

Once ready:
- fade canvas opacity 0 → 1 over 400–700ms

Do not show a generic spinner unless loading truly takes more than ~1 second.

If needed:
- tiny centered point / minimal loader
- then fade away

---

# 66. ERROR RESILIENCE

If WebGL is unavailable:
- render a CSS starfield/static gradient fallback
- show all content normally
- preserve nav, forms, and projects list

Do not leave a blank page.

---

# 67. SEO / SEMANTICS

Even though headings are visually particles, include semantic hidden/accessible headings in DOM:

```html
<h1 class="sr-only">Kamil Nowak — Senior Full-stack Developer</h1>
<h2 class="sr-only">Experience</h2>
<h2 class="sr-only">Education</h2>
<h2 class="sr-only">Projects</h2>
<h2 class="sr-only">Contact</h2>
```

Do not duplicate visible DOM headings over the particle text unless intentionally faded.

---

# 68. COMPONENT BREAKDOWN

Recommended:

```text
components/
  immersive/
    ParticleCanvas.tsx
    ParticleMorphSystem.ts
    ParticleMaterial.ts
    ParticleTextSampler.ts
    Starfield.ts
    ContactTunnel.ts
    ConstellationScene.tsx
    ProjectNode.ts
  layout/
    Navigation.tsx
    ScrollProgress.tsx
    CustomCursor.tsx
    SoundToggle.tsx
  sections/
    IntroScene.tsx
    ExperienceScene.tsx
    EducationScene.tsx
    ProjectsTitleScene.tsx
    ProjectsScene.tsx
    ContactScene.tsx
  data/
    experience.ts
    education.ts
    projects.ts
```

Adapt names to repository conventions.

---

# 69. ANIMATION STATE MODEL

A clean implementation can expose master normalized progress `p` in `[0,1]`.

Example mapping:

```text
0.000–0.085  starfield / cue
0.085–0.165  cue collapse → sphere
0.165–0.225  sphere → beam
0.225–0.305  beam → KAMIL NOWAK
0.305–0.380  profile copy / intro exit
0.380–0.485  experience
0.485–0.565  education
0.565–0.655  projects title
0.655–0.855  constellation browser
0.855–0.925  constellation fade
0.925–1.000  contact + particle tunnel
```

Tune after implementation.

The important part is **continuous interpolation** between states.

---

# 70. PARTICLE TARGET BLENDING

Use adjacent target blend regions rather than binary switches.

Example:

```text
if p < a:
  target A
elif a <= p <= b:
  mix(A, B, normalize(p,a,b))
else:
  target B
```

Where possible, include transition sub-targets:

```text
TEXT
-> SMEAR
-> SPHERE
-> SMEAR
-> NEXT_TEXT
```

This better matches the recording.

---

# 71. PROJECT SCENE CAMERA

Use a slightly orthographic-looking perspective.

Suggested:
- PerspectiveCamera FOV 40–55
- very little perspective distortion
- constellation groups near same Z
- star background across deeper Z

The user should perceive depth but still read the constellation layout like a 2D information visualization.

---

# 72. PARTICLE BLOOM

Do not globally over-bloom.

If using postprocessing:
- very low bloom strength
- threshold high enough that only bright stars/nodes glow

Alternative:
- bake glow into point sprites

The recording is crisp and dark, not foggy.

---

# 73. FORM TYPOGRAPHY / LINES

Form labels:
- uppercase
- ~9–11px
- light gray

Input text:
- ~14px
- white

Bottom line:
- 1px
- default alpha ~0.12
- focus alpha ~0.45

Spacing:
- 24–34px between Name and Email
- larger area for Message

Send button:
- 36–44px visual top margin
- center aligned

---

# 74. CONTACT TAB UNDERLINE

Active underline:
- thin
- around the width of the active label or 70–100px
- smoothly translate to other tab

No tab container background.

---

# 75. SCROLL PROGRESS / URL HASH

Optional but useful:
- update URL hash on major section changes:
  - `#intro`
  - `#experience`
  - `#projects`
  - `#contact`
- do not trigger page jump while scroll timeline is animating

Not required if repository style discourages it.

---

# 76. INITIAL DEEP LINK

If loading with a section hash:
- initialize scroll to that section after WebGL/layout ready
- avoid playing the entire intro first

---

# 77. VISUAL SAFE AREA

The source composition has generous black margins.

Use:
```text
max content width ~1180–1320px
horizontal padding clamp(24px, 6vw, 96px)
```

Do not let body text stretch full screen.

---

# 78. BODY SCROLLBAR

Prefer:
- hide native scrollbar in WebKit/Firefox if consistent with project
- retain scroll functionality
- use custom progress indicator

If accessibility concerns require keeping the scrollbar:
- style it extremely thin/dark

---

# 79. PROJECT MOBILE BEHAVIOR

On mobile:
- constellations can occupy top ~55vh
- selection card can appear below or as a bottom overlay
- do not require horizontal scrolling
- maintain visible links between nodes
- tap hit areas generous
- reduce tiny labels if cluttered, but keep category labels

---

# 80. REDUCED MOTION VERSION

With reduced motion:

- initial particles fade rather than rush
- headings crossfade rather than morph aggressively
- sphere optional/static
- constellation lines appear quickly
- contact tunnel becomes static edge particles
- smooth-scroll library disabled or reduced
- all content remains in same semantic order

---

# 81. ACCEPTANCE CRITERIA — VISUAL

The build is not complete until all of these are true:

- [ ] Page opens on a near-black particle field.
- [ ] Nav is fixed at top center with four items.
- [ ] Initial scroll prompt is made from particles.
- [ ] Main star field has continuous subtle depth/twinkle.
- [ ] Scroll prompt can collapse into a 3D particle sphere.
- [ ] Sphere compresses into a horizontal particle cloud.
- [ ] Cloud morphs into `KAMIL NOWAK`.
- [ ] Profile text appears underneath with matching restrained styling.
- [ ] Intro morphs continuously into `EXPERIENCE`.
- [ ] Experience heading itself is particulate, not plain text.
- [ ] Experience entries use the correct two-column hierarchy.
- [ ] Experience transitions into `EDUCATION`.
- [ ] Education includes master's, bachelor's, and C1 certification.
- [ ] Education transitions into `PROJECTS`.
- [ ] `PROJECTS` dissolves into a starfield.
- [ ] Three constellation groups draw in.
- [ ] Project nodes are interactive.
- [ ] Selecting a node changes the project card.
- [ ] Selected nodes glow and pulse.
- [ ] Project constellation scene fades nearly to black before contact.
- [ ] Contact form appears centered with CONTACT/RECOMMENDATIONS tabs.
- [ ] Contact form uses line-only inputs.
- [ ] Dense blue-white particles rush along outer edges in contact scene.
- [ ] Central form remains unobscured.
- [ ] Custom cursor exists on desktop.
- [ ] Right-side thin scroll marker moves with progress.
- [ ] Lower-right sound control exists.
- [ ] Bottom atmospheric blue glow appears in appropriate earlier sections.
- [ ] Scrolling backward reverses the scene.
- [ ] There are no abrupt hard cuts between major particle states.
- [ ] Reel overlay texts are NOT included.

---

# 82. ACCEPTANCE CRITERIA — TECHNICAL

- [ ] No runtime console errors.
- [ ] No hydration errors.
- [ ] Build succeeds.
- [ ] TypeScript succeeds if project uses TypeScript.
- [ ] All WebGL resources are cleaned up on unmount.
- [ ] Canvas resizes correctly.
- [ ] Particle count scales for mobile.
- [ ] Custom cursor disabled on touch.
- [ ] `prefers-reduced-motion` supported.
- [ ] Form remains keyboard accessible.
- [ ] Project nodes have accessible equivalents.
- [ ] No thousands of DOM particle elements.
- [ ] No network dependency required merely to show project placeholder thumbnails.
- [ ] Major scroll animations are reversible.
- [ ] Navigation clicks seek to correct timeline regions.

---

# 83. THINGS THAT WILL MAKE THE RESULT FEEL WRONG

Do not:

1. use a plain star-background PNG instead of real moving particles
2. simply fade headings in/out
3. render section headings as static dotted fonts
4. use normal cards for experience/education
5. make constellations bright neon
6. use thick lines
7. use huge UI text
8. make the contact form a glass card
9. place particles directly behind input text with no safe area
10. make every particle same size
11. use a purple gradient background
12. make the scroll timeline snap between sections
13. use a giant native cursor
14. use a standard white browser scrollbar
15. autoplay the entire 24-second sequence without user scroll
16. include `Crazy Particle Portfolio` as the website title
17. include `Comment "CRAZY" for code`
18. add unnecessary hero buttons
19. add a hamburger menu on desktop
20. replace constellations with a grid of project cards

---

# 84. FIDELITY PRIORITY ORDER

If tradeoffs are required, prioritize in this exact order:

1. particle morph quality
2. scroll choreography
3. dark/icy visual atmosphere
4. projects constellation interaction
5. contact tunnel particles
6. fixed nav/cursor/scroll indicator
7. content layout and spacing
8. exact body copy
9. audio functionality

Do not sacrifice the first five to add unrelated features.

---

# 85. IMPLEMENTATION ORDER

Recommended sequence for the coding agent:

### Phase 1
- inspect repo
- create page shell
- fixed canvas
- nav
- scroll controller
- fixed utility UI

### Phase 2
- particle shader
- random starfield
- particle target buffers
- text sampler
- morph engine

### Phase 3
- scroll cue
- sphere
- beam
- KAMIL NOWAK
- intro profile

### Phase 4
- Experience
- Education
- particle heading transitions

### Phase 5
- Projects title
- constellation renderer
- project node interaction
- detail cards

### Phase 6
- Contact form
- tabs
- contact tunnel particles

### Phase 7
- responsive
- reduced motion
- cleanup
- performance pass
- build/typecheck/lint

Do not ship after Phase 2 or 3.

---

# 86. FINAL QUALITY BAR

The final website should make a viewer immediately recognize the same experience from the reference:

- black void
- icy particle dust
- text literally constructed from particles
- fluid transformations instead of scene cuts
- cinematic scroll
- KAMIL NOWAK intro
- experience and education floating in the same atmospheric environment
- PROJECTS dissolving into constellations
- interactive glowing project stars
- minimalist right-side project details
- contact form inside a rushing particle tunnel
- fixed top navigation
- tiny custom controls
- restrained, premium motion

The correct result should feel like **one continuous particle universe whose geometry becomes the website**, not a normal portfolio with particles added as decoration.

---

# 87. FINAL AGENT DIRECTIVE

Implement this now as a complete, production-quality reconstruction.

Do not reduce the brief to a simple dark portfolio.

Do not treat particle effects as decorative background-only effects.

The particles are the primary visual language and must actively become:

- instructions
- sphere
- cloud
- name
- section headings
- stars
- constellations
- contact tunnel

Make all major state changes scroll-linked, smooth, reversible, and visually continuous.

Preserve the existing project architecture where reasonable, but make whatever targeted changes are necessary to achieve this experience properly.

After implementation:

1. run the app/build
2. fix compile/runtime issues
3. verify scroll in both directions
4. verify desktop and mobile
5. verify hover/click project interaction
6. verify contact form usability
7. verify no Reel overlay text has been accidentally included
8. verify the final result is dark, minimal, particle-driven, and cinematic
