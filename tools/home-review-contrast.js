// Browser evidence: measure actual visible text against composited CSS surfaces.
// Gradients and raster illustration contrast still need the visual review.
export function reviewTextContrast(root=document.body) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = color => {
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  };
  const over = (front, back) => front.slice(0, 3).map((v, i) => v * front[3] / 255 + back[i] * (1 - front[3] / 255));
  const luminance = rgb => rgb.slice(0, 3).map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const checks = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode, e = node.parentElement, text = node.textContent.trim();
    if (!text || root===document.body&&!e.closest('#home-wrap,.topbar,#tabbar,#more') || e.closest('.sr-only,[aria-hidden="true"],.bx-leaving,[disabled]')) continue;
    const ancestors = [];
    for (let a = e; a; a = a.parentElement) ancestors.push(a);
    if (ancestors.some(a => { const s = getComputedStyle(a); return s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < .1 || s.clipPath === 'inset(50%)'; })) continue;
    const range = document.createRange(); range.selectNode(node);
    const r = range.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom <= 0 || r.top >= innerHeight) continue;
    // Scroll boxes can place a row inside the document viewport while clipping
    // it outside their own visible area. Lazy row styles are not painted there.
    if (e.checkVisibility && !e.checkVisibility({ contentVisibilityAuto:true })) continue;
    if (ancestors.some(a => {
      const s=getComputedStyle(a),b=a.getBoundingClientRect();
      const clipY=['auto','scroll','hidden','clip'].includes(s.overflowY);
      const clipX=['auto','scroll','hidden','clip'].includes(s.overflowX);
      return clipY&&(r.bottom<=b.top||r.top>=b.bottom)||clipX&&(r.right<=b.left||r.left>=b.right);
    })) continue;
    let bg = [255, 255, 255];
    for (const a of ancestors.reverse()) {
      bg = over(rgba(getComputedStyle(a).backgroundColor), bg);
      // Shared tab surfaces are siblings behind the ink. Only count a marker
      // when its current painted bounds actually cover this text's center.
      const marker=a.querySelector(':scope>.dfl-selection-rail,:scope>.clubhouse-tab-indicator');
      if(marker){
        const b=marker.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
        if(cx>=b.left&&cx<=b.right&&cy>=b.top&&cy<=b.bottom)bg=over(rgba(getComputedStyle(marker).backgroundColor),bg);
      }
      // The Scores selector paints its moving pill behind the button, on the
      // parent's pseudo-element. Count that surface only where it covers ink.
      if(a.matches('.nfl-scores-segments')&&e.closest('button[aria-pressed="true"]')){
        const p=getComputedStyle(a,'::before'),b=a.getBoundingClientRect();
        const matrix=new DOMMatrixReadOnly(p.transform==='none'?undefined:p.transform);
        const x=b.left+parseFloat(p.left)+matrix.m41,y=b.top+parseFloat(p.top)+matrix.m42;
        const cx=r.left+r.width/2,cy=r.top+r.height/2;
        if(p.content!=='none'&&cx>=x&&cx<=x+parseFloat(p.width)&&cy>=y&&cy<=y+parseFloat(p.height))bg=over(rgba(p.backgroundColor),bg);
      }
    }
    const style = getComputedStyle(e), fg = over(rgba(style.color), bg);
    const l1 = luminance(fg), l2 = luminance(bg), ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
    const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
    checks.push({ text: text.slice(0, 90), class: e.className, color: style.color, background: bg.map(Math.round), ratio: Number(ratio.toFixed(2)), required: large ? 3 : 4.5 });
  }
  return { checked: checks.length, minimum: Math.min(...checks.map(c => c.ratio)), failures: checks.filter(c => c.ratio + .01 < c.required), checks };
}
