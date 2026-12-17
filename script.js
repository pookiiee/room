import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';

(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const canvas = $('room2d');
  const ctx = canvas.getContext('2d');
  const host3d = $('room3d');
  const state = {
    mode: '2d', theme: 'pink', floor: '#e9d8cc',
    items: [], selectedId: null, drag: null,
    scene: null, camera: null, renderer: null, controls: null, furnitureGroup: null,
    animationStarted: false
  };

  const themes = {
    pink:   { wall: '#f5e6e5', floor: '#e9d8cc' },
    vanilla:{ wall: '#f4eadc', floor: '#dfcfbd' },
    lilac:  { wall: '#eee8f4', floor: '#d9d2e8' },
    sage:   { wall: '#e9eee5', floor: '#d5dfd1' },
    blue:   { wall: '#e8f0f4', floor: '#cbdce5' }
  };
  const furniture = {
    bed:       { label: 'سرير', emoji: '🛏️', w: 142, h: 94, color: '#e8c5cc' },
    desk:      { label: 'مكتب', emoji: '🪑', w: 104, h: 60, color: '#c6a68f' },
    sofa:      { label: 'كنبة', emoji: '🛋️', w: 126, h: 70, color: '#d8b8c2' },
    wardrobe:  { label: 'خزانة', emoji: '🚪', w: 82, h: 105, color: '#b8957f' },
    plant:     { label: 'نبتة', emoji: '🪴', w: 48, h: 52, color: '#8ea58a' },
    lamp:      { label: 'لمبة', emoji: '💡', w: 42, h: 54, color: '#e8d69b' },
    rug:       { label: 'سجادة', emoji: '🧸', w: 150, h: 100, color: '#cdaeb8' },
    mirror:    { label: 'مرآة', emoji: '🪞', w: 48, h: 76, color: '#b8c8c7' },
    bookshelf: { label: 'مكتبة', emoji: '📚', w: 82, h: 105, color: '#b58d76' },
    beanbag:   { label: 'كرسي مريح', emoji: '🪑', w: 75, h: 70, color: '#c5a9c8' },
    plant2:    { label: 'صبار', emoji: '🌵', w: 46, h: 52, color: '#9aad8d' },
    nightstand:{ label: 'كومدينة', emoji: '🗄️', w: 58, h: 54, color: '#c7a58e' }
  };

  function selectedItem() {
    return state.items.find(item => item.id === state.selectedId) || null;
  }
  function updateStatus() {
    const item = selectedItem();
    $('selectionStatus').textContent = item
      ? `تم تحديد: ${furniture[item.type].label}. اسحبيها لتحريكها أو استخدمي التدوير والحذف.`
      : 'ما في قطعة محددة حالياً.';
  }
  function addFurniture(type) {
    const item = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type, x: 300 + (Math.random() - .5) * 100,
      y: 235 + (Math.random() - .5) * 80, rotation: 0
    };
    state.items.push(item);
    state.selectedId = item.id;
    updateStatus();
    $('emptyHint').classList.add('hidden');
    draw2D();
    rebuild3D();
  }

  document.querySelectorAll('[data-furniture]').forEach(button => {
    button.addEventListener('click', () => addFurniture(button.dataset.furniture));
  });

  $('themeSelect').addEventListener('change', event => {
    state.theme = event.target.value;
    state.floor = themes[state.theme].floor;
    draw2D();
    rebuild3D();
  });

  document.querySelectorAll('.swatch').forEach(button => {
    button.addEventListener('click', () => {
      state.floor = button.dataset.color;
      document.querySelectorAll('.swatch').forEach(s => s.classList.toggle('selected', s === button));
      draw2D();
      rebuild3D();
    });
  });

  $('rotateBtn').addEventListener('click', () => {
    const item = selectedItem();
    if (!item) return;
    item.rotation += Math.PI / 4;
    draw2D(); rebuild3D();
  });
  $('deleteBtn').addEventListener('click', () => {
    if (!selectedItem()) return;
    state.items = state.items.filter(item => item.id !== state.selectedId);
    state.selectedId = null;
    updateStatus(); draw2D(); rebuild3D();
    $('emptyHint').classList.toggle('hidden', state.items.length > 0);
  });
  $('resetBtn').addEventListener('click', () => {
    state.items = []; state.selectedId = null;
    updateStatus(); draw2D(); rebuild3D();
    $('emptyHint').classList.remove('hidden');
  });
  $('saveBtn').addEventListener('click', saveDesign);

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw2D();
  }

  function roundedRect(context, x, y, w, h, radius) {
    context.beginPath();
    context.roundRect(x, y, w, h, radius);
  }

  function draw2D() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const wallHeight = height * .17;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = themes[state.theme].wall;
    ctx.fillRect(0, 0, width, wallHeight);
    ctx.fillStyle = state.floor;
    ctx.fillRect(0, wallHeight, width, height - wallHeight);

    ctx.strokeStyle = '#ffffff70';
    ctx.lineWidth = 1;
    for (let y = wallHeight + 28; y < height; y += 38) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
    // Window on the back wall
    ctx.fillStyle = '#fffaf4';
    ctx.fillRect(width * .37, 14, width * .26, wallHeight - 23);
    ctx.strokeStyle = '#d5b5b2'; ctx.strokeRect(width * .37, 14, width * .26, wallHeight - 23);
    ctx.beginPath(); ctx.moveTo(width * .5, 14); ctx.lineTo(width * .5, wallHeight - 9); ctx.stroke();

    const sx = width / 600, sy = height / 440;
    state.items.forEach(item => {
      const data = furniture[item.type], x = item.x * sx, y = item.y * sy;
      const w = data.w * sx, h = data.h * sy;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(item.rotation);
      ctx.shadowColor = '#76554c35'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
      ctx.fillStyle = data.color;
      ctx.strokeStyle = item.id === state.selectedId ? '#a65f7b' : '#9e8179';
      ctx.lineWidth = item.id === state.selectedId ? 3 : 1.4;
      roundedRect(ctx, -w / 2, -h / 2, w, h, Math.max(7, 10 * Math.min(sx, sy)));
      ctx.fill(); ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `${Math.max(15, 23 * Math.min(sx, sy))}px system-ui`;
      ctx.fillStyle = '#594b4b'; ctx.fillText(data.emoji, 0, 1);
      if (item.id === state.selectedId) {
        ctx.setLineDash([5, 4]); ctx.strokeStyle = '#a65f7b'; ctx.lineWidth = 1.5;
        ctx.strokeRect(-w / 2 - 5, -h / 2 - 5, w + 10, h + 10);
      }
      ctx.restore();
    });
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  function hitTest(point) {
    const sx = canvas.clientWidth / 600, sy = canvas.clientHeight / 440;
    for (let i = state.items.length - 1; i >= 0; i--) {
      const item = state.items[i], data = furniture[item.type];
      const dx = point.x - item.x * sx, dy = point.y - item.y * sy;
      const c = Math.cos(-item.rotation), s = Math.sin(-item.rotation);
      const localX = dx * c - dy * s, localY = dx * s + dy * c;
      if (Math.abs(localX) <= data.w * sx / 2 + 8 && Math.abs(localY) <= data.h * sy / 2 + 8) return item;
    }
    return null;
  }
  canvas.addEventListener('pointerdown', event => {
    if (state.mode !== '2d') return;
    const point = pointerPosition(event), item = hitTest(point);
    state.selectedId = item ? item.id : null;
    if (item) {
      state.drag = { id: item.id, start: point, x: item.x, y: item.y };
      canvas.setPointerCapture(event.pointerId);
    }
    updateStatus(); draw2D();
  });
  canvas.addEventListener('pointermove', event => {
    if (!state.drag) return;
    const point = pointerPosition(event);
    const item = selectedItem();
    if (!item) return;
    item.x = state.drag.x + (point.x - state.drag.start.x) * 600 / canvas.clientWidth;
    item.y = state.drag.y + (point.y - state.drag.start.y) * 440 / canvas.clientHeight;
    item.x = Math.max(35, Math.min(565, item.x));
    item.y = Math.max(65, Math.min(415, item.y));
    draw2D(); rebuild3D();
  });
  canvas.addEventListener('pointerup', () => { state.drag = null; });
  canvas.addEventListener('pointercancel', () => { state.drag = null; });

  function setMode(mode) {
    state.mode = mode;
    const is2d = mode === '2d';
    canvas.style.display = is2d ? 'block' : 'none';
    host3d.style.display = is2d ? 'none' : 'block';
    $('view2d').classList.toggle('active', is2d);
    $('view3d').classList.toggle('active', !is2d);
    $('interactionHint').textContent = is2d
      ? '2D: اسحبي قطع الأثاث بإصبعك أو بالماوس لتحريكها. اختاري القطعة لتحديدها.'
      : '3D: اسحبي بإصبع واحد لتدوير الكاميرا، واستخدمي إصبعين للتقريب والإبعاد.';
    if (!is2d) {
      init3D();
      resize3D();
      rebuild3D();
    }
  }
  $('view2d').addEventListener('click', () => setMode('2d'));
  $('view3d').addEventListener('click', () => setMode('3d'));

  function init3D() {
    if (state.renderer) return;
    state.scene = new THREE.Scene();
    state.scene.background = new THREE.Color(themes[state.theme].wall);
    state.camera = new THREE.PerspectiveCamera(45, 1, .1, 100);
    state.camera.position.set(7, 7, 9);
    state.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    state.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    state.renderer.shadowMap.enabled = true;
    host3d.innerHTML = '';
    host3d.appendChild(state.renderer.domElement);
    state.controls = new OrbitControls(state.camera, state.renderer.domElement);
    state.controls.enableDamping = true;
    state.controls.target.set(0, .5, 0);
    state.controls.minDistance = 5;
    state.controls.maxDistance = 17;
    state.controls.maxPolarAngle = Math.PI * .49;

    state.scene.add(new THREE.HemisphereLight(0xfff4e8, 0x88746d, 2));
    const sun = new THREE.DirectionalLight(0xffe6cf, 2.2);
    sun.position.set(4, 9, 5); sun.castShadow = true; state.scene.add(sun);
    state.furnitureGroup = new THREE.Group();
    state.scene.add(state.furnitureGroup);
    if (!state.animationStarted) {
      state.animationStarted = true;
      animate3D();
    }
  }
  function resize3D() {
    if (!state.renderer || !host3d.clientWidth || !host3d.clientHeight) return;
    state.camera.aspect = host3d.clientWidth / host3d.clientHeight;
    state.camera.updateProjectionMatrix();
    state.renderer.setSize(host3d.clientWidth, host3d.clientHeight, false);
  }
  function makeBox(w, h, d, color, x, y, z) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: .85 })
    );
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }
  function rebuild3D() {
    if (!state.renderer || !state.furnitureGroup) return;
    const group = state.furnitureGroup;
    while (group.children.length) {
      const child = group.children[0];
      group.remove(child);
      child.traverse?.(node => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) {
          if (Array.isArray(node.material)) node.material.forEach(m => m.dispose());
          else node.material.dispose();
        }
      });
    }
    state.scene.background = new THREE.Color(themes[state.theme].wall);
    const floor = makeBox(10, .16, 8, state.floor, 0, -.13, 0);
    group.add(floor);
    const backWall = makeBox(10, 3, .14, themes[state.theme].wall, 0, 1.38, -4);
    const leftWall = makeBox(.14, 3, 8, themes[state.theme].wall, -5, 1.38, 0);
    group.add(backWall, leftWall);

    state.items.forEach(item => {
      const x = (item.x / 600 - .5) * 8.4;
      const z = (item.y / 440 - .5) * 6.4;
      const g = new THREE.Group();
      g.position.set(x, 0, z); g.rotation.y = -item.rotation; group.add(g);
      const color = Number.parseInt(furniture[item.type].color.replace('#', ''), 16);
      if (item.type === 'bed') {
        g.add(makeBox(2, .35, 1.45, color, 0, .22, 0));
        g.add(makeBox(1.9, .18, 1.35, 0xf8e9e7, 0, .47, 0));
        g.add(makeBox(.62, .15, .4, 0xfff8f0, -.48, .62, -.4));
        g.add(makeBox(.62, .15, .4, 0xfff8f0, .48, .62, -.4));
      } else if (item.type === 'desk' || item.type === 'nightstand') {
        const w = item.type === 'desk' ? 1.5 : .85, d = item.type === 'desk' ? .8 : .65;
        g.add(makeBox(w, .15, d, color, 0, .8, 0));
        [-w * .38, w * .38].forEach(xx => [-d * .32, d * .32].forEach(zz => g.add(makeBox(.1, .78, .1, 0x9d806e, xx, .39, zz))));
      } else if (item.type === 'sofa' || item.type === 'beanbag') {
        g.add(makeBox(item.type === 'sofa' ? 1.65 : 1.1, .38, .8, color, 0, .35, 0));
        g.add(makeBox(item.type === 'sofa' ? 1.65 : 1.1, .62, .2, color, 0, .72, -.3));
        if (item.type === 'sofa') {
          g.add(makeBox(.2, .6, .8, color, -.72, .62, 0));
          g.add(makeBox(.2, .6, .8, color, .72, .62, 0));
        }
      } else if (item.type === 'wardrobe' || item.type === 'bookshelf') {
        g.add(makeBox(1.05, 2, .65, color, 0, 1, 0));
        if (item.type === 'bookshelf') {
          for (let y = .45; y < 1.9; y += .45) g.add(makeBox(1.02, .06, .62, 0xe4c9ad, 0, y, .02));
        } else {
          g.add(makeBox(.025, .08, .04, 0xf1dfbd, -.34, 1, -.34));
          g.add(makeBox(.025, .08, .04, 0xf1dfbd, .34, 1, -.34));
        }
      } else if (item.type === 'plant' || item.type === 'plant2') {
        g.add(makeBox(.42, .38, .42, 0xc48e75, 0, .2, 0));
        const leaves = new THREE.Mesh(new THREE.SphereGeometry(.42, 12, 10), new THREE.MeshStandardMaterial({ color: item.type === 'plant2' ? 0x83a77b : 0x789879 }));
        leaves.position.y = .78; g.add(leaves);
      } else if (item.type === 'lamp') {
        g.add(makeBox(.08, 1.15, .08, 0x9d806e, 0, .58, 0));
        const shade = new THREE.Mesh(new THREE.ConeGeometry(.38, .42, 20), new THREE.MeshStandardMaterial({ color }));
        shade.position.y = 1.35; g.add(shade);
      } else if (item.type === 'rug') {
        const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .06, 40), new THREE.MeshStandardMaterial({ color }));
        rug.position.y = .02; g.add(rug);
      } else if (item.type === 'mirror') {
        g.add(makeBox(.13, 1.6, .78, 0xb8c8c7, 0, 1, 0));
        g.add(makeBox(.16, 1.75, .9, 0xb68e83, 0, 1, .035));
      }
    });
    state.renderer.render(state.scene, state.camera);
  }
  function animate3D() {
    requestAnimationFrame(animate3D);
    if (state.controls) state.controls.update();
    if (state.renderer && state.mode === '3d') state.renderer.render(state.scene, state.camera);
  }

  function saveDesign() {
    let sourceCanvas;
    if (state.mode === '2d') {
      sourceCanvas = canvas;
    } else {
      if (!state.renderer) return;
      state.renderer.render(state.scene, state.camera);
      sourceCanvas = state.renderer.domElement;
    }
    try {
      const link = document.createElement('a');
      link.download = 'my-cozy-corner.png';
      link.href = sourceCanvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      alert('ما قدرنا نحفظ الصورة. جرّبي مرة ثانية.');
    }
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    resize3D();
  });

  // Initial render and a starter room to make the page feel alive.
  resizeCanvas();
  addFurniture('bed');
  addFurniture('rug');
  addFurniture('plant');
  state.selectedId = null;
  updateStatus();
  draw2D();
})();
