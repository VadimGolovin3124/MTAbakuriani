/* Plan coordinates are metres from the inner northwest corner of the MONS drawings. */
window.createForestFloors = function createForestFloors() {
  const T = window.THREE;
  const plan = window.MONS_FOREST;
  const groups = [new T.Group(), new T.Group()];
  const levels = groups.map(root => {
    const masonry = new T.Group(), openings = new T.Group(), ceiling = new T.Group(), curtains = new T.Group();
    root.add(masonry, openings, ceiling, curtains);
    return { root, masonry, openings, ceiling, curtains };
  });
  const make = (color, roughness = .78) => new T.MeshStandardMaterial({ color, roughness });
  const mat = {
    wall: make(0xeee8da), trim: make(0x353d37), stone: make(0xb4a28b), floor: make(0xc39e70),
    tile: make(0xd9d8c9), wood: make(0xa47b50), lightWood: make(0xd5b286), dark: make(0x3e403a),
    sofa: make(0xd8cdb4), linen: make(0xf1ecda), pillow: make(0xf8f5e6), green: make(0x6c7b64),
    white: make(0xfcfbec, .43), black: make(0x282d2a, .55), metal: make(0x8a928b, .35),
    drape: make(0xd6c7ac), shade: make(0x8a6744), plaster: make(0xe8dfcb),
    flame: new T.MeshBasicMaterial({ color: 0xed9a50 }),
    glass: new T.MeshStandardMaterial({ color: 0xa5c1bd, transparent: true, opacity: .30, depthWrite: false, roughness: .25 }),
  };
  function plankMap() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ded1ba';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      ctx.fillStyle = ['#ceb897','#d8c4a5','#e2d0b7','#c9b391'][row % 4];
      ctx.fillRect(0, y + 1, 256, 31);
      ctx.fillStyle = '#81746333';
      ctx.fillRect(0, y, 256, 1);
      ctx.fillRect((row * 97) % 256, y, 1, 32);
      for (let grain = 0; grain < 12; grain++) {
        ctx.strokeStyle = grain % 2 ? '#6a5e481c' : '#fff7e52c';
        ctx.beginPath();
        ctx.moveTo(0, y + 2 + grain * 2.3);
        ctx.bezierCurveTo(92, y + grain * 2.3, 126, y + grain * 2.3 + grain % 5, 256, y + 3 + grain * 2.3);
        ctx.stroke();
      }
    }
    const texture = new T.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.encoding = T.sRGBEncoding;
    texture.anisotropy = 4;
    return texture;
  }
  const planks = plankMap();
  function box(g, w, h, d, x, y, z, m) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = m !== mat.glass;
    mesh.receiveShadow = m !== mat.glass;
    g.add(mesh);
    return mesh;
  }
  function round(g, radius, height, x, y, z, m, depthScale = 1) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, height, 32), m);
    mesh.position.set(x, y, z);
    mesh.scale.z = depthScale;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  }
  function slab(g, x1, z1, x2, z2, tiled = false, raised = false) {
    const w = x2 - x1, d = z2 - z1;
    const top = tiled ? mat.tile : mat.floor.clone();
    if (!tiled) {
      top.map = planks.clone();
      top.map.repeat.set(w / 3, d / 1.6);
      top.map.offset.set(x1 / 3, z1 / 1.6);
      top.color.setHex(0xd5b489);
    }
    box(g, w, raised ? .012 : plan.slab, d, (x1+x2)/2, raised ? .009 : -plan.slab/2, (z1+z2)/2, [mat.wood,mat.wood,top,mat.wood,mat.wood,mat.wood]);
  }
  function masonry(g, x1, z1, x2, z2, height, exterior) {
    const wall = box(g, x2-x1, height, z2-z1, (x1+x2)/2, height/2, (z1+z2)/2, exterior ? mat.stone : mat.wall);
    wall.userData.fullHeight = height;
    return wall;
  }
  function windowRun(level, x1, x2, z, bottom, top, count, height) {
    const g = level.openings;
    const w = x2-x1;
    const x = (x1+x2)/2;
    const inside = z < 0 ? 1 : -1;
    box(g,w,bottom,.20,x,bottom/2,z,mat.stone);
    box(g,w,height-top,.20,x,(top+height)/2,z,mat.stone);
    box(g,w-.035,top-bottom-.035,.017,x,(bottom+top)/2,z,mat.glass);
    for (const y of [bottom,top]) box(g,w,.048,.071,x,y,z,mat.trim);
    for (let i=0; i<=count; i++) box(g,.035,top-bottom,.071,x1+i*w/count,(bottom+top)/2,z,mat.trim);
    box(level.curtains,w+.06,.024,.028,x,top+.09,z+inside*.16,mat.trim);
    const folds = Math.max(3,Math.round(Math.min(w*.22,.42)/.038));
    const curtainHeight = top - Math.max(.05,bottom-.04);
    for (let i=0;i<folds;i++) for (const side of [-1,1]) {
      const fold = round(level.curtains,.025,curtainHeight,x+side*(w*.46-i*.035),top+.06-curtainHeight/2,z+inside*(.17+i%2*.023),mat.drape,.7);
      fold.castShadow = false;
    }
  }
  function entry(level, height, x1,z1,x2,z2,kind,swing=.98) {
    const g = new T.Group();
    g.position.set((x1+x2)/2,0,(z1+z2)/2);
    g.rotation.y = -Math.atan2(z2-z1,x2-x1);
    level.openings.add(g);
    const width = Math.hypot(x2-x1,z2-z1);
    const exterior = kind === 'glazed' || kind === 'front';
    const depth = exterior ? .20 : .10;
    const top = kind === 'arch' ? 2.5 : kind === 'glazed' ? 2.26 : 2.10;
    if (kind === 'arch') {
      const spring = top - .24;
      const radius = (width*width/4+.24*.24)/(2*.24);
      const centre = top-radius;
      const theta = Math.asin(width/(2*radius));
      const outline = new T.Shape();
      for (let i=0;i<=24;i++) {
        const angle = -theta + i*theta/12;
        const x = radius*Math.sin(angle), y = centre+radius*Math.cos(angle);
        if (i === 0) outline.moveTo(x,spring);
        else outline.lineTo(x,y);
      }
      outline.lineTo(width/2,height);
      outline.lineTo(-width/2,height);
      outline.closePath();
      const arch = new T.Mesh(new T.ExtrudeGeometry(outline,{ depth, bevelEnabled:false }),mat.wall);
      arch.position.z = -depth/2;
      arch.castShadow = arch.receiveShadow = true;
      g.add(arch);
      return;
    }
    box(g,width,height-top,depth,0,(top+height)/2,0,exterior ? mat.stone : mat.wall);
    for (const side of [-1,1]) box(g,.04,top,.056,side*(width-.04)/2,top/2,0,exterior ? mat.trim : mat.wood);
    box(g,width,.045,.06,0,top-.023,0,exterior ? mat.trim : mat.wood);
    if (kind === 'glazed') {
      box(g,width-.05,top-.07,.019,0,top/2,0,mat.glass);
      box(g,width,.04,.07,0,.022,0,mat.trim);
      box(g,.052,.22,.05,width*.35,1,0,mat.trim);
      return;
    }
    const leaf = new T.Group();
    leaf.position.x = -width/2+.025;
    leaf.rotation.y = kind === 'front' ? -.90 : -swing;
    g.add(leaf);
    box(leaf,width-.065,top-.064,.038,(width-.065)/2,top/2,0,mat.lightWood);
    box(leaf,.12,.026,.075,width-.16,1,0,mat.dark);
  }
  function timber(g, start, end, size, material) {
    const a = new T.Vector3(...start), b = new T.Vector3(...end);
    const mid = a.clone().lerp(b,.5);
    const mesh = box(g,size,a.distanceTo(b),size,mid.x,mid.y,mid.z,material);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
  }
  function stair(ground) {
    const z = 3.303, w = 1;
    const treads = [];
    for (let i=0;i<8;i++) {
      const a=z-2+i*.25;
      treads.push([[0,a],[w,a],[w,a+.25],[0,a+.25]]);
    }
    treads.push([[1,z],[0,z],[0,z+.50]], [[1,z],[0,z+.50],[0,z+1],[.5,z+1]], [[1,z],[.5,z+1],[1,z+1]]);
    for (let i=0;i<4;i++) {
      const x=1+i*.25;
      treads.push([[x,z],[x+.25,z],[x+.25,z+1],[x,z+1]]);
    }
    treads.forEach((polygon,i) => {
      const shape = new T.Shape(polygon.map(([x,z]) => new T.Vector2(x,-z)));
      const step = new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.05,bevelEnabled:false}),mat.wood);
      step.rotation.x = -Math.PI/2;
      step.position.y = (i+1)*.2-.05;
      step.castShadow=step.receiveShadow=true;
      ground.add(step);
    });
    timber(ground,[.08,.11,1.303],[.08,1.55,3.303],.105,mat.dark);
    timber(ground,[.88,.11,1.303],[.88,1.55,3.303],.09,mat.dark);
    timber(ground,[.57,1.65,4.13],[1.99,2.92,4.13],.09,mat.dark);
    timber(ground,[.94,1.14,1.34],[.94,2.47,2.99],.044,mat.wood);
    for (let i=0;i<8;i++) {
      const z=1.34+i*.235, height=.2+i*.19;
      timber(ground,[.94,height,z],[.94,height+.92,z],.023,mat.trim);
    }
  }
  function plant(g,x,z) {
    round(g,.17,.23,x,.12,z,mat.stone);
    const leaves = new T.Mesh(new T.IcosahedronGeometry(.29, 1), mat.green);
    leaves.scale.set(.87,1.35,.9);
    leaves.position.set(x,.47,z);
    leaves.castShadow = true;
    g.add(leaves);
  }
  function bed(g,x,z,w,d,rot=0,raised=0,cover=mat.green) {
    const set = new T.Group();
    set.position.set(x,raised,z); set.rotation.y = rot; g.add(set);
    box(set,w,.24,d,0,.16,0,mat.lightWood);
    box(set,w-.07,.18,d-.07,0,.34,0,mat.linen);
    box(set,w,.74,.11,0,.39,-d/2,mat.wood);
    box(set,w-.10,.065,d*.60,0,.45,d*.14,cover);
    for (const offset of w > 1.4 ? [-w*.23,w*.23] : [0]) {
      box(set,w > 1.4 ? .40 : .54,.105,.34,offset,.49,-d*.32,mat.pillow);
    }
  }
  function raisedBed(g,x,z,w,d,raised,style) {
    bed(g,x,z,w,d,0,raised,style === 'loft' ? mat.sofa : mat.green);
    for (const px of [x-w*.47,x+w*.47]) for (const pz of [z-d*.46,z+d*.46]) {
      box(g,.058,raised+.43,.058,px,(raised+.43)/2,pz,mat.wood);
    }
    box(g,.056,.27,d-.10,x+w*.48,raised+.43,z,mat.wood);
    box(g,w-.05,.23,.06,x,raised+.41,z+d*.48,mat.wood);
    if (style === 'loft') {
      box(g,w-.14,.048,.49,x,.74,z-.38,mat.lightWood);
      box(g,.32,.71,.45,x-w*.31,.35,z-.38,mat.wood);
      box(g,.43,.29,.054,x,.91,z-.58,mat.dark);
      round(g,.21,.42,x,.23,z+.13,mat.sofa);
    }
    if (style === 'built') {
      for (let i=0;i<5;i++) box(g,.43,.27*(i+1),.255,x-w/2-.225,.135*(i+1),z-.47+i*.255,mat.lightWood);
    } else {
      for (const pz of [z+.13,z+.47]) timber(g,[x+w*.49,0,pz],[x+w*.49,.32+raised,pz],.043,mat.wood);
      for (let i=1;i<=Math.ceil(raised/.24);i++) box(g,.06,.039,.34,x+w*.49,i*.24,z+.30,mat.lightWood);
    }
  }
  function vanity(g,x,z,w) {
    box(g,w,.79,.47,x,.40,z,mat.wood);
    box(g,w+.04,.055,.51,x,.83,z,mat.white);
    box(g,w*.53,.025,.30,x,.864,z,mat.tile);
    round(g,.024,.17,x,.94,z-.16,mat.metal);
  }
  function toilet(g,x,z) {
    box(g,.38,.68,.23,x,.34,z-.24,mat.white);
    round(g,.19,.32,x,.23,z+.05,mat.white,1.25);
    round(g,.135,.02,x,.40,z+.05,mat.tile,1.25);
  }

  const ground = groups[0], upper = groups[1];
  const [west,north,east,south] = plan.bounds;
  const platforms = [[west,north,east,2.303],[west,2.303,0,4.303],[1,2.303,east,3.303],[2,3.303,east,4.303],[west,4.303,east,south]];
  slab(ground,west,north,east,south);
  slab(ground,4.24,4.38,8.2,6.6,true,true);
  platforms.forEach(rect => slab(upper,...rect));
  levels.forEach((level,i) => {
    const data = plan.levels[i];
    data.masonry.forEach(([x1,z1,x2,z2,kind]) => masonry(level.masonry,x1,z1,x2,z2,data.height,kind==='outer'));
    data.windows.forEach(args => windowRun(level,...args,data.height));
    data.doors.forEach(args => entry(level,data.height,...args));
    const panels = i === 0 ? platforms : [plan.bounds];
    for (const [x1,z1,x2,z2] of panels) {
      box(level.ceiling,x2-x1,.055,z2-z1,(x1+x2)/2,data.height+.0275,(z1+z2)/2,mat.plaster);
    }
  });
  for (const x of [1.4,2.35,3.3,4.35,5.4,6.35,7.3]) {
    const end = x < 2 ? 3.303 : 4.303;
    box(levels[0].ceiling,.15,.17,end,x,2.815,end/2,mat.lightWood);
  }
  const stairwell = new T.Group();
  ground.add(stairwell);
  stair(stairwell);
  const stairsContext = stairwell.clone();
  stairsContext.position.y = -plan.rise;
  upper.add(stairsContext);

  box(ground,1.608,.17,.101,4.104,.085,.5995,mat.stone);
  for (const x of [3.602,4.600]) box(ground,.10,.98,.549,x,.49,.2745,mat.stone);
  box(ground,1.098,.96,.086,4.10,.48,.506,mat.stone);
  box(ground,.76,.45,.016,4.10,.47,.556,mat.black);
  box(ground,.40,.075,.014,4.10,.37,.568,mat.flame);
  box(ground,1.24,.065,.126,4.10,1.016,.518,mat.wood);

  box(ground,2.56,.29,.84,3.91,.22,2.92,mat.sofa);
  box(ground,2.56,.55,.14,3.91,.60,3.25,mat.sofa);
  box(ground,.81,.30,1.46,3.02,.23,2.63,mat.sofa);
  box(ground,.14,.34,.82,5.15,.48,2.92,mat.sofa);
  for (let i=0;i<3;i++) box(ground,.73,.09,.56,3.06+i*.80,.40,2.91,mat.linen);
  box(ground,.83,.38,.77,2.30,.20,1.44,mat.green);
  box(ground,.83,.37,.14,2.30,.54,1.10,mat.green);
  box(ground,2.62,.016,1.97,3.80,.013,2.39,mat.linen);
  round(ground,.47,.06,4.11,.47,1.73,mat.lightWood,.88);
  round(ground,.24,.43,4.11,.23,1.73,mat.wood);
  round(ground,.50,.076,6.28,.77,2.15,mat.wood,2.04);
  for (const [x,z] of [[6.28,.91],[6.28,3.38],[5.63,1.73],[5.63,2.52],[6.93,1.73],[6.93,2.52]]) {
    round(ground,.20,.08,x,.42,z,mat.lightWood);
    round(ground,.12,.40,x,.20,z,mat.wood);
  }
  for (let i=0;i<6;i++) box(ground,.52,.87,.60,7.87,.435,.57+i*.61,mat.lightWood);
  box(ground,.62,.048,3.70,7.86,.91,2.09,mat.stone);
  box(ground,.40,.021,.48,7.85,.945,1.17,mat.black);
  for (const x of [7.74,7.96]) for (const z of [1.05,1.27]) round(ground,.077,.013,x,.96,z,mat.dark);
  box(ground,.37,.023,.42,7.85,.944,2.73,mat.metal);
  for (let i=0;i<6;i++) box(ground,.53,.9,.53,.37+i*.61,.45,4.63,mat.lightWood);
  for (const z of [5.28,5.95]) {
    box(ground,.57,.79,.59,.32,.40,z,mat.white);
    const door = round(ground,.19,.025,.62,.41,z,mat.dark);
    door.rotation.z = Math.PI/2;
  }
  vanity(ground,6.98,4.60,1.63);
  toilet(ground,7.60,6.05);
  plant(ground,.42,.55);
  plant(ground,6.24,6.15);

  // Furniture footprints follow the separate second-floor furniture concept.
  raisedBed(upper,.61,1.1015,1.20,2.203,1.46,'loft');
  bed(upper,.71,5.5015,1.40,2.203,Math.PI);
  raisedBed(upper,.53,5.5015,1,2.203,1.30,'bunk');
  bed(upper,7.18,1.74,1.90,2.10,Math.PI,0,mat.sofa);
  raisedBed(upper,7.59,5.503,1.206,2.196,1.32,'built');
  box(upper,1.12,.35,.60,7.59,.28,5.74,mat.lightWood);
  box(upper,1.07,.16,.56,7.59,.48,5.74,mat.sofa);
  box(upper,.66,.73,.42,1.70,.39,4.68,mat.lightWood);
  box(upper,1.14,.48,.043,7.15,1.46,.19,mat.black);
  slab(upper,3.20,1.415,4.79,3.203,true,true);
  slab(upper,3.40,.02,4.79,1.415,true,true);
  slab(upper,6.023,2.907,8.20,4.303,true,true);
  box(upper,1.34,.52,.70,4.06,.26,.72,mat.white);
  box(upper,1.14,.026,.51,4.06,.531,.72,mat.tile);
  toilet(upper,3.53,2.05);
  vanity(upper,3.98,3.01,1.30);
  vanity(upper,6.42,3.18,.59);
  toilet(upper,7.18,3.29);
  box(upper,.80,.085,1.22,7.76,.047,3.62,mat.white);
  box(upper,.037,1.04,1.22,7.36,.56,3.62,mat.glass);
  plant(upper,2.28,6.27);
  return { levels, stairsContext };
};
