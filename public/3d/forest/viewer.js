(() => {
  const params = new URLSearchParams(location.search);
  const byId = id => document.getElementById(id);
  const textTable = window.MTA3D_TEXT;
  const plan = window.MONS_FOREST;
  const T = window.THREE;
  const poster = params.has('poster');
  const smallView = matchMedia('(max-width:760px), (max-height:480px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const titles = {
    ru: { home:'Дом «Лес»', modes:'Режимы просмотра', ground:'Первый этаж', upper:'Второй этаж', dining:'Кухня и столовая', living:'Гостиная с камином', utility:'Постирочная', wc:'Санузел внизу', loft:'Кровать-чердак и стол', bunk:'Комната с двухъярусной кроватью', mainBed:'Спальня с двуспальной кроватью', builtBed:'Комната со встроенной кроватью', bath:'Ванная', shower:'Душевая' },
    en: { home:'Forest house', modes:'Viewing modes', ground:'Ground floor', upper:'Upper floor', dining:'Kitchen & dining', living:'Living room & fireplace', utility:'Laundry room', wc:'Downstairs WC', loft:'Loft bed & desk', bunk:'Bunk bedroom', mainBed:'Double bedroom', builtBed:'Built-in bed room', bath:'Bathroom', shower:'Shower room' },
    ka: { home:'ტყის სახლი', modes:'ხედის რეჟიმები', ground:'პირველი სართული', upper:'მეორე სართული', dining:'სამზარეულო და სასადილო', living:'მისაღები და ბუხარი', utility:'სამრეცხაო', wc:'პირველი სართულის ტუალეტი', loft:'მაღალი საწოლი და მაგიდა', bunk:'ორსართულიანი საწოლის ოთახი', mainBed:'ორადგილიანი საძინებელი', builtBed:'ჩაშენებული საწოლის ოთახი', bath:'სააბაზანო', shower:'საშხაპე' },
  };
  const rooms = [
    { id:'living', level:1, target:[3.8, .75, 1.70], eye:[5.10, 1.60, 3.55] },
    { id:'dining', level:1, target:[7.32, .93, 2.08], eye:[5.42, 1.60, 2.74] },
    { id:'stairs', level:1, target:[.63, 1.56, 2.71], eye:[2.55, 1.62, 3.62] },
    { id:'entry', level:1, target:[5.28, 1.25, 4.34], eye:[4.98, 1.58, 6.20] },
    { id:'utility', level:1, target:[.42, .94, 5.29], eye:[3.73, 1.53, 5.63] },
    { id:'wc', level:1, target:[7.47, .93, 6], eye:[6.42, 1.57, 5.34] },
    { id:'loft', level:2, target:[.63, 1.32, 1.03], eye:[2.52, 1.57, 2.53] },
    { id:'mainBed', level:2, target:[7.19, .75, 1.76], eye:[5.63, 1.57, 2.51] },
    { id:'bunk', level:2, target:[.66, 1.16, 5.47], eye:[2.26, 1.59, 5.95] },
    { id:'builtBed', level:2, target:[7.58, 1.14, 5.48], eye:[5.81, 1.57, 4.89] },
    { id:'bath', level:2, target:[4.09, .86, .81], eye:[4.55, 1.57, 2.63] },
    { id:'shower', level:2, target:[7.77, .92, 3.66], eye:[6.36, 1.55, 3.90] },
  ];
  const roomButtons = byId('roomButtons');
  const roomList = roomButtons.closest('.room-list');
  const settingsButton = byId('settings');
  const view = byId('view');
  const labels = byId('labels');
  const heightInput = byId('wallheight');
  const floorButtons = [...document.querySelectorAll('[data-floor]')];
  const modeButtons = [...document.querySelectorAll('.modes button')];
  const localeFrom = value => Object.hasOwn(titles,value) ? value : 'ru';
  let locale = localeFrom(params.get('lang'));
  let text;
  let floor = 0;
  let mode = 'doll';
  let selected = null;
  let hostActive = true;
  let failed = false;
  let frame = 0;
  let tween = null;
  let lastFrame = 0;
  let cachedAspect = 0;
  let viewCamera;
  let orbit;
  let renderer;
  const checked = id => byId(id).checked;

  function updateLanguage(next) {
    locale = localeFrom(next);
    text = { ...textTable[locale], ...titles[locale] };
    document.documentElement.lang = locale;
    document.title = `Mta · ${text.home}`;
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = text[el.dataset.i18n] ?? '';
    for (const el of document.querySelectorAll('[data-i18n-aria]')) {
      const value = text[el.dataset.i18nAria] ?? '';
      el.setAttribute('aria-label',value);
      if (el.tagName === 'BUTTON') el.title = value;
    }
    if (renderer) {
      renderer.domElement.setAttribute('aria-label',text.canvasLabel);
      reflect();
    }
  }
  updateLanguage(locale);
  if (poster) document.body.classList.add('poster');

  function fallback(label, retry = false) {
    failed = true;
    cancelAnimationFrame(frame);
    const loading = byId('loading');
    loading.classList.add('error');
    const message = document.createElement('span');
    message.textContent = text[label];
    loading.replaceChildren(message);
    if (retry) {
      const button = document.createElement('button');
      button.className = 'retry';
      button.textContent = text.retry;
      button.onclick = () => location.reload();
      loading.append(button);
    }
  }
  try {
    renderer = new T.WebGLRenderer({ antialias:true, alpha:poster, powerPreference:'low-power', preserveDrawingBuffer:poster });
  } catch {
    fallback('webgl');
    document.addEventListener('keydown',event => {
      if (event.key === 'Escape') parent.postMessage({ type:'mta3d:close' },location.origin);
    });
    return;
  }

  const scene = new T.Scene();
  scene.background = poster ? null : new T.Color(0xeae7df);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, smallView.matches ? 1.35 : 1.75));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const key = new T.DirectionalLight(0xffebcf,1.23);
  key.position.set(-7,17,-5);
  key.target.position.set(6,0,3);
  key.castShadow = true;
  key.shadow.mapSize.set(smallView.matches ? 768 : 1024,smallView.matches ? 768 : 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -17;
  key.shadow.camera.right = key.shadow.camera.top = 17;
  key.shadow.camera.far = 55;
  key.shadow.normalBias = .027;
  scene.add(key,key.target,new T.HemisphereLight(0xfff9ea,0xb6b19f,.82));
  const fill = new T.DirectionalLight(0xd9e9ff,.25);
  fill.position.set(7,8,10);
  scene.add(fill);
  const groundMaterial = poster ? new T.ShadowMaterial({opacity:.22}) : new T.MeshStandardMaterial({ color:0xe3e0d3, roughness:1 });
  const ground = new T.Mesh(new T.PlaneGeometry(220,220),groundMaterial);
  ground.rotation.x = -Math.PI/2;
  ground.position.y = -.211;
  ground.receiveShadow = true;
  scene.add(ground);

  const perspective = new T.PerspectiveCamera(36,1,.055,140);
  const ortho = new T.OrthographicCamera(-10,10,10,-10,.1,140);
  const { levels, stairsContext } = window.createForestFloors();
  for (const level of levels) {
    level.plane = new T.Plane(new T.Vector3(0,-1,0),.9);
    const copies = new Map();
    level.openings.traverse(mesh => {
      if (!mesh.isMesh) return;
      const material = mesh.material;
      if (!copies.has(material)) {
        const instance = material.clone();
        instance.clippingPlanes = [level.plane];
        instance.clipShadows = true;
        copies.set(material,instance);
      }
      mesh.material = copies.get(material);
    });
    scene.add(level.root);
  }
  for (const room of rooms) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.room = room.id;
    button.onclick = () => selectRoom(room);
    roomButtons.append(button);
    room.button = button;
    const label = document.createElement('span');
    label.className = 'label';
    labels.append(label);
    room.label = label;
  }
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',text.canvasLabel);
  view.append(canvas);
  canvas.addEventListener('webglcontextlost',event => { event.preventDefault(); fallback('error',true); });
  canvas.addEventListener('pointerdown',() => { stopTravel(); canvas.focus({preventScroll:true}); });

  function requestRender() {
    if (!frame && !failed && hostActive && !document.hidden) frame = requestAnimationFrame(render);
  }
  function reflect() {
    floorButtons.forEach(button => mark(button,+button.dataset.floor === floor));
    modeButtons.forEach(button => mark(button,button.id === mode));
    for (const room of rooms) {
      room.button.textContent = text[room.id];
      room.label.textContent = text[room.id];
      room.button.hidden = floor !== 0 && floor !== room.level;
      mark(room.button,selected === room);
    }
    byId('roomTitle').textContent = selected ? text[selected.id] : floor === 0 ? text.home : text[floor === 1 ? 'ground' : 'upper'];
    byId('heightValue').textContent = `${Number(heightInput.value).toLocaleString(locale)} ${text.unit}`;
    if (selected) {
      const rail = roomList.getBoundingClientRect();
      const button = selected.button.getBoundingClientRect();
      const dx = Math.min(0,button.left-rail.left)+Math.max(0,button.right-rail.right);
      const dy = Math.min(0,button.top-rail.top)+Math.max(0,button.bottom-rail.bottom);
      if (dx || dy) roomList.scrollBy(dx,dy);
    }
  }
  function mark(button, active) {
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  }
  function updateGeometry() {
    const cut = checked('cut') && mode !== 'inside';
    const height = Number(heightInput.value);
    const separated = checked('separate');
    const portrait = view.clientHeight > view.clientWidth;
    byId('separate').disabled = floor !== 0;
    heightInput.disabled = !cut;
    byId('autospin').disabled = mode !== 'doll' || reducedMotion.matches;
    document.body.classList.toggle('inside-mode',mode === 'inside');
    document.body.dataset.mode = mode;
    document.body.dataset.floor = floor;
    stairsContext.visible = floor === 2 || (floor === 0 && separated);
    for (const [i,level] of levels.entries()) {
      level.root.visible = floor === 0 || floor === i+1;
      if (i === 0 || floor !== 0) level.root.position.set(0,0,0);
      else if (separated) level.root.position.set(portrait ? 0 : 9.72,0,portrait ? 7.84 : 0);
      else level.root.position.set(0,plan.rise,0);
      level.ceiling.visible = checked('ceiling');
      level.curtains.visible = checked('curtains');
      const clip = cut ? height : 10;
      level.plane.constant = level.root.position.y + clip + .001;
      for (const piece of level.masonry.children) {
        const full = piece.userData.fullHeight;
        const effective = Math.min(full,clip);
        piece.scale.y = effective/full;
        piece.position.y = effective/2;
      }
    }
    if (orbit) orbit.autoRotate = !byId('autospin').disabled && checked('autospin');
    reflect();
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  }
  function setCamera() {
    const next = mode === 'plan' ? ortho : perspective;
    if (next === viewCamera && orbit) return;
    orbit?.dispose();
    viewCamera = next;
    orbit = new T.OrbitControls(next,canvas);
    orbit.enableDamping = false;
    orbit.addEventListener('change',requestRender);
  }
  function configureOrbit() {
    const inside = mode === 'inside';
    orbit.enableRotate = mode !== 'plan';
    orbit.enablePan = !inside;
    orbit.enableZoom = !inside;
    orbit.autoRotate = mode === 'doll' && checked('autospin') && !reducedMotion.matches;
    orbit.autoRotateSpeed = .60;
    orbit.minDistance = inside ? .14 : 1.6;
    orbit.maxDistance = inside ? .14 : 89;
    orbit.maxPolarAngle = inside ? Math.PI-.05 : Math.PI*.49;
    orbit.mouseButtons.LEFT = mode === 'plan' ? T.MOUSE.PAN : T.MOUSE.ROTATE;
    orbit.touches.ONE = mode === 'plan' ? T.TOUCH.PAN : T.TOUCH.ROTATE;
    orbit.touches.TWO = inside ? T.TOUCH.DOLLY_ROTATE : T.TOUCH.DOLLY_PAN;
  }
  function resizeProjection() {
    const w = view.clientWidth, h = view.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    perspective.aspect = w/h;
    perspective.updateProjectionMatrix();
    cachedAspect = w/h;
  }
  function bounds() {
    const [west,north,east,south] = plan.bounds;
    const result = new T.Box3();
    for (const [i,level] of levels.entries()) {
      if (!level.root.visible) continue;
      const m = plan.levels[i];
      const height = checked('cut') ? Math.max(1.70,+heightInput.value) : m.height;
      const p = level.root.position;
      result.expandByPoint(new T.Vector3(west+p.x,p.y-plan.slab,north+p.z));
      result.expandByPoint(new T.Vector3(east+p.x,p.y+height,south+p.z));
    }
    return result;
  }
  function perspectiveDistance(box, target, direction) {
    const right = new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize();
    const up = new T.Vector3().crossVectors(direction,right).normalize();
    const halfV = Math.tan(T.MathUtils.degToRad(perspective.fov/2));
    const halfH = halfV*perspective.aspect;
    let distance = 1;
    for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z]) {
      const corner = new T.Vector3(x,y,z).sub(target);
      distance = Math.max(distance,corner.dot(direction) + Math.max(Math.abs(corner.dot(right))/halfH,Math.abs(corner.dot(up))/halfV));
    }
    return distance*1.13;
  }
  function locate(animate = false) {
    const box = bounds();
    let target = box.getCenter(new T.Vector3()), end;
    target.y = Math.max(.28,target.y * .76);
    if (mode === 'inside' && selected) {
      end = new T.Vector3(...selected.eye);
      target = end.clone().addScaledVector(new T.Vector3(...selected.target).sub(end).normalize(),.14);
      perspective.fov = 65;
      perspective.updateProjectionMatrix();
    } else if (mode === 'plan') {
      const size = box.getSize(new T.Vector3());
      const height = Math.max(size.z,size.x/Math.max(.2,cachedAspect))*1.15;
      ortho.left = -height*cachedAspect/2;
      ortho.right = height*cachedAspect/2;
      ortho.top = height/2;
      ortho.bottom = -height/2;
      ortho.zoom = 1;
      ortho.updateProjectionMatrix();
      end = target.clone().add(new T.Vector3(0,29,.0001));
    } else {
      perspective.fov = 36;
      perspective.updateProjectionMatrix();
      const direction = new T.Vector3(.34,1,.86).normalize();
      if (selected) target = new T.Vector3(...selected.target);
      const distance = selected ? (smallView.matches ? 8.2 : 6.6) : perspectiveDistance(box,target,direction);
      end = target.clone().addScaledVector(direction,distance);
    }
    configureOrbit();
    if (animate && !reducedMotion.matches && mode === 'doll') {
      tween = { kind:'doll', start:performance.now(), position:viewCamera.position.clone(), aim:orbit.target.clone(), target, end };
    } else {
      orbit.target.copy(target);
      viewCamera.position.copy(end);
      orbit.update();
    }
    requestRender();
  }
  function stopTravel() {
    tween = null;
    view.style.removeProperty('--scene-fade');
    view.removeAttribute('data-travel');
  }
  function setMode(next) {
    stopTravel();
    mode = next;
    if (mode === 'inside' && !selected) {
      selected = rooms.find(room => room.level === (floor || 1));
      floor = selected.level;
    }
    setCamera();
    updateGeometry();
    locate(false);
  }
  function showInsideRoom(room) {
    floor = room.level;
    selected = room;
    updateGeometry();
    locate();
  }
  const smooth = time => time*time*(3-2*time);
  function fadeToRoom(room) {
    if (tween?.kind === 'floor' && !tween.switched) {
      tween.room = room;
    } else {
      stopTravel();
      tween = { kind:'floor', start:performance.now(), room, switched:false };
      view.dataset.travel = 'floor';
    }
    requestRender();
  }
  function travelInside(room) {
    if (reducedMotion.matches) { stopTravel(); showInsideRoom(room); return; }
    if (floor !== room.level || (tween?.kind === 'floor' && !tween.switched)) { fadeToRoom(room); return; }
    const start = perspective.position.clone();
    const end = new T.Vector3(...room.eye);
    const route = window.forestCameraRoute(floor,[start.x,start.z],[end.x,end.z]);
    if (!route) { fadeToRoom(room); return; }
    stopTravel();
    selected = room;
    reflect();
    let distance = 0;
    const path = route.map(([x,z],i) => {
      if (i > 0) distance += Math.hypot(x-route[i-1][0],z-route[i-1][1]);
      return { x,z,distance };
    });
    const aim = new T.Matrix4().lookAt(end,new T.Vector3(...room.target),perspective.up);
    const orientation = new T.Quaternion().setFromRotationMatrix(aim);
    tween = {
      kind:'inside', start:performance.now(), duration:T.MathUtils.clamp(580+distance*155,580,1850),
      path,distance,startY:start.y,endY:end.y,from:perspective.quaternion.clone(),orientation,
    };
    view.dataset.travel = 'room';
    requestRender();
  }
  function selectRoom(room) {
    if (mode === 'inside') {
      travelInside(room);
      return;
    }
    selected = room;
    floor = room.level;
    if (mode === 'plan') {
      setMode('doll');
      return;
    }
    updateGeometry();
    locate(true);
  }
  function setFloor(next) {
    if (mode === 'inside' && next !== 0) {
      if (next !== floor || tween?.kind === 'floor') travelInside(rooms.find(room => room.level === next));
      return;
    }
    selected = null;
    floor = next;
    setMode(mode === 'inside' ? 'doll' : mode);
  }
  function zoom(factor) {
    if (mode === 'plan') {
      ortho.zoom = T.MathUtils.clamp(ortho.zoom/factor,.45,5);
      ortho.updateProjectionMatrix();
    } else if (mode === 'inside') {
      perspective.fov = T.MathUtils.clamp(perspective.fov*factor,33,85);
      perspective.updateProjectionMatrix();
    } else {
      stopTravel();
      const delta = perspective.position.clone().sub(orbit.target);
      perspective.position.copy(orbit.target).add(delta.setLength(T.MathUtils.clamp(delta.length()*factor,1.6,89)));
    }
    orbit.update();
    requestRender();
  }
  function animateTravel(now) {
    const move = tween;
    const elapsed = Math.max(0,now-move.start);
    if (move.kind === 'floor') {
      const fadeIn = Math.min(elapsed/150,1);
      const fadeOut = Math.min(Math.max(0,elapsed-150)/200,1);
      if (!move.switched && fadeIn === 1) {
        move.switched = true;
        showInsideRoom(move.room);
      }
      view.style.setProperty('--scene-fade',smooth(fadeIn)*(1-smooth(fadeOut)));
      if (fadeOut === 1) stopTravel();
      return;
    }
    if (move.kind === 'inside') {
      const time = Math.min(elapsed/move.duration,1);
      const eased = smooth(time);
      const travel = eased*move.distance;
      const end = move.path.findIndex((point,i) => i>0 && travel <= point.distance);
      const next = move.path[end === -1 ? move.path.length-1 : end];
      const prev = move.path[end > 0 ? end-1 : move.path.length-2];
      const along = next.distance>prev.distance ? (travel-prev.distance)/(next.distance-prev.distance) : 1;
      perspective.position.set(T.MathUtils.lerp(prev.x,next.x,along),T.MathUtils.lerp(move.startY,move.endY,eased),T.MathUtils.lerp(prev.z,next.z,along));
      perspective.quaternion.slerpQuaternions(move.from,move.orientation,eased);
      orbit.target.copy(perspective.getWorldDirection(new T.Vector3())).multiplyScalar(.14).add(perspective.position);
      if (time === 1) stopTravel();
      return;
    }
    const time = Math.min(elapsed/450,1);
    viewCamera.position.lerpVectors(move.position,move.end,smooth(time));
    orbit.target.lerpVectors(move.aim,move.target,smooth(time));
    orbit.update();
    if (time === 1) stopTravel();
  }
  function render(now) {
    frame = 0;
    if (failed || !hostActive || document.hidden) return;
    if ((tween || orbit.autoRotate) && smallView.matches && now-lastFrame < 28) {
      requestRender();
      return;
    }
    lastFrame = now;
    if (tween) animateTravel(now);
    else if (orbit.autoRotate) orbit.update();
    scene.updateMatrixWorld();
    viewCamera.updateMatrixWorld();
    const showLabels = mode !== 'inside' && checked('annotations');
    const occupied = [];
    for (const room of rooms) {
      const root = levels[room.level-1].root;
      let visible = showLabels && root.visible && (floor !== 0 || (checked('separate') && ['living','mainBed'].includes(room.id)));
      if (visible) {
        const clip = new T.Vector3(...room.target).applyMatrix4(root.matrixWorld).project(viewCamera);
        const x=(clip.x*.5+.5)*view.clientWidth, y=(-clip.y*.5+.5)*view.clientHeight;
        visible = Math.abs(clip.z) < 1 && Math.abs(clip.x) < .88 && Math.abs(clip.y) < .88 &&
          occupied.every(([px,py]) => Math.abs(x-px) > 93 || Math.abs(y-py) > 25);
        if (visible) {
          occupied.push([x,y]);
          room.label.style.left = `${x}px`;
          room.label.style.top = `${y}px`;
        }
      }
      room.label.hidden = !visible;
    }
    renderer.render(scene,viewCamera);
    if (tween || orbit.autoRotate) requestRender();
  }

  floorButtons.forEach(button => { button.onclick = () => setFloor(+button.dataset.floor); });
  modeButtons.forEach(button => { button.onclick = () => setMode(button.id); });
  for (const id of ['cut','ceiling','curtains','annotations','autospin']) byId(id).onchange = updateGeometry;
  heightInput.oninput = updateGeometry;
  byId('separate').onchange = () => { stopTravel(); updateGeometry(); locate(); };
  byId('zoomIn').onclick = () => zoom(.82);
  byId('zoomOut').onclick = () => zoom(1.22);
  byId('reset').onclick = () => {
    byId('autospin').checked = false;
    selected = null;
    floor = 0;
    setMode('doll');
  };
  function settings(open) {
    document.body.classList.toggle('options-open',open);
    settingsButton.setAttribute('aria-expanded',String(open));
    if (open) byId('closeOptions').focus({preventScroll:true});
    else settingsButton.focus({preventScroll:true});
  }
  settingsButton.onclick = () => settings(settingsButton.getAttribute('aria-expanded') !== 'true');
  byId('closeOptions').onclick = () => settings(false);
  document.addEventListener('keydown',event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (settingsButton.getAttribute('aria-expanded') === 'true') settings(false);
    else parent.postMessage({ type:'mta3d:close' },location.origin);
  });
  canvas.addEventListener('keydown',event => {
    if (['+','=','-','_'].includes(event.key)) {
      event.preventDefault();
      zoom(event.key === '+' || event.key === '=' ? .82 : 1.22);
    } else if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      stopTravel();
      if (mode === 'plan') {
        const offset = .34/ortho.zoom;
        const delta = new T.Vector3(event.key === 'ArrowLeft' ? -offset : event.key === 'ArrowRight' ? offset : 0,0,
          event.key === 'ArrowUp' ? -offset : event.key === 'ArrowDown' ? offset : 0);
        viewCamera.position.add(delta);
        orbit.target.add(delta);
      } else {
        const offset = viewCamera.position.clone().sub(orbit.target);
        const spherical = new T.Spherical().setFromVector3(offset);
        if (event.key === 'ArrowLeft') spherical.theta += .13;
        if (event.key === 'ArrowRight') spherical.theta -= .13;
        if (event.key === 'ArrowUp') spherical.phi -= .12;
        if (event.key === 'ArrowDown') spherical.phi += .12;
        spherical.makeSafe();
        viewCamera.position.copy(orbit.target).add(new T.Vector3().setFromSpherical(spherical));
      }
      orbit.update();
      requestRender();
    }
  });
  canvas.addEventListener('wheel',event => {
    if (mode === 'inside') { event.preventDefault(); zoom(event.deltaY < 0 ? .94 : 1.06); }
  },{passive:false});
  let previousPinch = 0;
  function pinch(event) {
    if (mode !== 'inside' || event.touches.length !== 2) { previousPinch = 0; return; }
    const [a,b] = event.touches;
    const next = Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if (previousPinch > 0 && next > 0 && event.type === 'touchmove') zoom(previousPinch/next);
    previousPinch = next;
  }
  for (const event of ['touchstart','touchmove','touchend','touchcancel']) canvas.addEventListener(event,pinch);
  function activity() {
    if (document.hidden || !hostActive) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      renderer.shadowMap.needsUpdate = true;
      requestRender();
    }
  }
  document.addEventListener('visibilitychange',activity);
  reducedMotion.addEventListener('change',() => {
    if (reducedMotion.matches && tween) {
      const room = tween.kind === 'floor' ? tween.room : selected;
      stopTravel();
      if (mode === 'inside') showInsideRoom(room);
      else locate();
    }
    updateGeometry();
  });
  window.addEventListener('message',event => {
    if (event.origin !== location.origin || event.source !== parent) return;
    if (event.data?.type === 'mta3d:locale') updateLanguage(event.data.locale);
    if (event.data?.type === 'mta3d:active') { hostActive = !!event.data.active; activity(); }
  });
  new ResizeObserver(() => {
    resizeProjection();
    updateGeometry();
    if (mode !== 'inside') { stopTravel(); locate(); }
  }).observe(view);

  if (poster) byId('annotations').checked = false;
  resizeProjection();
  setMode('doll');
  byId('loading').hidden = true;
  parent.postMessage({ type:'mta3d:ready' },location.origin);
})();
