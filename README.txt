COZY CORNER – GitHub Pages version

FILES
- index.html : page structure
- style.css  : colors, layout and responsive design
- script.js  : 2D editor, furniture controls, 3D scene and interactions

PUBLISH ON GITHUB
1. Create a new public repository on GitHub.
2. Upload these three files to the repository root (not inside another folder).
3. Open Settings > Pages.
4. Under Build and deployment, choose Deploy from a branch.
5. Select branch main and folder /(root), then Save.
6. Wait for GitHub Pages to publish, then open the URL shown in Settings > Pages.

IMPORTANT
- Keep all three files in the same folder.
- The 3D view loads Three.js from jsDelivr, so the viewer needs internet access.
- This version is designed for GitHub Pages. Opening index.html directly as a local file may prevent the 3D library from loading.
- Furniture is moved in 2D; the 3D view reflects the layout and supports touch/mouse camera orbit and pinch/wheel zoom.
