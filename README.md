# MD Aquatic International

A responsive underwater-themed company website with a scroll-driven 3D aquarium tour.

## Tour

The camera moves from the complete aquarium into close-ups of its structure, lighting, aquascape, marine life and filtration system. The tour includes an exploded view, opening cabinet doors, component labels and chapter navigation.

## Open the site

Open index.html in a modern browser. All bundled scripts and assets are included. WebGL provides the 3D view, with a static catalogue image fallback if unavailable.

For a local server, run python -m http.server 8000 from this folder and open http://localhost:8000.

## Edit and build

- index.html contains page content.
- styles.css and tour.css contain responsive styles.
- ambient.css places the marine atmosphere at z-index 0.
- source/tour-scene.js contains the aquarium geometry, camera paths and interactions.
- source/ambient.js and source/ambient-models.js contain the drifting jellyfish, fish and bubbles. The background clears around foreground content and the aquarium.
- source/vendor contains Three.js and its license.
- assets/tour.js is the bundled scene. GSAP and ScrollTrigger are included in assets.
- assets/ambient.js is the bundled atmosphere.

After editing the scene, run npm install and npm run build.

The motion control pauses ambient movement. Scrolling and chapter buttons still navigate the tour. Reduced-motion preferences enable a static, button-navigated presentation.

## Enquiries

The catalogue did not provide verified contact details. The form prepares a downloadable text enquiry locally. Connect it to a form service or backend and add verified company contact details before publishing.

Catalogue images are used in the solution and about sections. Replace them with higher-resolution approved photography when available.
