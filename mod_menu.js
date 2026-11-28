window.RustModMenu = (() => {
    let isOpen = false, panelEl = null, gridEl = null, searchEl = null, deps = null;
    let activeScene = null, activeCamera = null;

    // Состояние DevTools
    const dev = {
        speedMult: 1.0,
        flyMode: false,
        espPlayers: false,
        showHud: true
    };

    const keysHeld = new Set();
    let espCanvas = null, espCtx = null, hudEl = null;
    let origResolveCollisions = null;

    const FALLBACK_ITEMS = [
        'Булыжник', 'Факел', 'Топор', 'Лук', 'Стрела',
        'Самодельный револьвер', 'Патроны 9мм', 'Штурмовой автомат', 'Винтовочные патроны',
        'Дерево', 'Камень', 'Металл', 'Серная руда', 'Сера', 'Уголь', 'Порох', 'Металлическая труба',
        'План постройки', 'Киянка', 'Деревянная дверь', 'Большой сундук', 'Кодовый замок', 'Малая печь',
        'Тканевая повязка', 'Тканевая рубаха', 'Тканевые штаны', 'Тканевые ботинки',
        'Кожаная шапка', 'Кожаная куртка', 'Кожаные штаны', 'Кожаные ботинки',
        'Железный шлем', 'Железный нагрудник', 'Железные поножи', 'Железные ботинки',
        'Антирад костюм'
    ];

    // Авто-захват сцены и камеры Three.js без правки index.html
    function hookThreeJS() {
        if (!window.THREE || window.THREE.__devHooked) return;
        window.THREE.__devHooked = true;

        const origRender = THREE.WebGLRenderer.prototype.render;
        THREE.WebGLRenderer.prototype.render = function (scene, camera) {
            if (scene && scene.isScene && !activeScene) activeScene = scene;
            if (camera && camera.isCamera && !activeCamera) activeCamera = camera;
            return origRender.apply(this, arguments);
        };
    }

    function setupOverlayAndHUD() {
        if (espCanvas) return;

        // Canvas для отладочного ESP (рамки и дистанция)
        espCanvas = document.createElement('canvas');
        espCanvas.id = 'rust-dev-esp';
        espCanvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:45;';
        document.body.appendChild(espCanvas);
        espCtx = espCanvas.getContext('2d');

        // Компактный Dev HUD (FPS + координаты)
        hudEl = document.createElement('div');
        hudEl.id = 'rust-dev-hud';
        hudEl.style.cssText = 'position:fixed;top:10px;left:10px;background:rgba(15,17,20,0.78);border:1px solid #333;color:#9ef01a;font-family:monospace;font-size:12px;padding:6px 10px;border-radius:4px;z-index:46;pointer-events:none;line-height:1.45;';
        document.body.appendChild(hudEl);

        const resize = () => {
            espCanvas.width = window.innerWidth;
            espCanvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener('resize', resize);
    }

    function toggleNoClipCollisions(enable) {
        if (!window.RustBuilding) return;
        if (enable && !origResolveCollisions && RustBuilding.resolveCollisions) {
            origResolveCollisions = RustBuilding.resolveCollisions;
            RustBuilding.resolveCollisions = (pos, groundY) => pos.y - 1.8;
        } else if (!enable && origResolveCollisions) {
            RustBuilding.resolveCollisions = origResolveCollisions;
            origResolveCollisions = null;
        }
    }

    function buildUI() {
        if (panelEl) return;
        const style = document.createElement('style');
        style.textContent = `
            #rust-mod-menu { position: fixed; inset: 0; background: rgba(10,10,12,0.82); backdrop-filter: blur(4px); display: none; align-items: center; justify-content: center; z-index: 9999; font-family: 'Segoe UI', sans-serif; }
            .mod-window { width: 760px; max-width: 95vw; max-height: 86vh; background: #18191c; border: 2px solid #ce422b; border-radius: 6px; display: flex; flex-direction: column; box-shadow: 0 18px 50px rgba(0,0,0,0.85); overflow: hidden; }
            .mod-header { padding: 14px 18px; background: #202226; border-bottom: 1px solid #333; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
            .mod-header h2 { font-size: 17px; color: #fff; margin: 0; }
            .mod-header span { color: #ce422b; }
            .mod-search { background: #111; border: 1px solid #444; color: #fff; padding: 6px 10px; border-radius: 4px; font-size: 13px; width: 220px; outline: none; }
            .mod-dev-panel { padding: 12px 18px; background: #121316; border-bottom: 1px solid #2d3038; display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
            .dev-card { background: #1b1d22; border: 1px solid #30343d; border-radius: 5px; padding: 9px 12px; display: flex; flex-direction: column; gap: 6px; }
            .dev-row { display: flex; justify-content: space-between; align-items: center; font-size: 12.5px; color: #e2e4e9; font-weight: 600; }
            .dev-slider { width: 100%; accent-color: #ce422b; cursor: pointer; }
            .dev-toggle { background: #2b2e36; border: 1px solid #444; color: #ccc; padding: 4px 10px; border-radius: 4px; font-size: 11.5px; font-weight: bold; cursor: pointer; }
            .dev-toggle.on { background: #2e7d32; border-color: #4caf50; color: #fff; }
            .mod-toolbar { padding: 8px 18px; background: #141518; border-bottom: 1px solid #2b2d32; display: flex; flex-wrap: wrap; gap: 8px; }
            .mod-btn { background: #2b2e36; border: 1px solid #444; color: #eee; padding: 5px 10px; border-radius: 4px; font-size: 12px; font-weight: bold; cursor: pointer; }
            .mod-btn:hover { background: #ce422b; border-color: #ce422b; color: #fff; }
            .mod-grid { padding: 14px 18px; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(122px, 1fr)); gap: 8px; }
            .mod-item-card { background: #22242a; border: 1px solid #343740; border-radius: 4px; padding: 10px 8px; display: flex; flex-direction: column; align-items: center; text-align: center; cursor: pointer; }
            .mod-item-card:hover { border-color: #ce422b; background: #2a2d35; }
            .mod-item-icon { font-size: 26px; margin-bottom: 6px; }
            .mod-item-name { font-size: 12px; color: #eee; font-weight: 600; }
            .mod-item-sub { font-size: 10px; color: #888; margin-top: 4px; }
        `;
        document.head.appendChild(style);

        panelEl = document.createElement('div');
        panelEl.id = 'rust-mod-menu';
        panelEl.innerHTML = `
            <div class="mod-window">
                <div class="mod-header">
                    <h2>🛠️ <span>DEV TOOLS & MOD MENU</span> (M — закрыть)</h2>
                    <input type="text" class="mod-search" id="mod-search-input" placeholder="Поиск предмета...">
                </div>

                <div class="mod-dev-panel">
                    <div class="dev-card">
                        <div class="dev-row">
                            <span>⚡ Скорость передвижения</span>
                            <span id="dev-speed-val" style="color:#4caf50;">1.0x</span>
                        </div>
                        <input type="range" class="dev-slider" id="dev-speed-slider" min="1" max="5" step="0.2" value="1">
                    </div>

                    <div class="dev-card">
                        <div class="dev-row">
                            <span>🕊️ Полёт / NoClip (Space/Shift)</span>
                            <button class="dev-toggle" id="dev-fly-btn">ВЫКЛ</button>
                        </div>
                        <span style="font-size:11px;color:#888;">Свободный пролёт сквозь постройки</span>
                    </div>

                    <div class="dev-card">
                        <div class="dev-row">
                            <span>👁️ Player ESP (Маркеры)</span>
                            <button class="dev-toggle" id="dev-esp-btn">ВЫКЛ</button>
                        </div>
                        <span style="font-size:11px;color:#888;">Рамки и дистанция до игроков</span>
                    </div>

                    <div class="dev-card">
                        <div class="dev-row">
                            <span>📊 Телеметрия (FPS / XYZ)</span>
                            <button class="dev-toggle on" id="dev-hud-btn">ВКЛ</button>
                        </div>
                        <span style="font-size:11px;color:#888;">Координаты в левом верхнем углу</span>
                    </div>
                </div>

                <div class="mod-toolbar">
                    <button class="mod-btn" id="mod-heal-btn">❤️ Полное HP (100)</button>
                    <button class="mod-btn" id="mod-kit-revolver">🔫 Револьвер + 80 патронов</button>
                    <button class="mod-btn" id="mod-kit-build">🏠 Стройка + Печь + Ресурсы</button>
                    <button class="mod-btn" id="mod-tp-sulfur">🟡 ТП: Плато серы</button>
                    <button class="mod-btn" id="mod-tp-lake">💧 ТП: Озеро</button>
                </div>
                <div class="mod-grid" id="mod-items-grid"></div>
            </div>`;
        document.body.appendChild(panelEl);

        gridEl = panelEl.querySelector('#mod-items-grid');
        searchEl = panelEl.querySelector('#mod-search-input');

        // Обработчики DevTools
        const speedSlider = panelEl.querySelector('#dev-speed-slider');
        const speedVal = panelEl.querySelector('#dev-speed-val');
        speedSlider.oninput = () => {
            dev.speedMult = parseFloat(speedSlider.value);
            speedVal.textContent = dev.speedMult.toFixed(1) + 'x';
        };

        const flyBtn = panelEl.querySelector('#dev-fly-btn');
        flyBtn.onclick = () => {
            dev.flyMode = !dev.flyMode;
            flyBtn.textContent = dev.flyMode ? 'ВКЛ' : 'ВЫКЛ';
            flyBtn.classList.toggle('on', dev.flyMode);
            toggleNoClipCollisions(dev.flyMode);
            deps?.toast?.(`Admin Fly / NoClip: ${dev.flyMode ? 'ВКЛ' : 'ВЫКЛ'}`, dev.flyMode ? '#4caf50' : '#888');
        };

        const espBtn = panelEl.querySelector('#dev-esp-btn');
        espBtn.onclick = () => {
            dev.espPlayers = !dev.espPlayers;
            espBtn.textContent = dev.espPlayers ? 'ВКЛ' : 'ВЫКЛ';
            espBtn.classList.toggle('on', dev.espPlayers);
            deps?.toast?.(`Player ESP: ${dev.espPlayers ? 'ВКЛ' : 'ВЫКЛ'}`, dev.espPlayers ? '#4caf50' : '#888');
        };

        const hudBtn = panelEl.querySelector('#dev-hud-btn');
        hudBtn.onclick = () => {
            dev.showHud = !dev.showHud;
            hudBtn.textContent = dev.showHud ? 'ВКЛ' : 'ВЫКЛ';
            hudBtn.classList.toggle('on', dev.showHud);
            if (hudEl) hudEl.style.display = dev.showHud ? 'block' : 'none';
        };

        // Стандартные кнопки выдачи наборов
        panelEl.onmousedown = e => { if (e.target === panelEl) close(); };
        panelEl.oncontextmenu = e => e.preventDefault();
        searchEl.oninput = () => renderItems(searchEl.value);
        panelEl.querySelector('#mod-heal-btn').onclick = () => deps?.healFull?.();
        panelEl.querySelector('#mod-kit-revolver').onclick = () => {
            if (!deps) return;
            deps.giveItem('Самодельный револьвер', 1); deps.giveItem('Патроны 9мм', 80); deps.giveItem('Антирад костюм', 1);
            deps.toast('Выдан набор: Револьвер + 80 патронов + Хазмат', '#4caf50');
        };
        panelEl.querySelector('#mod-kit-build').onclick = () => {
            if (!deps) return;
            deps.giveItem('План постройки', 1); deps.giveItem('Киянка', 1); deps.giveItem('Малая печь', 1);
            deps.giveItem('Дерево', 500); deps.giveItem('Камень', 500); deps.giveItem('Металл', 300); deps.giveItem('Серная руда', 200);
            deps.toast('Выдан набор для стройки и плавки!', '#4caf50');
        };
        panelEl.querySelector('#mod-tp-sulfur').onclick = () => { deps?.teleport?.(-145, 65); close(); };
        panelEl.querySelector('#mod-tp-lake').onclick = () => { deps?.teleport?.(110, -95); close(); };
    }

    // Поиск моделей других игроков на сцене для отладочного ESP
    function findRemotePlayers() {
        if (!activeScene || !activeCamera) return [];
        const targets = [];
        const tempPos = new THREE.Vector3();

        activeScene.children.forEach(obj => {
            if (!obj.visible || obj === activeCamera) return;
            if (obj.userData && (obj.userData.buildId || obj.userData.isTerrain)) return;

            obj.getWorldPosition(tempPos);
            const dist = tempPos.distanceTo(activeCamera.position);
            if (dist < 2.2 || dist > 350) return;

            const box = new THREE.Box3().setFromObject(obj);
            const size = new THREE.Vector3();
            box.getSize(size);

            if (obj.isGroup && size.y >= 1.35 && size.y <= 2.35 && size.x <= 1.6 && size.z <= 1.6) {
                targets.push({ obj, box, dist, name: obj.userData?.name || obj.name || 'Player' });
            }
        });
        return targets;
    }

    function renderESP() {
        if (!espCtx || !espCanvas) return;
        espCtx.clearRect(0, 0, espCanvas.width, espCanvas.height);
        if (!dev.espPlayers || !activeScene || !activeCamera) return;

        const players = findRemotePlayers();
        const w = espCanvas.width, h = espCanvas.height;

        for (const p of players) {
            const head = new THREE.Vector3((p.box.min.x + p.box.max.x) / 2, p.box.max.y + 0.15, (p.box.min.z + p.box.max.z) / 2);
            const feet = new THREE.Vector3((p.box.min.x + p.box.max.x) / 2, p.box.min.y, (p.box.min.z + p.box.max.z) / 2);

            head.project(activeCamera);
            feet.project(activeCamera);

            if (head.z > 1 || feet.z > 1) continue;

            const sx1 = (head.x * 0.5 + 0.5) * w;
            const sy1 = (-head.y * 0.5 + 0.5) * h;
            const sy2 = (-feet.y * 0.5 + 0.5) * h;
            const boxH = Math.max(18, sy2 - sy1);
            const boxW = boxH * 0.48;

            espCtx.strokeStyle = '#00ff88';
            espCtx.lineWidth = 1.6;
            espCtx.strokeRect(sx1 - boxW / 2, sy1, boxW, boxH);

            espCtx.fillStyle = '#00ff88';
            espCtx.font = 'bold 11px monospace';
            espCtx.textAlign = 'center';
            espCtx.fillText(`${p.name} [${Math.round(p.dist)}m]`, sx1, sy1 - 5);
        }
    }

    // Цикл движения (Admin Speed + Admin Fly) и обновления HUD
    let lastTick = performance.now(), frames = 0, fps = 60;
    function devLoop(now) {
        const dt = Math.min((now - lastTick) / 1000, 0.05);
        lastTick = now;

        frames++;
        if (frames >= 20) {
            fps = Math.round(1 / Math.max(dt, 0.001));
            frames = 0;
        }

        if (activeCamera && document.pointerLockElement && !isOpen) {
            const forward = new THREE.Vector3();
            activeCamera.getWorldDirection(forward);
            if (!dev.flyMode) forward.y = 0;
            forward.normalize();

            const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
            const baseSpeed = 6.2;

            if (dev.speedMult > 1.01) {
                const extra = baseSpeed * (dev.speedMult - 1) * dt;
                if (keysHeld.has('KeyW')) activeCamera.position.addScaledVector(forward, extra);
                if (keysHeld.has('KeyS')) activeCamera.position.addScaledVector(forward, -extra);
                if (keysHeld.has('KeyD')) activeCamera.position.addScaledVector(right, extra);
                if (keysHeld.has('KeyA')) activeCamera.position.addScaledVector(right, -extra);
            }

            if (dev.flyMode) {
                const flySpeed = 10 * dev.speedMult * dt;
                if (keysHeld.has('Space')) activeCamera.position.y += flySpeed;
                if (keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight')) activeCamera.position.y -= flySpeed;
            }
        }

        if (hudEl && dev.showHud && activeCamera) {
            const p = activeCamera.position;
            hudEl.innerHTML = `FPS: ${fps} | XYZ: ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}` +
                (dev.flyMode ? ' | <span style="color:#ff9800;">FLY</span>' : '') +
                (dev.speedMult > 1 ? ` | <span style="color:#4fc3f7;">${dev.speedMult.toFixed(1)}x</span>` : '');
        }

        renderESP();
        requestAnimationFrame(devLoop);
    }

    function renderItems(filter = '') {
        if (!gridEl) return;
        const names = new Set(FALLBACK_ITEMS);
        if (deps?.icons) Object.keys(deps.icons).forEach(k => names.add(k));
        if (deps?.clothing) Object.keys(deps.clothing).forEach(k => names.add(k));
        const q = filter.trim().toLowerCase();
        gridEl.innerHTML = '';
        for (const name of Array.from(names).filter(n => !q || n.toLowerCase().includes(q))) {
            const icon = (deps?.icons && deps.icons[name]) || '📦';
            const stackable = deps?.isStackable ? deps.isStackable(name) : false;
            const c1 = stackable ? 50 : 1, c2 = stackable ? 250 : 1;
            const card = document.createElement('div');
            card.className = 'mod-item-card';
            card.innerHTML = `<div class="mod-item-icon">${icon}</div><div class="mod-item-name">${name}</div><div class="mod-item-sub">ЛКМ: +${c1} | ПКМ: +${c2}</div>`;
            card.onmousedown = e => {
                e.preventDefault();
                const amt = e.button === 2 ? c2 : c1;
                deps.giveItem(name, amt);
                deps.toast(`Выдано: ${name} x${amt}`, '#4caf50');
            };
            gridEl.appendChild(card);
        }
    }

    function open() {
        buildUI();
        isOpen = true;
        renderItems(searchEl.value);
        panelEl.style.display = 'flex';
        if (document.pointerLockElement) document.exitPointerLock();
        setTimeout(() => searchEl.focus(), 20);
    }

    function close() {
        isOpen = false;
        if (panelEl) panelEl.style.display = 'none';
        if (deps?.canLockPointer?.()) document.body.requestPointerLock();
    }

    function toggle() { isOpen ? close() : open(); }

    function init(config) {
        deps = config || deps || {
            giveItem: () => {},
            toast: () => {},
            isGameStarted: () => true,
            canLockPointer: () => true
        };
        hookThreeJS();
        setupOverlayAndHUD();
        if (!window.__rustDevLoopStarted) {
            window.__rustDevLoopStarted = true;
            requestAnimationFrame(devLoop);
        }
    }

    // Автоматический запуск независимо от index.html
    hookThreeJS();
    window.addEventListener('DOMContentLoaded', () => init(deps));
    window.addEventListener('keydown', e => {
        if (document.activeElement?.tagName === 'INPUT' && document.activeElement !== searchEl) return;
        if (e.code === 'KeyM') {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!espCanvas) init(deps);
            toggle();
        } else if (e.code === 'Escape' && isOpen) {
            e.preventDefault();
            e.stopImmediatePropagation();
            close();
        }
    }, true);

    window.addEventListener('keydown', e => keysHeld.add(e.code), true);
    window.addEventListener('keyup', e => keysHeld.delete(e.code), true);

    return { init, open, close, toggle, isOpen: () => isOpen, getDevState: () => dev };
})();
