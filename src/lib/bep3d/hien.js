/** Phòng mẫu WOTU xoay được: hiển thị cảnh (canh.js bếp, ngu.js phòng ngủ, khach.js phòng khách) với ánh sáng đã nướng sẵn. Chỉ tải khi khách bấm xem. */
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { maTran, LM, TRAN, RONG_DINH, MAU } from './khoi.js';

// Đổi độ sáng ra màn hình: như Khronos Neutral nhưng chỉ trừ 1/4 phần chân, vì trừ đủ thì màu ván tối bị rực hơn mẫu thật.
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 c ) {
  c *= toneMappingExposure; float x = min( c.r, min( c.g, c.b ) ); c -= .25 * ( x < .08 ? x - 6.25 * x * x : .04 );
  float p = max( c.r, max( c.g, c.b ) ); if ( p < .74 ) return c; float n = 1. - .0676 / ( p + .26 - .74 ); c *= n / p; return mix( c, vec3( n ), 1. - 1. / ( .15 * ( p - n ) + 1. ) ); }`);

const GOC = '/bep3d/';
/** ban: đuôi tên ảnh ánh sáng, đổi mỗi lần nướng lại. */
const PHONG = {
  bep: { tai: () => import('./canh.js'), noi: '', ban: 'v1', nhan: 'Bếp mẫu WOTU ba chiều. Kéo để xoay, chạm vào cánh tủ để mở. Phím mũi tên để xoay.' },
  ngu: { tai: () => import('./ngu.js'), noi: 'ngu/', ban: 'v1', nhan: 'Phòng ngủ mẫu WOTU ba chiều. Kéo để xoay, chạm vào cánh tủ, ngăn kéo để mở. Phím mũi tên để xoay.' },
  khach: { tai: () => import('./khach.js'), noi: 'khach/', ban: 'v1', nhan: 'Phòng khách mẫu WOTU ba chiều. Kéo để xoay, chạm vào cánh tủ, ngăn kéo để mở. Phím mũi tên để xoay.' },
};
/** Vật liệu: độ nhám, kim loại, độ phản chiếu. */
const VL = {
  duoi: { r: 0.52, e: 0.55 }, tren: { r: 0.42, e: 0.6 }, da: { r: 0.16, e: 0.75 }, kinh: { r: 0.05, e: 1 }, thung: { r: 0.6, e: 0.4 }, tuong: { r: 0.95, e: 0.12 }, khung: { r: 0.62, e: 0.5 }, de: { r: 0.6, e: 0.55 },
  san: { r: 0.42, e: 0.6, map: 'san' }, go: { r: 0.48, e: 0.5, map: '411', c: '#eadbc9' }, goDam: { r: 0.5, e: 0.5, map: '332', c: '#fff' }, thep: { r: 0.24, m: 1, e: 1.75, c: '#cfc5ba' }, thepSang: { r: 0.2, m: 1, e: 1.5 }, nhom: { r: 0.45, m: 0.4, e: 0.7 },
  suTrang: { r: 0.42, e: 0.7 }, suDat: { r: 0.6, e: 0.55 }, suXam: { r: 0.6, e: 0.5 }, vai: { r: 0.95, e: 0.15 }, la: { r: 0.6, e: 0.4, hai: 1 }, hoa: { r: 0.9, e: 0.1 }, than: { r: 0.9, e: 0.15 }, choc: { r: 0.9, e: 0.15 },
  chup: { r: 0.6, e: 0.55, mo: 1 }, chupGo: { r: 0.5, e: 0.5, mo: 1 }, day: { r: 0.6, e: 0.4, mo: 1 }, vong: { r: 0.4, e: 0.6 },
  bepTu: { r: 0.06, e: 1, c: '#0d0d0f' }, kinhDen: { r: 0.05, e: 1, c: '#101012' }, soLed: { sang: '#ffd9a8', k: [0.6, 1.4] }, led: { sang: '#ffd7a1', k: [1.3, 2.4] }, bong: { sang: '#ffdcae', k: [1.2, 2.4], mo: 1 }, dat: {},
  // phòng ngủ, phòng khách. vai: có nền dệt; phat: tự sáng thêm khi lên đèn (chụp đèn, voan)
  tu: { r: 0.46, e: 0.55 }, op: { r: 0.52, e: 0.5 }, giuong: { r: 0.48, e: 0.55 }, ke: { r: 0.48, e: 0.55 }, tayNam: { r: 0.42, m: 0.5, e: 0.8 }, kinhTrong: { trong: '#2c211a', o: 0.3 }, guong: { r: 0.03, m: 1, e: 1.7, c: '#dfe3e3' }, manHinh: { r: 0.4, e: 0.6 },
  vaiDau: { r: 0.95, e: 0.12, vai: 1 }, sofa: { r: 0.96, e: 0.1, vai: 1 }, vaiTrang: { r: 0.95, e: 0.1, vai: 0.6 }, vaiKem: { r: 0.95, e: 0.1, vai: 1 }, vaiDat: { r: 0.95, e: 0.1, vai: 1 }, vaiNau: { r: 0.95, e: 0.1, vai: 1 }, vaiXam: { r: 0.95, e: 0.1, vai: 1 }, tham: { r: 1, e: 0.05, vai: 1.6 }, rem: { r: 0.95, e: 0.1, vai: 1 },
  voan: { r: 0.95, e: 0.08, phat: '#fff6ea', k: [0.16, 0] }, chupVai: { r: 0.9, e: 0.1, hai: 1, phat: '#ffc98f', k: [0.12, 0.95] },
};
/** Nền dệt vẽ tại chỗ: ô 16 cm, sợi ngang dọc so le, gần trắng để nhân với màu vải. */
function nenDet(manh) {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N); let h = 5; const n = () => (h = (h * 16807) % 2147483647) / 2147483647, hx = Array.from({ length: N }, n), hy = Array.from({ length: N }, n);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const o = ((i >> 2) + (j >> 2)) % 2, v = 255 * (1 - manh * (0.045 * (o ? hx[i >> 1] : hy[j >> 1]) + 0.05 * n() + (o ? 0.035 : 0) + ((o ? i : j) % 4 === 0 ? 0.05 : 0))); const q = (i * N + j) * 4; d.data[q] = d.data[q + 1] = d.data[q + 2] = v; d.data[q + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(15, 7.5); return t;
}
export async function moPhong(khung, { phong: loai = 'bep', mau, tien = () => {}, doi = () => {} } = {}) {
  const P = PHONG[loai], BAN = P.ban, canhP = P.tai();
  const giam = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = T.CustomToneMapping; r.setClearColor(0, 0);
  const cv = r.domElement; cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', P.nhan);
  const L = new T.TextureLoader(), aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
  let soXong = 0, soTai = 4; const tai = (u) => { const p = L.loadAsync(GOC + P.noi + u); p.then(() => tien(++soXong / soTai), () => {}); return p; };
  const kho = new Map(); const vanGo = (m) => { if (!kho.has(m)) kho.set(m, L.loadAsync(`${GOC}van/${m}.webp`).then((t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = m === 'san' ? T.RepeatWrapping : T.MirroredRepeatWrapping; r.initTexture(t); return t; }).catch((e) => { kho.delete(m); throw e; })); return kho.get(m); };

  const sangP = Promise.all([tai(`sang-ngay-${BAN}.webp`), tai(`sang-den-${BAN}.webp`), tai(`dinh-ngay-${BAN}.webp`), tai(`dinh-den-${BAN}.webp`)]);
  const { dung, GOC_NHIN, VOM } = await canhP, C = dung(); // hình dựng trong lúc ảnh đang về
  const vanP = Promise.all([...new Set([...C.luoi.map((l) => VL[l.vl].map).filter(Boolean), ...Object.values(mau).map((m) => m.van).filter(Boolean)])].map(vanGo));
  const [[ngay, den, dNgay, dDen]] = await Promise.all([sangP, vanP]);
  for (const t of [ngay, den]) { t.flipY = false; t.anisotropy = 2; t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
  for (const t of [dNgay, dDen]) { t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = T.NearestFilter; }

  const canh = new T.Scene(), H = ngay.image.height, chung = { uA: { value: ngay }, uB: { value: den }, uC: { value: dNgay }, uD: { value: dDen }, uDen: { value: new T.Vector2(1, 1) }, uTrang: { value: new T.Vector3(1, 1, 1) } };
  const vlTheo = {}, luoi = [], moDan = [], det = new Map(); // moDan: đèn thả, tự mờ đi khi nhìn gần
  for (const l of C.luoi) {
    const v = VL[l.vl], uMo = { value: 0 }; let m;
    if (v.sang) { m = new T.MeshBasicMaterial({ color: v.sang }); m.userData.k = v.k; m.userData.goc = new T.Color(v.sang); }
    else if (v.trong) m = new T.MeshStandardMaterial({ color: v.trong, roughness: 0.04, envMapIntensity: 0.9, transparent: true, opacity: v.o, depthWrite: false });
    else if (l.vl === 'dat') m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...chung, uGan: { value: 1 } }, vertexShader: 'attribute vec3 uvs; varying vec2 a; varying vec3 p; void main(){ a = uvs.xy; p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D uA; uniform vec2 uDen; varying vec2 a; varying vec3 p; void main(){ vec3 s = texture2D(uA, a).rgb; float l = dot(s * s, vec3(.3333)) * ${TRAN.toFixed(1)}, bo = smoothstep(4.1, 2.6, max(abs(p.x - 1.75), abs(p.z - 1.75))); gl_FragColor = vec4(.16, .12, .09, clamp(1. - l / 1.62, 0., 1.) * .62 * bo); }` });
    else {
      m = new T.MeshStandardMaterial({ color: v.c ?? (v.map ? '#fff' : MAU[l.vl]), roughness: v.r, metalness: v.m ?? 0, envMapIntensity: v.e, side: v.hai ? T.DoubleSide : T.FrontSide });
      if (v.map) m.map = await kho.get(v.map); if (v.vai) { if (!det.has(v.vai)) det.set(v.vai, nenDet(v.vai)); m.map = m.userData.det = det.get(v.vai); } if (v.phat) { m.emissive.set(v.phat); m.userData.phat = v.k; }
      const o = l.kieu === 'o'; m.customProgramCacheKey = () => (o ? 'o' : l.vl === 'guong' ? 'g' : 'd');
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, chung, { uMo });
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${o ? 'attribute vec3 uvs; varying vec3 vS;' : `attribute float so; uniform sampler2D uC, uD; uniform vec2 uDen; uniform vec3 uTrang; varying vec3 vS;`}`)
          .replace('#include <uv_vertex>', `#include <uv_vertex>\n${o ? 'vS = uvs;' : `ivec2 q = ivec2(int(so) % ${RONG_DINH}, int(so) / ${RONG_DINH}); vec3 a = texelFetch(uC, q, 0).rgb, b = texelFetch(uD, q, 0).rgb; vS = (a * a * uTrang * uDen.x + b * b * uDen.y) * vec3(.95, 1., 1.1) * ${TRAN.toFixed(1)};`}`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vS; uniform sampler2D uA, uB; uniform vec2 uDen; uniform vec3 uTrang; uniform float uMo;`)
          .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
            vec3 sang; ${o ? `vec3 a1 = texture2D(uA, vS.xy).rgb, b1 = texture2D(uB, vS.xy).rgb; sang = (a1 * a1 * uTrang * uDen.x + b1 * b1 * uDen.y) * vec3(.95, 1., 1.1) * ${TRAN.toFixed(1)} * mix(1., mix(.07, 1., uMo), vS.z);` : l.vl === 'guong' ? 'sang = vec3(uDen.x + uDen.y * .12);' : 'sang = vS;'}
            iblIrradiance = vec3(0.); irradiance = PI * sang; radiance *= clamp(dot(sang, vec3(.4)) + .06, 0., 1.15);`);
      };
      (vlTheo[l.vl] ??= []).push(m);
    }
    if (v.mo) { m.transparent = true; moDan.push(m); }
    if (l.kieu === 'd') { const n = l.g.attributes.position.count, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = l.tu + i; l.g.setAttribute('so', new T.BufferAttribute(a, 1)); }
    const mesh = new T.Mesh(l.g, m); mesh.matrixAutoUpdate = false; mesh.userData = { nhom: l.nhom, khoang: l.khoang, uMo, vl: l.vl }; canh.add(mesh); luoi.push(mesh);
  }
  if (H !== Math.ceil(C.caoDung) || dNgay.image.height !== Math.ceil(C.soDinh / RONG_DINH)) console.warn('bep3d: ảnh ánh sáng không khớp hình');

  // ── màu ──
  const chon = {};
  async function datMau(phan, m) { chon[phan] = m; const t = m.van ? await vanGo(m.van) : null; if (chon[phan] !== m) return; for (const x of vlTheo[phan]) { const nen = t ?? x.userData.det ?? null, doiVan = !x.map !== !nen; x.map = nen; x.color.set(t ? '#fff' : m.hex); if (doiVan) x.needsUpdate = true; } phanChieu(); ve(); }

  // ── phản chiếu: chụp chính căn bếp thành ảnh vòm một lần ──
  const vom = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), may = new T.CubeCamera(0.05, 30, vom), pm = new T.PMREMGenerator(r); may.position.set(...VOM); let env = null, henPC = 0;
  const troi = new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.ShaderMaterial({ side: T.BackSide, uniforms: chung, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec2 uDen; varying vec3 p; void main(){ float d = max(dot(p, normalize(vec3(.6, .55, .75))), 0.); gl_FragColor = vec4((mix(vec3(.62, .58, .53), vec3(1., .98, .95), smoothstep(-.1, .6, p.y)) + pow(d, 14.) * 1.6) * uDen.x + .015, 1.); }' })); troi.visible = false; canh.add(troi);
  function chupVom() { const tm = r.toneMapping, cu = canh.environment; r.toneMapping = T.NoToneMapping; troi.visible = true; may.update(r, canh); troi.visible = false; r.toneMapping = tm; const moi = pm.fromCubemap(vom.texture); canh.environment = moi.texture; env?.dispose(); env = moi; void cu; }
  function phanChieu() { clearTimeout(henPC); henPC = setTimeout(() => { chupVom(); ve(); }, 90); }

  // ── máy ảnh ──
  // Lăn chuột và vuốt dọc vẫn cuộn trang; phóng to bằng nút, bằng hai ngón hoặc Ctrl + lăn.
  cv.addEventListener('wheel', (e) => { if (!e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  const cam = new T.PerspectiveCamera(24, 1, 0.3, 60), dk = new OrbitControls(cam, cv);
  Object.assign(dk, { enableDamping: !giam, dampingFactor: 0.07, enablePan: false, minAzimuthAngle: -0.14, maxAzimuthAngle: Math.PI / 2 + 0.14, minPolarAngle: 0.35, maxPolarAngle: 1.5, minDistance: 2.6, rotateSpeed: 0.75, zoomSpeed: 0.7 });
  cv.style.touchAction = 'pan-y';
  let k0 = 1; const datGoc = (g, t, p) => { p.t = new T.Vector3(...g.t); p.az = T.MathUtils.degToRad(g.az); p.po = T.MathUtils.degToRad(g.po); p.d = g.d * k0; return p; };
  const viTri = (p) => { dk.target.copy(p.t); cam.position.setFromSphericalCoords(p.d, p.po, p.az).add(p.t); cam.lookAt(p.t); };
  const hien = () => { const s = new T.Spherical().setFromVector3(cam.position.clone().sub(dk.target)); return { t: dk.target.clone(), az: s.theta, po: s.phi, d: s.radius }; };
  let bay = null, gocNay = 'tong'; const em = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  function toi(ten, ngay2 = false) { gocNay = ten; const b = datGoc(GOC_NHIN[ten], 0, {}); if (ngay2 || giam) { viTri(b); bay = null; dk.update(); } else bay = { a: hien(), b, t: performance.now(), dai: 1100 }; ve(); }

  function phong(x) { dungLac = true; const p = hien(); p.d = T.MathUtils.clamp(p.d * x, dk.minDistance, dk.maxDistance); bay = giam ? null : { a: hien(), b: p, t: performance.now(), dai: 420 }; if (giam) viTri(p); ve(); }

  // ── cánh ──
  const mo = C.dong.map(() => ({ x: 0, dich: 0, tre: 0 })), M = new T.Matrix4();
  function apCanh() { for (const l of luoi) { const u = l.userData; if (u.nhom >= 0) { l.matrix.copy(maTran(C.dong[u.nhom], mo[u.nhom].x, M)); l.matrixWorldNeedsUpdate = true; u.uMo.value = mo[u.nhom].x; } else if (u.khoang >= 0) u.uMo.value = Math.max(0, ...C.dong.map((d, i) => (d.khoang === u.khoang ? mo[i].x : 0))); } }
  function moCanh(i, b = mo[i].dich < 0.5) { mo[i].dich = b ? 1 : 0; mo[i].tre = 0; doi({ mo: mo.filter((m) => m.dich).length }); ve(); }
  function moHet(b) { mo.forEach((m, i) => { m.dich = b ? 1 : 0; m.tre = giam ? 0 : performance.now() + i * 34; }); doi({ mo: b ? mo.length : 0 }); ve(); }
  const tia = new T.Raycaster(), nhin = (e) => { const b = cv.getBoundingClientRect(); tia.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam); const h = tia.intersectObjects(luoi, false).find((q) => q.object.material.visible && q.object.userData.vl !== 'dat'); return h?.object.userData.nhom ?? -1; };
  let nhan = null; cv.addEventListener('pointerdown', (e) => { nhan = [e.clientX, e.clientY, performance.now()]; bay = null; dungLac = true; });
  cv.addEventListener('pointerup', (e) => { if (nhan && Math.hypot(e.clientX - nhan[0], e.clientY - nhan[1]) < 7 && performance.now() - nhan[2] < 450) { const i = nhin(e); if (i >= 0) moCanh(i); } nhan = null; });
  cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) cv.style.cursor = nhin(e) >= 0 ? 'pointer' : 'grab'; });
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key]; if (!d) return; e.preventDefault(); dungLac = true; bay = null; const p = hien(); p.az = T.MathUtils.clamp(p.az + d[0], dk.minAzimuthAngle, dk.maxAzimuthAngle); p.po = T.MathUtils.clamp(p.po + d[1], dk.minPolarAngle, dk.maxPolarAngle); viTri(p); ve(); });

  // ── đèn ──
  const CHE = { ngay: [0.8, 0.62, 1], toi: [0.13, 1.35, 1.15] }; let che = 'ngay', kD = 0, kDich = 0;
  function apDen() { const a = CHE.ngay, b = CHE.toi, x = kD; chung.uDen.value.set(a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x); chung.uTrang.value.set(1 - 0.38 * x, 1 - 0.2 * x, 1 + 0.12 * x); r.toneMappingExposure = a[2] + (b[2] - a[2]) * x; for (const l of luoi) if (l.material.userData.k) { const k = l.material.userData.k; l.material.color.copy(l.material.userData.goc).multiplyScalar(k[0] + (k[1] - k[0]) * x); } else if (l.material.userData.phat) { const k = l.material.userData.phat; l.material.emissiveIntensity = k[0] + (k[1] - k[0]) * x; } }
  function denToi(b, ngay2 = giam) { che = b ? 'toi' : 'ngay'; kDich = b ? 1 : 0; if (ngay2) { kD = kDich; apDen(); phanChieu(); } ve(); }

  // ── vòng vẽ: chỉ vẽ khi có gì đổi ──
  let can = 2, chay = true, dungLac = giam, tr = performance.now(), id = 0, thay = true; const ve = () => { can = Math.max(can, 2); };
  dk.addEventListener('change', ve); dk.addEventListener('start', () => { dungLac = true; });
  function khungHinh(t) {
    id = requestAnimationFrame(khungHinh); if (!thay) return; const dt = Math.min(0.05, (t - tr) / 1000); tr = t;
    if (bay) { const x = Math.min(1, Math.max(0, (performance.now() - bay.t) / bay.dai)), e = em(x), { a, b } = bay; viTri({ t: a.t.clone().lerp(b.t, e), az: a.az + (b.az - a.az) * e, po: a.po + (b.po - a.po) * e, d: a.d + (b.d - a.d) * e }); if (x === 1) bay = null; ve(); }
    else if (!nhan || dk.enabled) dk.update();
    let dongCanh = false; for (const m of mo) { if (Math.abs(m.dich - m.x) < 5e-4) { if (m.x !== m.dich) { m.x = m.dich; dongCanh = true; } continue; } if (m.tre > performance.now()) { ve(); continue; } m.x = giam ? m.dich : m.x + (m.dich - m.x) * (1 - Math.exp(-dt * 6.5)); dongCanh = true; } if (dongCanh) { apCanh(); ve(); }
    if (kD !== kDich) { kD = Math.abs(kDich - kD) < 0.004 ? kDich : kD + (kDich - kD) * (1 - Math.exp(-dt * 5)); apDen(); ve(); if (kD === kDich) phanChieu(); }
    if (can > 0) { can--; veMot(); }
  }
  function veMot() { const o = T.MathUtils.smoothstep(cam.position.distanceTo(dk.target) / k0, 6.6, 9); for (const m of moDan) { m.opacity = o; m.visible = o > 0.01; m.depthWrite = o > 0.99; } r.render(canh, cam); }
  function co() { const w = khung.clientWidth, h = khung.clientHeight; if (!w || !h) return; r.setSize(w, h); cam.aspect = w / h; cam.setViewOffset(w, h, 0, 26, w, h); const cu = k0; k0 = Math.max(1, 1.12 / cam.aspect) * h / (h - 52); cam.updateProjectionMatrix(); dk.maxDistance = 18 * k0; if (!dungLac || cu !== k0) toi(gocNay, true); veMot(); ve(); }
  /** Vẽ đúng góc khách đang xem ra canvas khổ khác (để lưu ảnh), xong trả lại khổ cũ. */
  function chup(w, h) {
    const tl = r.getPixelRatio(), rw = khung.clientWidth, rh = khung.clientHeight, p = hien(), k = Math.max(1, 1.12 / (w / h)), cu = cam.position.clone(), ra = document.createElement('canvas'); ra.width = w; ra.height = h;
    r.setPixelRatio(1); r.setSize(w, h, false); cam.clearViewOffset(); cam.aspect = w / h; cam.position.sub(dk.target).multiplyScalar(k / k0).add(dk.target); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const o = T.MathUtils.smoothstep(p.d / k0, 6.6, 9); for (const m of moDan) { m.opacity = o; m.visible = o > 0.01; m.depthWrite = o > 0.99; } r.render(canh, cam); ra.getContext('2d').drawImage(cv, 0, 0);
    cam.position.copy(cu); cam.aspect = rw / rh; cam.setViewOffset(rw, rh, 0, 26, rw, rh); cam.updateProjectionMatrix(); r.setPixelRatio(tl); r.setSize(rw, rh); veMot(); ve(); return ra;
  }
  const ro = new ResizeObserver(co), io = new IntersectionObserver(([e]) => { thay = e.isIntersecting; ve(); });
  apCanh(); apDen(); for (const [p, m] of Object.entries(mau)) await datMau(p, m); clearTimeout(henPC);
  khung.append(cv); co(); toi('tong', true); chupVom(); chupVom(); /* lần hai để inox có cái mà phản chiếu */ if (!giam) { const b = hien(); viTri({ ...b, az: b.az + 0.5, po: b.po - 0.14, d: b.d * 1.12 }); bay = { a: hien(), b, t: performance.now() + 150, dai: 1900 }; }
  ro.observe(khung); io.observe(khung); id = requestAnimationFrame(khungHinh);
  return { datMau, moHet, moCanh, toi: (g, n) => { dungLac = true; toi(g, n); }, phong, denToi, chup, get gan() { return hien().d / k0 < 13; }, get mo() { return mo.filter((m) => m.dich).length; }, soCanh: mo.length, thu: { r, canh, cam, dk, C, mo, hien, viTri, ve, chung, GOC_NHIN, chupVom, dung: () => { bay = null; dungLac = true; }, tinh: () => ({ tamGiac: r.info.render.triangles, luotVe: r.info.render.calls }) },
    huy() { cancelAnimationFrame(id); ro.disconnect(); io.disconnect(); dk.dispose(); r.dispose(); cv.remove(); } };
}
