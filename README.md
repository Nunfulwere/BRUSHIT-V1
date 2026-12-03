# BRUSHIT-V1 🍯

A shader-node graph playground for making awesome, beautiful shaders. Make something nice and enjoy your creativity. 🎨

> **Current status:** Milestone 1 starter — interactive graph editor and live 3D preview.

## Run it

The app uses browser ES modules and imports Three.js from jsDelivr. Because browsers restrict ES modules on `file://`, serve this folder with any static web server, or enable GitHub Pages.

For local development, use a simple static server such as VS Code Live Server. No application backend is required.

## What's here

- Touch-friendly node cards with draggable headers.
- Base Color and Material Output nodes.
- Click an output socket, then an input socket to connect them.
- Live Three.js preview sphere with orbit and zoom.
- Save and load graphs as JSON.
- Modular preview renderer, separate from the graph UI.

## Project principles

- The graph data model belongs to BRUSHIT, not to a particular 3D renderer.
- Rendering is an adapter; the editor should be embeddable in other applications.
- Keep the app static-first and friendly to Android hardware.
- Build our own implementation. Existing graph editors and rendering research are references, not code to copy.

## Roadmap

1. Graph foundation and preview (in progress).
2. Typed sockets, robust connection validation, pan/zoom and history.
3. Reusable graph API and renderer adapter.
4. Painterly shader: face-based block shading, light-color blending, translucent painted highlights and subtle deterministic polygon color variation.

## License

MIT. See [LICENSE](./LICENSE).
