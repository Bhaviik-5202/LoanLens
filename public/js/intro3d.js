/**
 * LoanLens — Interactive 3D Credit Risk Canvas Engine
 * Pure HTML5 Canvas 2D with true 3D matrix projection, depth sorting, drag-to-orbit,
 * smooth inertia, dual-theme live palette switching, and 3 interactive ML modes:
 *   1. "core"   — 3D Credit Scoring Lattice & Orbital Calibration Rings
 *   2. "plane"  — 3D Logistic Regression Decision Hyperplane & Borrower Cloud
 *   3. "layers" — 3D Inference Pipeline Architecture Stack
 */

(function () {
  const canvas = document.getElementById("intro3dCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const stage = canvas.parentElement;

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 560;
  let height = 460;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Camera & interaction state
  let mode = "core";
  let rotY = 0.45;
  let rotX = 0.34;
  let velY = prefersReduced ? 0 : 0.0028;
  let velX = 0;
  let targetTiltX = 0;
  let targetTiltY = 0;
  let dragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let tick = 0;
  let rafId = null;

  // Deterministic PRNG for clean repeatable 3D geometry
  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Palette reader synced to active CSS theme
  function getPalette() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return isDark
      ? {
          isDark: true,
          ink: [250, 250, 250],
          muted: [161, 161, 170],
          brand: [96, 165, 250],
          low: [52, 211, 153],
          med: [251, 191, 36],
          high: [251, 113, 133],
          edge: [82, 82, 91],
          planeFill: "rgba(96, 165, 250, 0.14)",
          planeStroke: "rgba(96, 165, 250, 0.65)",
          layerFill: "rgba(24, 24, 29, 0.72)",
          layerStroke: "rgba(255, 255, 255, 0.18)",
          gridLine: "rgba(255, 255, 255, 0.06)",
          coreGlow: "rgba(96, 165, 250, 0.24)",
        }
      : {
          isDark: false,
          ink: [9, 9, 11],
          muted: [113, 113, 122],
          brand: [29, 78, 216],
          low: [4, 120, 87],
          med: [180, 83, 9],
          high: [190, 18, 60],
          edge: [161, 161, 170],
          planeFill: "rgba(29, 78, 216, 0.10)",
          planeStroke: "rgba(29, 78, 216, 0.55)",
          layerFill: "rgba(255, 255, 255, 0.80)",
          layerStroke: "rgba(9, 9, 11, 0.14)",
          gridLine: "rgba(9, 9, 11, 0.06)",
          coreGlow: "rgba(29, 78, 216, 0.14)",
        };
  }

  let pal = getPalette();
  window.addEventListener("loanlens:themechange", () => {
    pal = getPalette();
    if (prefersReduced) drawFrame();
  });

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  // 3D math helpers
  function rotPoint(p, rx, ry) {
    // Rotate around Y then X
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const x1 = p.x * cosY + p.z * sinY;
    const z1 = -p.x * sinY + p.z * cosY;

    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);
    const y2 = p.y * cosX - z1 * sinX;
    const z2 = p.y * sinX + z1 * cosX;

    return { x: x1, y: y2, z: z2 };
  }

  function project(p, fov, cx, cy, scale) {
    const z = p.z + fov;
    const f = fov / Math.max(z, 0.4);
    return {
      sx: cx + p.x * f * scale,
      sy: cy + p.y * f * scale,
      z: p.z,
      f,
    };
  }

  // ── Geometry 1: Scoring Core (Fibonacci lattice + octahedron + orbital rings)
  const coreNodes = [];
  const coreEdges = [];
  const corePulses = [];
  const N_NODES = 64;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const coreRng = createRng(4207);

  for (let i = 0; i < N_NODES; i++) {
    const y = 1 - (i / (N_NODES - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    const rad = 1.18 + (coreRng() - 0.5) * 0.08;
    const roll = coreRng();
    const kind = roll < 0.22 ? "low" : roll > 0.84 ? "high" : roll > 0.72 ? "brand" : "ink";
    coreNodes.push({
      x: Math.cos(theta) * r * rad,
      y: y * rad,
      z: Math.sin(theta) * r * rad,
      size: 2.2 + coreRng() * 1.9,
      kind,
    });
  }

  for (let i = 0; i < N_NODES; i++) {
    for (let j = i + 1; j < N_NODES; j++) {
      const a = coreNodes[i];
      const b = coreNodes[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (d < 0.62) {
        coreEdges.push([i, j, d]);
      }
    }
  }

  for (let i = 0; i < 14; i++) {
    corePulses.push({
      edgeIdx: Math.floor(coreRng() * coreEdges.length),
      t: coreRng(),
      speed: 0.008 + coreRng() * 0.012,
      toCenter: i % 3 === 0,
      nodeIdx: Math.floor(coreRng() * N_NODES),
    });
  }

  const octaVerts = [
    { x: 0, y: -0.52, z: 0 },
    { x: 0, y: 0.52, z: 0 },
    { x: 0.52, y: 0, z: 0 },
    { x: -0.52, y: 0, z: 0 },
    { x: 0, y: 0, z: 0.52 },
    { x: 0, y: 0, z: -0.52 },
  ];
  const octaEdges = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ];

  // ── Geometry 2: Decision Hyperplane (3D borrower cloud + separating plane)
  const cloudPts = [];
  const planeRng = createRng(9931);
  for (let i = 0; i < 150; i++) {
    const x = (planeRng() - 0.5) * 2.5;
    const z = (planeRng() - 0.5) * 2.5;
    const yBase = (planeRng() - 0.5) * 2.1;
    // True tilted hyperplane y = 0.28x - 0.22z
    const planeY = 0.28 * x - 0.22 * z;
    const margin = yBase - planeY;
    let kind = "low";
    if (margin > 0.16) kind = "high";
    else if (margin < -0.16) kind = "low";
    else kind = planeRng() > 0.5 ? "med" : "brand";
    cloudPts.push({
      x,
      y: yBase,
      z,
      kind,
      size: 2.3 + planeRng() * 2.2,
    });
  }

  // ── Geometry 3: Pipeline Architecture Layers (4 floating planes)
  const pipelineLayers = [
    { y: -1.05, label: "16 RAW SIGNALS", sub: "Age · Income · Credit · DTI", kind: "ink" },
    { y: -0.35, label: "24D TRANSFORM", sub: "StandardScaler + OneHotEncoder", kind: "brand" },
    { y: 0.35, label: "L2 LOG-ODDS", sub: "Balanced LogisticRegression", kind: "low" },
    { y: 1.05, label: "RISK OUTPUT", sub: "Probability · Score 0–100 · Tier", kind: "brand" },
  ];

  const conduitPairs = [];
  const layRng = createRng(31415);
  for (let l = 0; l < 3; l++) {
    for (let k = 0; k < 5; k++) {
      const rx = (k - 2) * 0.42;
      const rz = (layRng() - 0.5) * 0.72;
      conduitPairs.push({
        fromY: pipelineLayers[l].y,
        toY: pipelineLayers[l + 1].y,
        x: rx,
        z: rz,
        t: layRng(),
        speed: 0.009 + layRng() * 0.007,
      });
    }
  }

  // Anchor points for subtle floating 3D-projected telemetry pills
  const anchorPoints = [
    { x: -1.42, y: -0.78, z: 0.35, el: document.querySelector('[data-3d-anchor="a"]') },
    { x: 1.42, y: -0.45, z: -0.25, el: document.querySelector('[data-3d-anchor="b"]') },
    { x: 1.08, y: 1.02, z: 0.45, el: document.querySelector('[data-3d-anchor="c"]') },
  ];

  // Resize canvas to crisp HiDPI dimensions
  function resize() {
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    width = Math.max(280, Math.floor(rect.width));
    height = Math.max(300, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (prefersReduced) drawFrame();
  }

  // Render helpers
  function drawRing(radius, tiltX, tiltZ, rx, ry, cx, cy, scale, fov, strokeColor, dashed) {
    ctx.save();
    ctx.beginPath();
    if (dashed) ctx.setLineDash([4, 6]);
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      let x = Math.cos(a) * radius;
      let y = 0;
      let z = Math.sin(a) * radius;

      // Tilt ring locally
      const cy1 = y * Math.cos(tiltX) - z * Math.sin(tiltX);
      const cz1 = y * Math.sin(tiltX) + z * Math.cos(tiltX);
      y = cy1; z = cz1;
      const cx2 = x * Math.cos(tiltZ) - y * Math.sin(tiltZ);
      const cy2 = x * Math.sin(tiltZ) + y * Math.cos(tiltZ);
      x = cx2; y = cy2;

      const rp = rotPoint({ x, y, z }, rx, ry);
      const pr = project(rp, fov, cx, cy, scale);
      if (i === 0) ctx.moveTo(pr.sx, pr.sy);
      else ctx.lineTo(pr.sx, pr.sy);
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.restore();
  }

  function renderCore(rx, ry, cx, cy, scale, fov) {
    // Subtle central radial depth halo
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, scale * 0.95);
    grad.addColorStop(0, pal.coreGlow);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Gyroscopic calibration rings
    drawRing(1.52, 0.55, 0.25 + tick * 0.002, rx, ry, cx, cy, scale, fov, rgba(pal.brand, 0.34), true);
    drawRing(1.36, -0.78, -0.35 - tick * 0.0015, rx, ry, cx, cy, scale, fov, rgba(pal.muted, 0.26), false);

    // Project lattice nodes
    const projNodes = coreNodes.map((n) => {
      const rp = rotPoint(n, rx, ry);
      const pr = project(rp, fov, cx, cy, scale);
      return { ...pr, kind: n.kind, size: n.size };
    });

    // Draw edges
    for (let i = 0; i < coreEdges.length; i++) {
      const [aIdx, bIdx] = coreEdges[i];
      const a = projNodes[aIdx];
      const b = projNodes[bIdx];
      const avgZ = (a.z + b.z) * 0.5;
      const depthAlpha = Math.max(0.05, Math.min(0.42, 0.28 - avgZ * 0.14));
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.strokeStyle = rgba(pal.edge, depthAlpha);
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    // Inner octahedral decision core
    const oSpin = tick * 0.006;
    const projOcta = octaVerts.map((v) => {
      const sv = rotPoint(v, 0.4, oSpin);
      const rp = rotPoint(sv, rx, ry);
      return project(rp, fov, cx, cy, scale);
    });
    ctx.beginPath();
    octaEdges.forEach(([a, b]) => {
      ctx.moveTo(projOcta[a].sx, projOcta[a].sy);
      ctx.lineTo(projOcta[b].sx, projOcta[b].sy);
    });
    ctx.strokeStyle = rgba(pal.brand, 0.85);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Central node dot
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = rgba(pal.brand, 0.95);
    ctx.fill();

    // Animated scoring pulses
    if (!prefersReduced) {
      corePulses.forEach((pulse) => {
        pulse.t += pulse.speed;
        if (pulse.t >= 1) {
          pulse.t = 0;
          pulse.edgeIdx = Math.floor(Math.random() * coreEdges.length);
          pulse.nodeIdx = Math.floor(Math.random() * N_NODES);
        }
        let sx, sy;
        if (pulse.toCenter) {
          const n = projNodes[pulse.nodeIdx];
          sx = n.sx + (cx - n.sx) * pulse.t;
          sy = n.sy + (cy - n.sy) * pulse.t;
          ctx.beginPath();
          ctx.moveTo(n.sx, n.sy);
          ctx.lineTo(cx, cy);
          ctx.strokeStyle = rgba(pal.brand, 0.14);
          ctx.lineWidth = 0.7;
          ctx.stroke();
        } else {
          const [aIdx, bIdx] = coreEdges[pulse.edgeIdx];
          const a = projNodes[aIdx];
          const b = projNodes[bIdx];
          sx = a.sx + (b.sx - a.sx) * pulse.t;
          sy = a.sy + (b.sy - a.sy) * pulse.t;
        }
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = rgba(pal.brand, 0.95);
        ctx.fill();
      });
    }

    // Depth-sorted lattice nodes
    const sorted = projNodes.slice().sort((a, b) => b.z - a.z);
    sorted.forEach((n) => {
      const alpha = Math.max(0.22, Math.min(1, 0.72 - n.z * 0.34));
      const color = pal[n.kind] || pal.ink;
      const rad = Math.max(1.4, n.size * n.f);
      ctx.beginPath();
      ctx.arc(n.sx, n.sy, rad, 0, Math.PI * 2);
      ctx.fillStyle = rgba(color, alpha);
      ctx.fill();
    });
  }

  function renderPlane(rx, ry, cx, cy, scale, fov) {
    // Draw subtle 3D coordinate axes
    const axes = [
      { a: { x: -1.35, y: 0, z: 0 }, b: { x: 1.35, y: 0, z: 0 }, lbl: "Credit Score" },
      { a: { x: 0, y: -1.15, z: 0 }, b: { x: 0, y: 1.15, z: 0 }, lbl: "Default Log-Odds" },
      { a: { x: 0, y: 0, z: -1.35 }, b: { x: 0, y: 0, z: 1.35 }, lbl: "Interest Rate" },
    ];
    axes.forEach((ax) => {
      const p1 = project(rotPoint(ax.a, rx, ry), fov, cx, cy, scale);
      const p2 = project(rotPoint(ax.b, rx, ry), fov, cx, cy, scale);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.strokeStyle = rgba(pal.muted, 0.3);
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = "500 10px 'JetBrains Mono', monospace";
      ctx.fillStyle = rgba(pal.muted, 0.85);
      ctx.fillText(ax.lbl, p2.sx + 6, p2.sy + 3);
    });

    // Separate points behind vs in front of plane for authentic 3D depth
    const projected = cloudPts.map((pt) => {
      const planeY = 0.28 * pt.x - 0.22 * pt.z;
      const behind = pt.y > planeY;
      const rp = rotPoint(pt, rx, ry);
      const pr = project(rp, fov, cx, cy, scale);
      return { ...pr, kind: pt.kind, size: pt.size, behind };
    }).sort((a, b) => b.z - a.z);

    function drawPoint(p) {
      const alpha = Math.max(0.28, Math.min(0.95, 0.72 - p.z * 0.26));
      const color = pal[p.kind] || pal.ink;
      const r = Math.max(1.8, p.size * p.f);
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
      ctx.fillStyle = rgba(color, alpha);
      ctx.fill();
    }

    // Draw back points
    projected.filter((p) => p.z >= 0).forEach(drawPoint);

    // Draw translucent tilted decision hyperplane grid
    const gridN = 6;
    const ext = 1.28;
    const corners = [
      { x: -ext, z: -ext },
      { x: ext, z: -ext },
      { x: ext, z: ext },
      { x: -ext, z: ext },
    ].map((c) => {
      const y = 0.28 * c.x - 0.22 * c.z;
      return project(rotPoint({ x: c.x, y, z: c.z }, rx, ry), fov, cx, cy, scale);
    });

    ctx.beginPath();
    corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.sx, c.sy) : ctx.lineTo(c.sx, c.sy)));
    ctx.closePath();
    ctx.fillStyle = pal.planeFill;
    ctx.fill();
    ctx.strokeStyle = pal.planeStroke;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.strokeStyle = rgba(pal.brand, 0.22);
    ctx.lineWidth = 0.8;
    for (let i = 1; i < gridN; i++) {
      const u = -ext + (i / gridN) * (ext * 2);
      const p1 = project(rotPoint({ x: u, y: 0.28 * u - 0.22 * -ext, z: -ext }, rx, ry), fov, cx, cy, scale);
      const p2 = project(rotPoint({ x: u, y: 0.28 * u - 0.22 * ext, z: ext }, rx, ry), fov, cx, cy, scale);
      ctx.beginPath(); ctx.moveTo(p1.sx, p1.sy); ctx.lineTo(p2.sx, p2.sy); ctx.stroke();

      const p3 = project(rotPoint({ x: -ext, y: 0.28 * -ext - 0.22 * u, z: u }, rx, ry), fov, cx, cy, scale);
      const p4 = project(rotPoint({ x: ext, y: 0.28 * ext - 0.22 * u, z: u }, rx, ry), fov, cx, cy, scale);
      ctx.beginPath(); ctx.moveTo(p3.sx, p3.sy); ctx.lineTo(p4.sx, p4.sy); ctx.stroke();
    }

    // Draw front points
    projected.filter((p) => p.z < 0).forEach(drawPoint);
  }

  function renderLayers(rx, ry, cx, cy, scale, fov) {
    const halfW = 1.12;
    const halfD = 0.72;
    const clampRx = Math.max(-0.55, Math.min(0.65, rx));

    // Draw signal conduits between planes
    conduitPairs.forEach((c) => {
      const p1 = project(rotPoint({ x: c.x, y: c.fromY, z: c.z }, clampRx, ry), fov, cx, cy, scale);
      const p2 = project(rotPoint({ x: c.x, y: c.toY, z: c.z }, clampRx, ry), fov, cx, cy, scale);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.strokeStyle = rgba(pal.brand, 0.22);
      ctx.lineWidth = 0.9;
      ctx.stroke();

      if (!prefersReduced) {
        c.t = (c.t + c.speed) % 1;
        const px = p1.sx + (p2.sx - p1.sx) * c.t;
        const py = p1.sy + (p2.sy - p1.sy) * c.t;
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = rgba(pal.brand, 0.9);
        ctx.fill();
      }
    });

    // Sort layers back-to-front by center Z
    const layersSorted = pipelineLayers
      .map((l) => ({ ...l, center: rotPoint({ x: 0, y: l.y, z: 0 }, clampRx, ry) }))
      .sort((a, b) => b.center.z - a.center.z);

    layersSorted.forEach((layer) => {
      const corners = [
        { x: -halfW, y: layer.y, z: -halfD },
        { x: halfW, y: layer.y, z: -halfD },
        { x: halfW, y: layer.y, z: halfD },
        { x: -halfW, y: layer.y, z: halfD },
      ].map((c) => project(rotPoint(c, clampRx, ry), fov, cx, cy, scale));

      ctx.beginPath();
      corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.sx, c.sy) : ctx.lineTo(c.sx, c.sy)));
      ctx.closePath();
      ctx.fillStyle = pal.layerFill;
      ctx.fill();
      ctx.strokeStyle = layer.kind === "brand" ? rgba(pal.brand, 0.6) : layer.kind === "low" ? rgba(pal.low, 0.6) : pal.layerStroke;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Label at projected layer center
      const mid = project(layer.center, fov, cx, cy, scale);
      ctx.textAlign = "center";
      ctx.font = "700 11px 'JetBrains Mono', monospace";
      ctx.fillStyle = rgba(pal.ink, 0.92);
      ctx.fillText(layer.label, mid.sx, mid.sy - 2);
      ctx.font = "500 9.5px 'Inter', sans-serif";
      ctx.fillStyle = rgba(pal.muted, 0.9);
      ctx.fillText(layer.sub, mid.sx, mid.sy + 12);
      ctx.textAlign = "left";
    });
  }

  function updateAnchors(rx, ry, cx, cy, scale, fov) {
    anchorPoints.forEach((ap) => {
      if (!ap.el) return;
      if (mode !== "core") {
        ap.el.style.opacity = "0";
        ap.el.style.pointerEvents = "none";
        return;
      }
      const pr = project(rotPoint(ap, rx, ry), fov, cx, cy, scale);
      const tx = Math.max(-24, Math.min(24, (pr.sx - cx) * 0.14));
      const ty = Math.max(-18, Math.min(18, (pr.sy - cy) * 0.14));
      ap.el.style.opacity = "1";
      ap.el.style.pointerEvents = "";
      ap.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
    });
  }

  function drawFrame() {
    ctx.clearRect(0, 0, width, height);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const scale = Math.min(width, height) * 0.34;
    const fov = 4.6;

    const effRx = rotX + targetTiltX * 0.25;
    const effRy = rotY + targetTiltY * 0.25;

    if (mode === "core") renderCore(effRx, effRy, cx, cy, scale, fov);
    else if (mode === "plane") renderPlane(effRx, effRy, cx, cy, scale * 0.92, fov);
    else renderLayers(effRx, effRy, cx, cy, scale * 0.96, fov);

    updateAnchors(effRx, effRy, cx, cy, scale, fov);
  }

  function loop() {
    tick++;
    if (!dragging) {
      rotY += velY;
      rotX += velX;
      // Gentle friction back toward calm idle spin
      const baseSpin = prefersReduced ? 0 : mode === "layers" ? 0.0022 : 0.003;
      velY += (baseSpin - velY) * 0.03;
      velX *= 0.94;
      rotX = Math.max(-0.9, Math.min(0.9, rotX));
    }
    drawFrame();
    if (!prefersReduced) rafId = requestAnimationFrame(loop);
  }

  // Pointer drag-to-orbit & parallax
  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    targetTiltY = nx * 0.5;
    targetTiltX = -ny * 0.4;

    if (dragging) {
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      rotY += dx * 0.008;
      rotX = Math.max(-1.05, Math.min(1.05, rotX + dy * 0.008));
      velY = dx * 0.0025;
      velX = dy * 0.0025;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      if (prefersReduced) drawFrame();
    }
  });

  function endDrag() {
    dragging = false;
    canvas.style.cursor = "grab";
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("pointerleave", () => {
    targetTiltX = 0;
    targetTiltY = 0;
    endDrag();
  });

  // 3D mode switcher
  document.querySelectorAll("[data-3d-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset["3dMode"];
      document.querySelectorAll("[data-3d-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      const caption = document.getElementById("stageCaption");
      if (caption) {
        caption.textContent =
          mode === "core"
            ? "Scoring Core — 64 borrower signal nodes & calibrated L2 decision center"
            : mode === "plane"
            ? "Decision Hyperplane — 3D separation of low-risk (green) vs. high-risk (red) borrowers"
            : "Pipeline Stack — 16 raw inputs → 24D transform → L2 log-odds → risk score";
      }
      if (prefersReduced) drawFrame();
    });
  });

  // Scroll-reveal animation for lower sections
  const reveals = document.querySelectorAll(".reveal");
  if (reveals.length && "IntersectionObserver" in window && !prefersReduced) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  // Boot
  window.addEventListener("resize", resize);
  resize();
  if (prefersReduced) drawFrame();
  else rafId = requestAnimationFrame(loop);

  window.addEventListener("beforeunload", () => {
    if (rafId) cancelAnimationFrame(rafId);
  });
})();
