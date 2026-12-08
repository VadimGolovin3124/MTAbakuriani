(() => {
  const { levels } = window.MONS_FOREST;
  const clearance = .09;
  const roomWaypoints = [
    [[2.55,3.65],[5.42,3.65],[5.42,2.65],[5.2,5.6]],
    [[2.45,3.8],[3.2,3.8],[5.42,3.8],[5.42,2.0],[5.17,1.66],[4.35,2.02],
      [5.25,4.13],[5.56,4.13],[5.72,4.13],[5.62,3.67]],
  ];
  const fixtures = [
    [[0,1.303,1,4.303],[1,3.303,2,4.303],[2.61,1.90,5.22,3.32]],
    [[0,2.303,1,3.303],[0,3.303,2,4.303],[0,0,1.21,2.203],
      [0,4.40,1.42,6.603],[6.23,.65,8.13,2.82],[6.51,4.4,8.2,6.603]],
  ];

  // Clip the segment to each obstacle's X and Z slabs in its local coordinates.
  function intersects(a, b, bounds) {
    let enter = 0;
    let leave = 1;
    for (let axis=0; axis<2; axis++) {
      const lo = bounds[axis]-clearance;
      const hi = bounds[axis+2]+clearance;
      const delta = b[axis]-a[axis];
      if (Math.abs(delta)<1e-6) {
        if (a[axis]<lo || a[axis]>hi) return false;
        continue;
      }
      const near = (lo-a[axis])/delta;
      const far = (hi-a[axis])/delta;
      enter = Math.max(enter, Math.min(near,far));
      leave = Math.min(leave, Math.max(near,far));
      if (leave<enter) return false;
    }
    return true;
  }

  const maps = levels.map(({ masonry, doors }, i) => {
    const points = [...roomWaypoints[i]];
    const leaves = [];
    for (const [x1,z1,x2,z2,kind,swing=.98] of doors) {
      if (kind !== 'room' && kind !== 'arch') continue;
      const width = Math.hypot(x2-x1,z2-z1);
      const ux = (x2-x1)/width, uz = (z2-z1)/width;
      // Favour the latch side of an open door. Route on both sides of its wall.
      for (const offset of [-.30,0,.30]) {
        for (const across of [-.42,0,.42]) {
          const along = width*(.5+offset);
          points.push([x1+along*ux-across*uz,z1+along*uz+across*ux]);
        }
      }
      if (kind === 'room') {
        // Same hinge and opening angle as the visible door leaf in model.js.
        const hx = x1 + .025*ux, hz = z1 + .025*uz;
        const angle = Math.atan2(uz,ux)+swing;
        const c = Math.cos(angle), s = Math.sin(angle);
        leaves.push({
          toLocal: ([x,z]) => [(x-hx)*c+(z-hz)*s, -(x-hx)*s+(z-hz)*c],
          bounds: [0,-.019,width-.065,.019],
        });
        for (const x of [width+.12,width+.26]) {
          for (const z of [-.20,0,.20]) points.push([hx+x*c-z*s,hz+x*s+z*c]);
        }
      }
    }
    const walls = [...masonry, ...fixtures[i]];
    const clear = (a,b) => !walls.some(wall => intersects(a,b,wall)) &&
      !leaves.some(leaf => intersects(leaf.toLocal(a),leaf.toLocal(b),leaf.bounds));
    return { points:points.filter(p=>clear(p,p)), clear, edges:null };
  });

  window.forestCameraRoute = (floor, start, end) => {
    const map = maps[floor-1];
    const { points, clear } = map;
    if (clear(start,end)) return [start,end];
    const edges = map.edges ??= points.map(a => points.flatMap((b,i) => a !== b && clear(a,b) ? [i+2] : []));
    const nodes = [start,end,...points];
    const distances = nodes.map(() => Infinity);
    const previous = nodes.map(() => -1);
    const unvisited = new Set(nodes.keys());
    distances[0] = 0;
    while (unvisited.size) {
      let current = -1;
      for (const i of unvisited) {
        if (current < 0 || distances[i] < distances[current]) current = i;
      }
      if (!Number.isFinite(distances[current])) return null;
      if (current === 1) break;
      unvisited.delete(current);
      const candidates = current === 0 ? unvisited : [1,...edges[current-2]];
      for (const i of candidates) {
        if (!unvisited.has(i)) continue;
        const a = nodes[current], b = nodes[i];
        const next = distances[current]+Math.hypot(b[0]-a[0],b[1]-a[1]);
        if (next < distances[i] && ((current > 1 && i > 1) || clear(a,b))) {
          distances[i] = next;
          previous[i] = current;
        }
      }
    }
    const path = [];
    for (let i=1; i>=0; i=previous[i]) path.unshift(nodes[i]);
    // Ease sharp corners only where each resulting segment still clears the wall.
    const rounded = [start];
    for (let i=1; i<path.length-1; i++) {
      const p = path[i];
      const toward = (q) => {
        const distance = Math.hypot(q[0]-p[0],q[1]-p[1]);
        const t = Math.min(.25,.28/distance);
        return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
      };
      const before = toward(path[i-1]), after = toward(path[i+1]);
      const curve = [before, [.25*before[0]+.5*p[0]+.25*after[0], .25*before[1]+.5*p[1]+.25*after[1]], after];
      const candidate = [rounded.at(-1),...curve,path[i+1]];
      if (candidate.slice(1).every((point,j)=>clear(candidate[j],point))) rounded.push(...curve);
      else rounded.push(p);
    }
    rounded.push(end);
    return rounded;
  };
})();
