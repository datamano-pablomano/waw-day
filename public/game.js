import * as THREE from './lib/three.module.min.js';
import { World, merge, X0, Z0 } from './world.js';
import { loadPerson, Person, Traffic, Crowd, makeScooter } from './actors.js';
import * as S from './story.js';

const $ = id => document.getElementById(id), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('waw.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('waw.' + k, JSON.stringify(v)); } catch { } } };
let lang = store.get('lang', /^pl/i.test(navigator.language) ? 1 : 0), quality = store.get('q', 1), sens = store.get('sens', 5);
const t = a => a[lang], T = k => S.T[k][lang];

// ---------- renderer, sky, sun ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .8; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .15, 9000), haze = new THREE.Color('#dcc7a6');
scene.fog = new THREE.FogExp2(haze, .00034);
const SUN = new THREE.Vector3(-.70, .55, .50).normalize();
const sky = new THREE.Mesh(new THREE.SphereGeometry(8000, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN }, t: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 sun;uniform float t;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);
    vec3 c=mix(vec3(.80,.64,.45),vec3(.36,.52,.70),smoothstep(0.,.42,y));c=mix(c,vec3(.17,.33,.58),smoothstep(.3,1.,y));
    c+=vec3(1.,.62,.28)*(pow(s,6.)*.28+pow(s,60.)*.5);
    if(v.y>.015){vec2 p=v.xz/(v.y+.12)*1.5+t*.004;float q=fb(p),e=fb(p+sun.xz*.22);float a=smoothstep(.5,.78,q)*smoothstep(.015,.16,v.y);vec3 cl=mix(vec3(.60,.53,.52),vec3(1.12,.98,.82),clamp(.55+(q-e)*2.6,0.,1.));c=mix(c,cl,a*.85);}
    c+=vec3(14.,10.,6.)*smoothstep(.99985,.99995,s);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` }));
scene.add(sky);
const sun = new THREE.DirectionalLight('#ffd9a8', 5.6), hemi = new THREE.HemisphereLight('#b9cde6', '#8b7a62', .22); sun.castShadow = true; scene.add(sun, sun.target, hemi);
Object.assign(sun.shadow.camera, { near: 1, far: 700 }); sun.shadow.bias = -.00006; sun.shadow.normalBias = .035;
const world = new World(), room = new THREE.Group(); scene.add(world.group); room.visible = false; scene.add(room);
let RANGE = 900;
function setQuality() {
  const q = quality; renderer.setPixelRatio(Math.min(devicePixelRatio, [.8, 1.25, 2][q])); RANGE = [420, 900, 1500][q];
  const m = [1024, 2048, 4096][q], r = [55, 85, 110][q]; sun.shadow.mapSize.set(m, m); sun.shadow.map?.dispose(); sun.shadow.map = null; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); sun.shadow.camera.updateProjectionMatrix(); resize();
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);

// ---------- state ----------
const G = { mode: 'load', step: store.get('step', 0), in: false, pos: new THREE.Vector3(), vy: 0, yaw: 2.2, pitch: .12, face: 0, ride: false, v: 0, route: [], time: 0, film: null, talk: null, order: [], lit: false, started: store.get('step', -1) >= 0 };
const place = {}; let me, halina, scooter, traffic, crowd, pin, neonOut, src;
const keys = new Set(), step = () => S.STEPS[G.step];

const canvasTex = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; };
const box = (w, h, d, x, y, z, mat, parent, shadow = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
const std = (color, roughness = .8, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
const neonText = (text, col, size = 150) => canvasTex(1024, 220, (g, w, h) => { g.font = `600 italic ${size}px Barlow, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = col; g.shadowBlur = 34; g.strokeStyle = col; g.lineWidth = 9; g.strokeText(text, w / 2, h / 2); g.shadowBlur = 0; g.strokeStyle = '#fff6ea'; g.lineWidth = 3; g.strokeText(text, w / 2, h / 2); });

// ---------- things placed in the city ----------
function barFront() {
  // the front goes on the house wall that best faces Dobra or Tamka
  const [px, pz] = S.PLACES.bar; let best = null;
  for (const o of world.buildings) {
    if (o.m || o.h < 9 || o.h > 30) continue; const n = o.r.length; if (Math.abs(o.box[0] - px) > 220 || Math.abs(o.box[1] - pz) > 220) continue;
    for (let i = 0; i < n; i += 2) {
      const ax = o.r[i] / 10, az = o.r[i + 1] / 10, bx = o.r[(i + 2) % n] / 10, bz = o.r[(i + 3) % n] / 10, L = Math.hypot(bx - ax, bz - az); if (L < 9.5) continue;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2; let nx = -(bz - az) / L, nz = (bx - ax) / L; if (world.inside(mx + nx * .6, mz + nz * .6)) { nx = -nx; nz = -nz; }
      if ([1, 3, 6, 9].some(d => world.inside(mx + nx * d, mz + nz * d))) continue;
      const r = world.nearRoad(mx + nx * 6, mz + nz * 6, q => /Dobra|Tamka/.test(q.n || '') && q.c <= 7); if (!r || r.d > 14) continue;
      const slope = Math.abs(world.land(ax, az) - world.land(bx, bz)), k = Math.hypot(mx - px, mz - pz) * .1 + r.d + slope * 12; if (!best || k < best.k) best = { k, mx, mz, nx, nz };
    }
  }
  best ??= { mx: px, mz: pz, nx: 0, nz: 1 }; const { mx, mz, nx, nz } = best, y = world.land(mx + nx, mz + nz), g = new THREE.Group(); g.position.set(mx + nx * .12, y - .05, mz + nz * .12); g.rotation.y = Math.atan2(nx, nz); world.group.add(g);
  const cream = std('#e6dcc3'), blue = std('#23558c', .5), glass = std('#1b2526', .08, { metalness: .2 }), dark = std('#2c2a27');
  box(8.6, 4.4, .16, 0, 2.2, 0, cream, g); box(8.6, .75, .3, 0, .37, .05, blue, g); box(3, 2, .1, -2.35, 1.95, .08, glass, g); box(2.3, 2, .1, 2.75, 1.95, .08, glass, g); box(1.15, 2.45, .12, .55, 1.25, .1, blue, g); box(.75, 1.1, .1, .55, 1.65, .13, glass, g); box(.05, .4, .08, .95, 1.15, .2, std('#c9b26a', .3, { metalness: .8 }), g); box(1.6, .16, .7, .55, .06, .4, std('#a9a294'), g);
  for (const x of [-3.9, -.8, 1.55, 3.95]) box(.1, 2.1, .16, x, 1.95, .1, cream, g);
  box(8.4, .8, .22, 0, 3.75, .08, dark, g);
  neonOut = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.42), new THREE.MeshBasicMaterial({ map: neonText('Bar Mleczny', '#ff6a4d'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: '#554' })); neonOut.position.set(0, 3.76, .23); g.add(neonOut);
  const strip = canvasTex(1024, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#e6dcc3'; c.font = '600 58px Barlow, sans-serif'; c.textAlign = 'center'; c.fillText('pierogi   ·   naleśniki   ·   zupy   ·   kompot', w / 2, 82); });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(5.2, .65), new THREE.MeshStandardMaterial({ map: strip, transparent: true })); s.position.set(-1.3, .38, .22); s.scale.setScalar(.8); g.add(s);
  place.bar = new THREE.Vector3(mx + nx * 2, y, mz + nz * 2).addScaledVector(new THREE.Vector3(nz, 0, -nx), .55); place.barYaw = Math.atan2(nx, nz);
}
function openSpot([x, z], clear = 2.4) { // nearest walkable spot with room around it
  for (let r = 0; r < 80; r += 2) for (let a = 0; a < 6.28; a += .5) {
    const n = world.node(x + Math.cos(a) * r, z + Math.sin(a) * r); if (n < 0) continue; const px = world.nx[n], pz = world.nz[n]; let ok = !world.nearRoad(px, pz, o => o.c < 9 || o.c === 20) || world.nearRoad(px, pz, o => o.c < 9 || o.c === 20).d > 6.5;
    for (let b = 0; b < 6.28 && ok; b += .7) for (const d of [clear, clear * 2]) if (world.inside(px + Math.cos(b) * d, pz + Math.sin(b) * d)) ok = false; if (ok) return [px, pz];
  }
  const n = world.node(x, z); return [world.nx[n], world.nz[n]];
}
function stall() {
  const [x, z] = openSpot(S.PLACES.halina, 3), y = world.height(x, z), g = new THREE.Group(); g.position.set(x, y, z); const r = world.nearRoad(x, z, o => o.c < 9); if (r) g.rotation.y = Math.atan2((r.s[0] + r.s[2]) / 2 - x, (r.s[1] + r.s[3]) / 2 - z); world.group.add(g);
  const wood = std('#7a5c3f'), top = [std('#b3322c', .8, { side: 2 }), std('#efe7d6', .8, { side: 2 })]; box(2.6, .08, .9, 0, .82, .9, wood, g); for (const a of [-1.2, 1.2]) for (const b of [.55, 1.25]) box(.07, .82, .07, a, .41, b, wood, g); box(2.6, .06, .5, 0, .35, 1.6, wood, g);
  box(.06, 2.7, .06, 0, 1.35, 0, std('#ddd'), g); for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.1, .7, 2, 1, true, i * Math.PI / 4, Math.PI / 4), top[i % 2]); c.position.y = 2.75; c.castShadow = true; g.add(c); }
  const cols = ['#d8455f', '#f0b429', '#e9e4f2', '#8a4fb0', '#ee7f3b', '#e88bb0'], leafM = std('#4d6b35'), stems = new THREE.ConeGeometry(.15, .34, 7); stems.rotateX(Math.PI); const bloom = new THREE.IcosahedronGeometry(.05, 1);
  for (let i = 0; i < 15; i++) { const low = i >= 9, bx = low ? -1.05 + (i - 9) * .42 : -1.12 + i * .28, by = low ? .38 : .86, bz = low ? 1.62 : .78 + (i % 2) * .26; const pot = new THREE.Mesh(new THREE.CylinderGeometry(.11, .085, .24, 10), std(['#8f9a9e', '#6d7f73', '#a8552f'][i % 3], .5)); pot.position.set(bx, by + .12, bz); const st = new THREE.Mesh(stems, leafM); st.position.set(bx, by + .4, bz); g.add(pot, st); pot.castShadow = st.castShadow = true; const m = new THREE.InstancedMesh(bloom, std(cols[i % 6], .7), 13), M = new THREE.Matrix4(); for (let k = 0; k < 13; k++) { const a = k * 2.4, q = Math.sqrt(k / 13) * .17; m.setMatrixAt(k, M.setPosition(bx + Math.cos(a) * q, by + .6 - q * q * 1.8, bz + Math.sin(a) * q)); } g.add(m); }
  halina = new Person(src.f005); halina.root.position.set(.55, 0, .1); g.add(halina.root); g.updateMatrixWorld(true); place.halina = g.localToWorld(new THREE.Vector3(.2, 0, 2.7)); place.halinaAt = halina.root.getWorldPosition(new THREE.Vector3()); place.solid = [[g.localToWorld(new THREE.Vector3(-.7, 0, 1.1)), .85], [g.localToWorld(new THREE.Vector3(.7, 0, 1.1)), .85]];
}
function buildRoom() {
  const floor = canvasTex(512, 512, (g, w) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#d9cfb8' : '#7d4a3a'; g.fillRect(i * 64, j * 64, 63, 63); } }); floor.wrapS = floor.wrapT = 1000; floor.repeat.set(2.5, 2);
  const tile = canvasTex(512, 512, (g, w) => { g.fillStyle = '#b9c4ba'; g.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = `hsl(150,${12 + (i * j) % 5}%,${83 + (i * 3 + j * 5) % 6}%)`; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); } }); tile.wrapS = tile.wrapT = 1000;
  const fm = new THREE.MeshStandardMaterial({ map: floor, roughness: .45 }), paint = std('#d8c99c', .95), wood = std('#6e4e34', .6), steel = std('#9aa0a0', .3, { metalness: .7 }), stripes = canvasTex(256, 256, (g, w) => { const c = ['#c8451f', '#e07b1a', '#2f6b3c', '#c8451f', '#f0b52c', '#5b2a6e', '#e07b1a', '#1f1a1c']; for (let i = 0; i < 32; i++) { g.fillStyle = c[i % 8]; g.fillRect(i * 8, 0, 8, w); } }), cloth = new THREE.MeshStandardMaterial({ map: stripes, roughness: .85 }), white = std('#eee9dc', .5);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), fm); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; room.add(f); const ce = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), std('#e8e0cb')); ce.rotation.x = Math.PI / 2; ce.position.y = 3.3; room.add(ce);
  for (const [x, z, w, a] of [[0, -4, 10, 0], [0, 4, 10, Math.PI], [-5, 0, 8, Math.PI / 2], [5, 0, 8, -Math.PI / 2]]) { const tt = tile.clone(); tt.repeat.set(w / 1.2, 1.25); const lo = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.5), new THREE.MeshStandardMaterial({ map: tt, roughness: .25 })), hi = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.8), paint); lo.position.set(x, .75, z); hi.position.set(x, 2.4, z); lo.rotation.y = hi.rotation.y = a; room.add(lo, hi); }
  const pane = new THREE.MeshBasicMaterial({ color: '#d9b98a' }); for (const [x, w] of [[-2.6, 2.6], [2.9, 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.6), pane); p.position.set(x, 1.95, 3.97); p.rotation.y = Math.PI; room.add(p); for (const o of [-w / 2, 0, w / 2]) box(.07, 1.7, .07, x + o, 1.95, 3.95, white, room); box(w + .1, .07, .12, x, 1.12, 3.93, white, room); box(w + .1, .07, .07, x, 2.77, 3.95, white, room); }
  box(1.1, 2.3, .08, .4, 1.15, 3.96, std('#23558c', .5), room);
  // counter, stove, fridge
  box(6, 1, .75, -1.2, .5, -2, white, room); box(6.1, .07, .85, -1.2, 1.03, -2, steel, room); for (let i = 0; i < 12; i++) box(.02, .9, .02, -4 + i * .5, .5, -1.61, std('#b8a98a'), room, false); box(1.6, .4, .5, -3, 1.28, -2.05, std('#cfe0de', .05, { transparent: true, opacity: .28 }), room, false);
  box(1.3, .95, .7, -2, .48, -3.6, steel, room); for (const a of [-2.3, -1.7]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.22, .2, .3, 18), std('#4f6f9c', .35)); p.position.set(a, 1.11, -3.6); p.castShadow = true; room.add(p); } const fr = box(.95, 1.9, .75, 0, .95, -3.6, std('#ece8dc', .3), room); box(.04, .5, .05, .36, 1.2, -3.2, steel, room);
  for (let i = 0; i < 5; i++) { box(1.9, .04, .28, -3.9, 1.5 + (i % 2) * .5, -3.83, wood, room); const c = new THREE.Mesh(new THREE.CylinderGeometry(.06, .05, .1, 12), white); c.position.set(-4.6 + i * .33, 1.57, -3.83); room.add(c); }
  const menu = canvasTex(1024, 640, (g, w, h) => { g.fillStyle = '#21332c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a44'; g.lineWidth = 26; g.strokeRect(0, 0, w, h); g.fillStyle = '#efe9d6'; g.textAlign = 'center'; g.font = '600 64px Barlow, sans-serif'; g.fillText('Jadłospis', w / 2, 100); g.font = '500 44px Barlow, sans-serif';[['Pierogi ruskie', '14,50'], ['Naleśniki z serem', '12,00'], ['Zalewajka', '7,50'], ['Kopytka z masłem', '9,80'], ['Kotlet jajeczny', '11,20'], ['Kompot z rabarbaru', '4,00']].forEach(([a, b], i) => { g.textAlign = 'left'; g.fillText(a, 110, 190 + i * 72); g.textAlign = 'right'; g.fillText(b + ' zł', w - 110, 190 + i * 72); }); });
  const mb = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshStandardMaterial({ map: menu, roughness: .9 })); mb.position.set(2.4, 2.25, -3.97); room.add(mb);
  for (const [x, z] of [[-3.2, 1.2], [-.6, 1.8], [2.6, 1.1], [3, -1.4]]) { box(1, .05, 1, x, .76, z, cloth, room); box(.08, .74, .08, x, .38, z, steel, room); box(.5, .04, .5, x, .02, z, steel, room); for (const [a, b] of [[.8, 0], [-.8, 0]]) { box(.38, .05, .38, x + a, .46, z + b, wood, room); for (const [p, q] of [[.15, .15], [-.15, .15], [.15, -.15], [-.15, -.15]]) box(.035, .45, .035, x + a + p, .23, z + b + q, steel, room); } const s = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .13, 10), white); s.position.set(x, .85, z); room.add(s); }
  const paper = box(.24, .01, .32, 1, 1.08, -1.95, std('#fffbe9'), room); paper.rotation.y = .3; place.note = new THREE.Vector3(1, 0, -1.1);
  box(.12, .8, .62, 4.93, 1.6, -1.2, std('#5d6668', .4, { metalness: .5 }), room); box(.03, .62, .46, 4.86, 1.6, -1.2, std('#2b2f30'), room); place.board = new THREE.Vector3(4.1, 0, -1.2);
  const bulbs = []; const lampM = new THREE.MeshStandardMaterial({ color: '#f5ead0', emissive: '#ffcf87', emissiveIntensity: 0 });
  for (const [x, z] of [[-2.6, .8], [1.8, .8], [-1, -2.4]]) { box(.015, .7, .015, x, 2.95, z, steel, room, false); const s = new THREE.Mesh(new THREE.SphereGeometry(.17, 18, 12), lampM); s.position.set(x, 2.5, z); room.add(s); const l = new THREE.PointLight('#ffc987', 0, 12, 1.6); l.position.set(x, 2.3, z); room.add(l); bulbs.push(l); } bulbs[1].castShadow = true;
  const day = new THREE.PointLight('#ffc890', 13, 13, 1.5); day.position.set(-1.4, 2.1, 3.2); const amb = new THREE.AmbientLight('#8d8f96', .75); room.add(day, amb);
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .56), new THREE.MeshBasicMaterial({ map: neonText('Smacznego', '#ff6a4d', 140), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: '#332f2c' })); neon.position.set(-1.6, 2.75, -3.93); room.add(neon);
  room.userData = { power(on) { G.lit = on; bulbs.forEach(l => l.intensity = on ? 11 : 0); lampM.emissiveIntensity = on ? 2 : 0; neon.material.color.set(on ? '#fff' : '#332f2c'); neonOut.material.color.set(on ? '#fff' : '#554'); } };
  place.solidRoom = [[-4.25, -2.45, 1.85, -1.55], [-4.9, -4, .5, -3.2], ...[[-3.2, 1.2], [-.6, 1.8], [2.6, 1.1], [3, -1.4]].map(([x, z]) => [x - .6, z - .55, x + .6, z + .55])];
}

// ---------- interface ----------
const show = (id, on = true) => $(id).classList.toggle('on', on);
function words() { document.documentElement.lang = ['en', 'pl'][lang]; document.querySelectorAll('[data-t]').forEach(e => e.textContent = T(e.dataset.t)); objective(); menu($('menu').dataset.p || 'main'); }
function menu(p) {
  $('menu').dataset.p = p; const inGame = G.mode === 'pause', items = [...(inGame ? [['resume', resume]] : [...(G.started && G.step > 0 ? [['cont', () => begin(true)]] : []), ['story', () => begin(false)]]), ['options', () => menu('options')], ['controls', () => menu('controls')], ['credits', () => menu('credits')], ...(inGame ? [['menu', () => { store.set('step', G.step); location.reload(); }]] : [])];
  const nav = $('nav'); nav.replaceChildren(...items.map(([k, f]) => { const b = document.createElement('button'); b.textContent = T(k); b.className = k === p ? 'sel' : ''; b.onclick = f; return b; }));
  const pane = $('pane'); pane.replaceChildren(); const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x) e.textContent = x; pane.append(e); return e; };
  if (p === 'main') { el('h2', '', T('chapter') + ': ' + T('chapterT')); el('p', '', T('storyD')); if (matchMedia('(pointer:coarse)').matches) el('p', 'warn', T('pc')); return; }
  el('h2', '', T(p));
  if (p === 'options') {
    const row = (k, opts, cur, set) => { const d = el('div', 'row'); const l = document.createElement('span'); l.textContent = T(k); d.append(l); opts.forEach((o, i) => { const b = document.createElement('button'); b.textContent = o; b.className = i === cur ? 'sel' : ''; b.setAttribute('aria-pressed', i === cur); b.onclick = () => { set(i); }; d.append(b); }); };
    row('lang', ['English', 'Polski'], lang, i => { lang = i; store.set('lang', i); words(); }); row('quality', [T('low'), T('mid'), T('high')], quality, i => { quality = i; store.set('q', i); setQuality(); menu('options'); }); row('sens', ['1', '2', '3', '4', '5'], Math.round(sens / 2) - 1 < 0 ? 0 : Math.min(4, Math.round(sens / 2) - 1), i => { sens = (i + 1) * 2; store.set('sens', sens); menu('options'); });
  }
  if (p === 'controls') { const d = el('dl'); d.innerHTML = [['W A S D', 'walk'], ['Shift', 'run'], ['Mouse', 'look'], ['E', 'use'], ['F', 'ride'], ['Space', 'jump'], ['Esc', 'pause']].map(([k, v]) => `<dt><kbd>${k === 'Mouse' && lang ? 'Mysz' : k}</kbd></dt><dd>${T(v)}</dd>`).join(''); }
  if (p === 'credits') { const d = el('dl', 'cr'); d.innerHTML = S.CREDITS.map(([k, v]) => `<dt>${t(k)}</dt><dd>${v}</dd>`).join(''); }
}
function objective() { const s = step(); if (!s) return; $('oT').textContent = t(s.say); $('oM').textContent = s.more ? t(s.more) : ''; }
let hintT; function hint(k, ms = 7000) { $('hint').textContent = T(k); show('hint'); clearTimeout(hintT); hintT = setTimeout(() => show('hint', false), ms); }
function paper(p, then) { G.mode = 'read'; document.exitPointerLock?.(); $('pT').textContent = t(p[0]); $('pB').textContent = t(p[1]); show('paper'); $('pC').onclick = () => { show('paper', false); play(); then(); }; $('pC').focus({ preventScroll: true }); }
function lock() { try { const p = $('view').requestPointerLock(); p?.catch?.(() => { }); } catch { } }
function play() { G.mode = 'play'; lock(); }
function resume() { show('title', false); show('hud'); play(); }
function pause() { if (G.mode !== 'play' && G.mode !== 'talk') return; G.back = G.mode; G.mode = 'pause'; document.exitPointerLock?.(); show('title'); show('hud', false); $('title').classList.add('pause'); menu('main'); $('nav').firstChild.focus(); }
function next() { G.step = Math.min(S.STEPS.length - 1, G.step + 1); store.set('step', G.step); G.route = []; G.routeAt = 0; objective(); $('obj').animate?.([{ transform: 'translateX(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'ease-out' }); }

// ---------- the film at the start ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SHOTS = () => { const s = place.start; return [
  { d: 7.5, a: V(1500, 95, -420), b: V(1130, 80, -160), la: V(-300, 75, 420), lb: V(-450, 85, 500) },
  { d: 7, a: V(-395, 42, 575), b: V(-430, 74, 600), la: V(-617, 85, 643), lb: V(-617, 165, 643) },
  { d: 5.5, a: V(s.x + 30, s.y + 14, s.z + 18), b: V(s.x + 5, s.y + 2.4, s.z + 5), la: V(s.x, s.y + 3, s.z), lb: V(s.x, s.y + 1.5, s.z) }]; };
function begin(cont) {
  if (!cont) { G.step = 0; store.set('step', 0); } show('title', false); $('title').classList.remove('pause'); G.started = true; objective();
  const id = step().id, at = cont && ['note', 'power'].includes(id) ? 'room' : cont && id === 'free' ? place.bar : cont && id === 'bar' ? place.halina : place.start;
  room.userData.power(id === 'free'); if (at === 'room') { enter(); show('hud'); play(); return; }
  leave(at); G.yaw = place.startYaw;
  if (cont) { show('hud'); play(); return; }
  G.film = { t: 0, i: 0, shots: SHOTS() }; G.mode = 'film'; show('hud', false); show('film'); lock();
}
function endFilm() { G.film = null; show('film', false); show('hud'); play(); hint('hWalk'); setTimeout(() => G.mode === 'play' && hint('hRun'), 9000); }
function enter() { G.in = true; G.ride = false; world.group.visible = sky.visible = false; room.visible = true; scene.fog.density = 0; sun.visible = hemi.visible = false; scene.environmentIntensity = .12; scooter.visible = false; G.pos.set(.4, 0, 3); G.yaw = Math.PI; G.face = Math.PI; }
function leave(p) { G.in = false; world.group.visible = sky.visible = true; room.visible = false; scene.fog.density = .00034; sun.visible = hemi.visible = true; scene.environmentIntensity = .2; G.pos.copy(p); G.pos.y = world.height(p.x, p.z); G.vy = 0; parkScooter(); }
function parkScooter() { scooter.visible = true; scooter.position.set(G.pos.x + 1.1, 0, G.pos.z + .6); world.collide(Object.assign(scooter.position, { y: G.pos.y }), .5); scooter.position.y = world.height(scooter.position.x, scooter.position.z); scooter.rotation.set(0, 1, -.1); }

const ACT = {
  letter() { paper(S.LETTER, () => { next(); setTimeout(() => hint('hScoot', 9000), 1500); }); },
  halina() { G.mode = 'talk'; G.talk = { i: -1, t: 0 }; say(); },
  enter() { fade(() => { enter(); next(); }); },
  note() { paper(S.NOTE, () => { if (step().id === 'note') next(); }); },
  board() { G.mode = 'board'; document.exitPointerLock?.(); G.order = []; board(); show('board'); },
};
function say() { const k = G.talk; k.i++; k.t = 0; const l = S.HALINA[k.i]; if (!l) { G.talk = null; show('sub', false); G.mode = 'play'; next(); return; } $('sW').textContent = l[0]; $('sL').textContent = t(l[1]); show('sub'); }
function board(msg) {
  $('bM').textContent = msg || ''; $('sw').replaceChildren(...S.SWITCHES.map((s, i) => { const b = document.createElement('button'); const on = G.order.includes(i); b.className = on ? 'up' : ''; b.setAttribute('aria-pressed', on); b.innerHTML = '<i></i>'; b.append(t(s)); b.onclick = () => { if (on) return; G.order.push(i); if (S.ORDER[G.order.length - 1] !== i) { G.order = []; board(T('tripped')); return; } if (i === 3) room.userData.power(true); board(); if (G.order.length === 4) setTimeout(finish, 900); }; return b; }));
}
function finish() { show('board', false); room.userData.power(true); if (step().id === 'power') next(); show('end'); G.mode = 'end'; $('eB').focus(); }
function fade(f) { G.busy = true; show('black'); setTimeout(() => { f(); setTimeout(() => { show('black', false); G.busy = false; }, 150); }, 380); }

// ---------- input ----------
addEventListener('keydown', e => {
  if (e.repeat && !['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) return; keys.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && G.mode === 'play') e.preventDefault();
  if (G.mode === 'film' && ['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); return endFilm(); }
  if (G.mode === 'talk' && ['KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); return say(); }
  if (G.mode === 'read' && ['KeyE', 'Escape'].includes(e.code)) return $('pC').click();
  if (G.mode === 'board' && e.code === 'Escape') { show('board', false); return play(); }
  if (G.mode === 'pause' && e.code === 'Escape') return resume();
  if (e.code === 'Escape' || e.code === 'KeyP') return pause();
  if (G.mode !== 'play' || G.busy) return;
  if (e.code === 'KeyE' && G.can) ACT[G.can]();
  if (e.code === 'KeyF' && !G.in) { if (G.ride) { G.ride = false; scooter.position.copy(G.pos).add(V(Math.cos(G.face) * .6, 0, -Math.sin(G.face) * .6)); scooter.rotation.set(0, G.face, -.1); } else { G.ride = true; } }
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
let drag = false; $('view').addEventListener('mousedown', () => { drag = true; if (G.mode === 'play' && !document.pointerLockElement) lock(); }); addEventListener('mouseup', () => drag = false);
addEventListener('mousemove', e => { if (G.mode !== 'play' || !(document.pointerLockElement || drag)) return; const k = sens * .00042; G.yaw -= e.movementX * k; G.pitch = Math.max(-.7, Math.min(1.1, G.pitch + e.movementY * k)); G.moved = G.time; });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) G.locked = true; else if (G.locked && G.mode === 'play' && !G.busy) { G.locked = false; pause(); } });
$('eB').onclick = () => { show('end', false); fade(() => { leave(place.bar); G.yaw = place.barYaw; }); play(); };
$('bC').onclick = () => { show('board', false); play(); };

// ---------- every frame ----------
const wish = V(0, 0, 0), eye = V(0, 0, 0), look = V(0, 0, 0), tmp = V(0, 0, 0);
function movePlayer(dt) {
  const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), r = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), go = G.mode === 'play' && (f || r);
  const top = G.ride ? 8.2 : keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.6 : 1.9; G.v += ((go ? top : 0) - G.v) * Math.min(1, dt * (G.ride ? 1.7 : 8));
  if (go) { const a = G.yaw + Math.atan2(-r, f); let d = a - G.face; d = Math.atan2(Math.sin(d), Math.cos(d)); G.face += d * Math.min(1, dt * (G.ride ? 3.2 : 11)); G.turn = d; } else G.turn = 0;
  const n = Math.max(1, Math.ceil(G.v * dt / .25)), ox = G.pos.x, oz = G.pos.z;
  for (let i = 0; i < n; i++) {
    G.pos.x += Math.sin(G.face) * G.v * dt / n; G.pos.z += Math.cos(G.face) * G.v * dt / n;
    if (G.in) { G.pos.x = Math.max(-4.7, Math.min(4.6, G.pos.x)); G.pos.z = Math.max(-3.1, Math.min(3.6, G.pos.z)); for (const [a, b, c, d] of place.solidRoom) if (G.pos.x > a - .28 && G.pos.x < c + .28 && G.pos.z > b - .28 && G.pos.z < d + .28) { const q = [G.pos.x - a + .28, c + .28 - G.pos.x, G.pos.z - b + .28, d + .28 - G.pos.z], m = q.indexOf(Math.min(...q)); if (m === 0) G.pos.x = a - .28; if (m === 1) G.pos.x = c + .28; if (m === 2) G.pos.z = b - .28; if (m === 3) G.pos.z = d + .28; } }
    else { world.collide(G.pos, .38); for (const [c, q] of place.solid) { const dx = G.pos.x - c.x, dz = G.pos.z - c.z, l = Math.hypot(dx, dz); if (l < q && l > 0) { G.pos.x = c.x + dx / l * q; G.pos.z = c.z + dz / l * q; } } if (world.land(G.pos.x, G.pos.z) < -.6 && world.height(G.pos.x, G.pos.z, G.pos.y) < -.6) { G.pos.x = ox; G.pos.z = oz; G.v = 0; } G.pos.x = Math.max(-2370, Math.min(2370, G.pos.x)); G.pos.z = Math.max(-2490, Math.min(2490, G.pos.z)); }
  }
  const real = Math.hypot(G.pos.x - ox, G.pos.z - oz) / Math.max(dt, 1e-3); if (real < G.v * .5) G.v = Math.max(real, G.v * .8);
  const gy = G.in ? 0 : world.height(G.pos.x, G.pos.z, G.pos.y); if (keys.has('Space') && G.mode === 'play' && G.pos.y <= gy + .02 && !G.ride) G.vy = 4.3; G.vy -= 12 * dt; G.pos.y += G.vy * dt; if (G.pos.y <= gy || (G.vy <= 0 && G.pos.y - gy < .35)) { G.pos.y = gy; G.vy = 0; }
  me.root.position.copy(G.pos); me.root.rotation.y = G.face; if (G.ride) { me.root.position.y += .17; scooter.visible = true; scooter.position.copy(G.pos); G.lean = (G.lean || 0) + (-(G.turn || 0) * .25 * Math.min(1, G.v / 5) - (G.lean || 0)) * Math.min(1, dt * 5); scooter.rotation.set(0, G.face, G.lean, 'YXZ'); me.root.rotation.set(0, G.face, G.lean, 'YXZ'); } else me.root.rotation.set(0, G.face, 0);
  me.tick(dt, G.ride ? 0 : real > .1 ? G.v : 0, G.ride ? 'ride' : '');
}
function camera(dt) {
  const far = G.in ? 2 : G.ride ? 4.4 : 3.3; if (G.v > .5 && G.time - (G.moved || 0) > 2.5) { let d = G.face - G.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 2) G.yaw += d * dt * .9; }
  const cp = Math.cos(G.pitch), dx = -Math.sin(G.yaw) * cp, dy = Math.sin(G.pitch), dz = -Math.cos(G.yaw) * cp, sx = -Math.cos(G.yaw) * .42, sz = Math.sin(G.yaw) * .42; look.set(G.pos.x + sx, G.pos.y + 1.55, G.pos.z + sz);
  let d = far; for (let q = .4; q <= far; q += .2) { const x = look.x + dx * (q + .25), y = look.y + dy * q, z = look.z + dz * (q + .25); if (G.in ? Math.abs(x) > 4.85 || z > 3.8 || z < -3.85 : (world.inside(x, z)?.h ?? -1) + G.pos.y > y || world.land(x, z) > y - .25) { d = Math.max(.35, q - .2); break; } }
  G.dist = d < (G.dist ?? far) ? d : (G.dist ?? far) + (d - (G.dist ?? far)) * Math.min(1, dt * 4); cam.position.set(look.x + dx * G.dist, look.y + dy * G.dist, look.z + dz * G.dist); cam.lookAt(look); me.root.visible = G.dist > .7;
}
function tasks() {
  const s = step(), p = s.any ? null : s.room ? place[s.room] : place[s.to]; let can = null;
  if (s.any) can = s.any; else if (p && Math.hypot(G.pos.x - p.x, G.pos.z - p.z) < s.r && !!s.room === G.in) can = s.does; else if (s.id === 'power' && Math.hypot(G.pos.x - place.note.x, G.pos.z - place.note.z) < 1.9) can = 'note';
  if (can !== G.can) { G.can = can; $('kT').textContent = can ? t(can === 'letter' ? s.say : can === 'note' ? S.STEPS[3].key : s.key) : ''; } show('key', !!can && G.mode === 'play');
  pin.visible = !!p && !!s.room === G.in && G.mode === 'play'; if (pin.visible) { pin.position.set(p.x, (G.in ? 0 : world.height(p.x, p.z)) + (G.in ? 2 : 3.1) + Math.sin(G.time * 2.4) * .12, p.z); const k = Math.max(G.in ? .35 : .6, Math.min(40, cam.position.distanceTo(pin.position) * .045)); pin.scale.set(k, k, 1); if (!G.in && k > .8) pin.position.y += k; }
  if (!G.in && p && G.time > (G.routeAt || 0)) { // a new route only when there is none or the player has left it
    G.routeAt = G.time + .5; const x = G.pos.x, z = G.pos.z, r = G.route, e = r[r.length - 1]; let off = 1e9;
    for (let i = 1; i < Math.min(r.length, 30); i++) { const [ax, az] = r[i - 1], dx = r[i][0] - ax, dz = r[i][1] - az, q = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); off = Math.min(off, Math.hypot(x - ax - dx * q, z - az - dz * q)); }
    if (Math.hypot(p.x - x, p.z - z) < 22) G.route = [[x, z], [p.x, p.z]]; else if (off > 14 || !e || e[0] !== p.x || e[1] !== p.z) G.route = world.route(x, z, p.x, p.z);
  }
  if (G.in || !p) { G.route = []; }
}
const mm = $('mini').getContext('2d');
function minimap() {
  const c = mm, w = c.canvas.width, h = c.canvas.height, k = world.mapK, z = 1.5; show('map', !G.in); if (G.in) return;
  c.save(); c.fillStyle = '#e9e4d8'; c.fillRect(0, 0, w, h); c.translate(w / 2, h * .62); c.rotate(G.yaw + Math.PI); c.scale(z, z); c.drawImage(world.map, -(G.pos.x - X0) * k * (1 / k), -(G.pos.z - Z0) * (1), world.map.width / k, world.map.height / k);
  const M = (x, y) => [x - G.pos.x, y - G.pos.z]; if (G.route.length > 1) { c.lineJoin = c.lineCap = 'round'; for (const [q, l] of [['#fff', 8], ['#1b62c4', 5]]) { c.strokeStyle = q; c.lineWidth = l; c.beginPath(); c.moveTo(0, 0); trimmed().forEach(p => c.lineTo(...M(...p))); c.stroke(); } }
  c.restore(); const s = step(), p = place[s.to]; if (p) { let dx = (p.x - G.pos.x) * z, dy = (p.z - G.pos.z) * z; const a = G.yaw + Math.PI; let x = dx * Math.cos(a) - dy * Math.sin(a) + w / 2, y = dx * Math.sin(a) + dy * Math.cos(a) + h * .62; x = Math.max(14, Math.min(w - 14, x)); y = Math.max(14, Math.min(h - 14, y)); c.fillStyle = '#d42027'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.stroke(); }
  c.save(); c.translate(w / 2, h * .62); c.rotate(G.yaw - G.face); c.fillStyle = '#d42027'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -20); c.lineTo(14, 15); c.lineTo(0, 7); c.lineTo(-14, 15); c.closePath(); c.fill(); c.stroke(); c.restore();
  if (G.route.length > 1) { const r = trimmed(); let d = Math.hypot(r[0][0] - G.pos.x, r[0][1] - G.pos.z); for (let i = 1; i < r.length; i++) d += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); $('dist').textContent = d > 950 ? (d / 1000).toFixed(1).replace('.', lang ? ',' : '.') + ' km' : Math.round(d / 10) * 10 + ' m'; } else $('dist').textContent = '';
  const near = world.nearRoad(G.pos.x, G.pos.z, o => !!o.n && o.c !== 20); if (near && G.time > (G.nameAt || 0)) { G.nameAt = G.time + .6; $('street').textContent = near.s[4].n; }
}
function trimmed() { // drops the part already walked
  const r = G.route; let b = 0, bd = 1e9; for (let i = 0; i < Math.min(r.length - 1, 12); i++) { const [ax, az] = r[i], dx = r[i + 1][0] - ax, dz = r[i + 1][1] - az, q = Math.max(0, Math.min(1, ((G.pos.x - ax) * dx + (G.pos.z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(G.pos.x - ax - dx * q, G.pos.z - az - dz * q); if (d < bd - .01) { bd = d; b = i; } }
  if (b) r.splice(0, b); return r.slice(1);
}

const clock = new THREE.Clock(); let slow = 0;
export function frame(dt) {
  G.time += dt; const c = $('view');
  if (G.mode === 'title') { const a = G.time * .02 + 1.1; cam.position.set(-617 + Math.sin(a) * 520, 150, 643 + Math.cos(a) * 520); cam.lookAt(-617 - Math.cos(a) * 170, 105, 643 + Math.sin(a) * 170); world.tick(G.time, cam.position.x, cam.position.z, RANGE); }
  else if (G.film) {
    const f = G.film, s = f.shots[f.i]; f.t += dt; const e = THREE.MathUtils.smootherstep(f.t / s.d, 0, 1) * .5 + f.t / s.d * .5; cam.position.lerpVectors(s.a, s.b, e); cam.lookAt(look.lerpVectors(s.la, s.lb, e)); me.root.visible = true; me.tick(dt, 0);
    $('black').classList.toggle('on', f.t > s.d - .4); show('fT', f.i === 0 && f.t > 1.2); if (f.t > s.d) { f.t = 0; f.i++; if (f.i >= f.shots.length) { show('black', false); endFilm(); } } world.tick(G.time, cam.position.x, cam.position.z, RANGE);
  } else {
    if (['play', 'talk'].includes(G.mode)) { movePlayer(dt); camera(dt); tasks(); minimap(); } if (!G.in) world.tick(G.time, G.pos.x, G.pos.z, RANGE);
    if (G.talk) { G.talk.t += dt; if (G.talk.t > 6.5) say(); let a = Math.atan2(G.pos.x - place.halinaAt.x, G.pos.z - place.halinaAt.z); const q = me.root; G.face += Math.atan2(Math.sin(a + Math.PI - G.face), Math.cos(a + Math.PI - G.face)) * dt * 5; }
  }
  if (!G.in && G.mode !== 'pause') {
    const p = G.mode === 'title' || G.film ? cam.position : G.pos; if (traffic) traffic.tick(dt, G.mode === 'title' ? { x: cam.position.x, z: cam.position.z } : p); if (G.mode !== 'title') crowd?.tick(dt, G.pos); if (halina && Math.hypot(G.pos.x - place.halinaAt?.x, G.pos.z - place.halinaAt?.z) < 80) halina.tick(dt, 0, G.talk ? 'talk' : '');
    const r = sun.shadow.camera.right, tx = 2 * r / sun.shadow.mapSize.x; tmp.set(-Math.sin(G.yaw) * -r * .45, 0, Math.cos(G.yaw) * r * .45); const cx = p.x + (G.mode === 'title' || G.film ? 0 : tmp.x), cz = p.z + (G.mode === 'title' || G.film ? 0 : tmp.z);
    sun.target.position.set(Math.round(cx / tx / 8) * tx * 8, G.mode === 'title' || G.film ? 40 : G.pos.y, Math.round(cz / tx / 8) * tx * 8); sun.position.copy(sun.target.position).addScaledVector(SUN, 330); sky.position.copy(cam.position); sky.material.uniforms.t.value = G.time;
  }
  if (G.lit) neonOut.material.opacity = Math.sin(G.time * 31) > .985 ? .6 : 1;
  renderer.render(scene, cam);
}
function loop() { const dt = Math.min(.06, clock.getDelta()); frame(dt); if (G.mode === 'play') { slow += (dt - slow) * .02; if (slow > .045 && quality > 0 && G.time > 40 && !G.eased) { G.eased = true; renderer.setPixelRatio(Math.min(1, devicePixelRatio)); resize(); } } if (!G.hold) requestAnimationFrame(loop); }

async function boot() {
  words(); setQuality(); const bar = v => $('bar').style.width = Math.round(v * 100) + '%';
  try {
    const people = Promise.all(['m013', 'm002', 'm024', 'f001', 'f005'].map(loadPerson)), fonts = Promise.race([Promise.all(['600 italic 40px Barlow', '500 40px Barlow', '600 40px Barlow'].map(f => document.fonts.load(f, 'Łódź'))).catch(() => { }), new Promise(r => setTimeout(r, 3500))]);
    await world.load(v => bar(v * .9)); const p = await people; await fonts; src = { m013: p[0], m002: p[1], m024: p[2], f001: p[3], f005: p[4] };
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(sky.clone()); scene.environment = pm.fromScene(es, 0, 1, 9000).texture; scene.environmentIntensity = .2;
    scooter = makeScooter(); scene.add(scooter); me = new Person(src.m013); scene.add(me.root); barFront(); stall(); buildRoom();
    const [sx, sz] = openSpot(S.PLACES.start, 2); place.start = V(sx, world.height(sx, sz), sz); const r = world.route(sx, sz, place.halina.x, place.halina.z), q = r[Math.min(6, r.length - 1)] || [sx + 1, sz]; place.startYaw = Math.atan2(q[0] - sx, q[1] - sz); G.face = G.yaw = place.startYaw;
    pin = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, fog: false, toneMapped: false, map: canvasTex(128, 160, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 62, 54, .7, Math.PI - .7, true); g.lineTo(64, 154); g.closePath(); g.fill(); g.fillStyle = '#d42027'; g.beginPath(); g.arc(64, 62, 45, .72, Math.PI - .72, true); g.lineTo(64, 140); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 60, 17, 0, 7); g.fill(); }) })); pin.renderOrder = 9; pin.visible = false; scene.add(pin);
    traffic = new Traffic(world, world.group, [14, 30, 44][quality]); crowd = new Crowd(world, world.group, [src.f001, src.m002, src.m024, src.f005], [6, 14, 20][quality]); leave(place.start); bar(1);
    G.mode = 'title'; show('load', false); show('title'); menu('main'); $('nav').firstChild.focus({ preventScroll: true }); loop();
  } catch (e) { console.error(e); $('lT').textContent = T('error'); }
}
window.WAW = { G, world, place, cam, renderer, scene, begin, endFilm, frame, ACT, S, menu, enter, leave, room, keys };
boot();
