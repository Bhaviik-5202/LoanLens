function lineChart(el, points, width = 620, height = 235) {
  if (!el || !Array.isArray(points) || points.length === 0) return;
  const padL = 32;
  const padR = 14;
  const padT = 16;
  const padB = 30;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const max = Math.max(...points.map((p) => p.count), 1);
  const step = points.length > 1 ? innerW / (points.length - 1) : 0;

  const toXY = (p, i) => [
    padL + i * step,
    padT + innerH - (p.count / max) * innerH,
  ];

  const pts = points.map(toXY);
  const linePath = pts.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(" ");
  const areaPath = `${linePath} L${padL + innerW},${padT + innerH} L${padL},${padT + innerH} Z`;

  let gridSvg = "";
  for (let i = 0; i <= 3; i++) {
    const y = padT + (innerH / 3) * i;
    const val = Math.round(max - (max / 3) * i);
    gridSvg += `<line x1="${padL}" y1="${y}" x2="${padL + innerW}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1"/>
      <text x="${padL - 8}" y="${y + 3}" text-anchor="end" font-size="10" fill="var(--chart-tick)" font-family="var(--font-mono)">${val}</text>`;
  }

  let dotsSvg = "";
  let labelsSvg = "";
  points.forEach((p, i) => {
    const [x, y] = pts[i];
    dotsSvg += `<circle cx="${x}" cy="${y}" r="2.8" fill="var(--surface)" stroke="var(--brand)" stroke-width="1.8"><title>${p.date}: ${p.count}</title></circle>`;
    if (i % 2 === 0 || i === points.length - 1) {
      labelsSvg += `<text x="${x}" y="${height - 8}" font-size="10" fill="var(--chart-tick)" text-anchor="middle" font-family="var(--font-mono)">${p.date}</text>`;
    }
  });

  el.innerHTML = `<svg width="100%" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Assessment trend">
    <defs>
      <linearGradient id="llTrendGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--brand)" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="var(--brand)" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${gridSvg}
    <path d="${areaPath}" fill="url(#llTrendGrad)"/>
    <path d="${linePath}" fill="none" stroke="var(--brand)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${dotsSvg}
    ${labelsSvg}
  </svg>`;
}
