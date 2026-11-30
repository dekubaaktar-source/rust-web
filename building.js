window.RustBuilding = (function () {
    let sceneRef = null, cameraRef = null, getTerrainHeightFn = null;
    let broadcastFn = null, consumeResFn = null, getResFn = null;
    let playSoundFn = null, showToastFn = null;
    let spawnContainerFn = null, removeContainerFn = null;
    let myIdRef = null, isTeamFn = null, consumeHeldItemFn = null;

    const GRID = 3.0;
    const WALL_H = 3.0;
    const HALF_WALL_H = 1.5;
    const TRI_H = GRID * Math.sqrt(3) / 2;

    const pieces = new Map();
    const buildRaycastTargets = [];
    let ghostGroup = null;
    let ghostMatValid = null;
    let ghostMatInvalid = null;
    let blockFn = null;
    let selectedType = 'foundation';
    let rotationStep = 0;
    let currentPreview = null;
    let activeGhostKey = 'foundation';

    let hoveredPieceId = null;
    let wheelMode = null; // null | 'plan' | 'hammer'
    let wheelTargetId = null;
    let wheelItems = [];
    let selectedWheelIdx = -1;
    let wheelEl = null;
    let pinModalEl = null;
    let pinTargetId = null;

    const TIERS = {
        twig: { name: 'Солома', color: 0xc2a35d, hp: 50 },
        wood: { name: 'Дерево', color: 0x7a4b26, hp: 250 },
        stone: { name: 'Камень', color: 0x7d8085, hp: 500 },
        metal: { name: 'Железо', color: 0x6f6a64, hp: 1000 }
    };

    const PLAN_OPTIONS = [
        { id: 'foundation', label: 'Фундамент', sub: '25 🪵', icon: '🟫' },
        { id: 'tri_foundation', label: 'Треуг. фундамент', sub: '15 🪵', icon: '🔺' },
        { id: 'wall', label: 'Стена', sub: '25 🪵', icon: '🧱' },
        { id: 'half_wall', label: 'Полустенка', sub: '15 🪵', icon: '🧱' },
        { id: 'window_wall', label: 'Оконный проём', sub: '25 🪵', icon: '🪟' },
        { id: 'doorway', label: 'Дверной проём', sub: '25 🪵', icon: '🚪' },
        { id: 'floor', label: 'Потолок', sub: '25 🪵', icon: '⬜' },
        { id: 'tri_floor', label: 'Треуг. потолок', sub: '15 🪵', icon: '📐' }
    ];

    const DEPLOYABLE_MAP = {
        'Деревянная дверь': 'door',
        'Железная дверь': 'door',
        'Большой сундук': 'box',
        'Кодовый замок': 'codelock',
        'Малая печь': 'furnace',
        'Печка': 'furnace',
        'Верстак': 'workbench'
    };

    function injectUI() {
        const style = document.createElement('style');
        style.textContent = `
            #rust-wheel-overlay { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; z-index: 80; pointer-events: auto; background: rgba(0,0,0,0.28); }
            #rust-wheel-svg { width: 420px; height: 420px; overflow: visible; }
            .wheel-sector { fill: rgba(24, 24, 24, 0.88); stroke: rgba(255,255,255,0.14); stroke-width: 2; transition: fill 0.08s; cursor: pointer; }
            .wheel-sector.active { fill: rgba(43, 130, 206, 0.92); stroke: #6bb9ff; }
            .wheel-sector.danger.active { fill: rgba(206, 66, 43, 0.92); stroke: #ff8a75; }
            .wheel-center-info { position: absolute; width: 146px; height: 146px; border-radius: 50%; background: rgba(16,16,16,0.95); border: 2px solid #333; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; pointer-events: none; padding: 10px; }
            .wheel-center-info h4 { font-size: 13px; color: #fff; margin-bottom: 3px; }
            .wheel-center-info p { font-size: 11px; color: #aaa; }
            #rust-pin-modal { position: fixed; inset: 0; background: rgba(0,0,0,0.75); display: none; align-items: center; justify-content: center; z-index: 90; pointer-events: auto; }
            .pin-box { background: #1c1c1c; border: 2px solid #383838; border-radius: 6px; padding: 20px; width: 260px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.8); }
            .pin-box h3 { font-size: 15px; color: #fff; margin-bottom: 10px; }
            .pin-box input { width: 100%; padding: 10px; font-size: 20px; text-align: center; letter-spacing: 8px; background: #111; border: 1px solid #444; color: #4caf50; border-radius: 4px; margin-bottom: 12px; outline: none; }
            .pin-btns { display: flex; gap: 8px; }
            .pin-btns button { flex: 1; padding: 8px; border: none; border-radius: 3px; font-weight: bold; cursor: pointer; color: #fff; }
        `;
        document.head.appendChild(style);

        wheelEl = document.createElement('div');
        wheelEl.id = 'rust-wheel-overlay';
        wheelEl.innerHTML = `<svg id="rust-wheel-svg" viewBox="-210 -210 420 420"></svg><div class="wheel-center-info"><h4 id="wheel-title">Выбор</h4><p id="wheel-sub">Отпустите кнопку</p></div>`;
        document.body.appendChild(wheelEl);

        wheelEl.oncontextmenu = e => e.preventDefault();
        wheelEl.onmousemove = e => {
            if (!wheelMode || !wheelItems.length) return;
            const rect = wheelEl.getBoundingClientRect();
            const dx = e.clientX - (rect.left + rect.width / 2);
            const dy = e.clientY - (rect.top + rect.height / 2);
            if (Math.hypot(dx, dy) < 35) { selectedWheelIdx = -1; renderWheel(); return; }
            let ang = Math.atan2(dy, dx) + Math.PI / 2;
            if (ang < 0) ang += Math.PI * 2;
            selectedWheelIdx = Math.floor((ang / (Math.PI * 2)) * wheelItems.length) % wheelItems.length;
            renderWheel();
        };
        wheelEl.onmouseup = e => {
            if (wheelMode) { e.stopPropagation(); closeWheelAndApply(); }
        };

        pinModalEl = document.createElement('div');
        pinModalEl.id = 'rust-pin-modal';
        pinModalEl.innerHTML = `
            <div class="pin-box">
                <h3 id="pin-modal-title">Кодовый замок</h3>
                <input type="password" id="pin-code-input" maxlength="4" placeholder="••••">
                <div class="pin-btns">
                    <button style="background:#4caf50;" id="pin-confirm-btn">ОК</button>
                    <button style="background:#555;" id="pin-cancel-btn">Отмена</button>
                </div>
            </div>
        `;
        document.body.appendChild(pinModalEl);

        document.getElementById('pin-cancel-btn').onclick = () => {
            pinModalEl.style.display = 'none';
            pinTargetId = null;
            try { document.body.requestPointerLock(); } catch (err) {}
        };
        document.getElementById('pin-confirm-btn').onclick = confirmPinInput;
        document.getElementById('pin-code-input').onkeydown = e => {
            if (e.key === 'Enter') confirmPinInput();
            if (e.key === 'Escape') document.getElementById('pin-cancel-btn').click();
        };
    }

    function renderWheel() {
        const svg = document.getElementById('rust-wheel-svg');
        const n = wheelItems.length;
        const rIn = 76, rOut = 190;
        let html = '';

        for (let i = 0; i < n; i++) {
            const a1 = (i / n) * Math.PI * 2 - Math.PI / 2;
            const a2 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
            const x1In = Math.cos(a1) * rIn, y1In = Math.sin(a1) * rIn;
            const x2In = Math.cos(a2) * rIn, y2In = Math.sin(a2) * rIn;
            const x1Out = Math.cos(a1) * rOut, y1Out = Math.sin(a1) * rOut;
            const x2Out = Math.cos(a2) * rOut, y2Out = Math.sin(a2) * rOut;
            const large = (a2 - a1) > Math.PI ? 1 : 0;

            const d = `M ${x1In} ${y1In} L ${x1Out} ${y1Out} A ${rOut} ${rOut} 0 ${large} 1 ${x2Out} ${y2Out} L ${x2In} ${y2In} A ${rIn} ${rIn} 0 ${large} 0 ${x1In} ${y1In} Z`;
            const mid = (a1 + a2) / 2;
            const tx = Math.cos(mid) * 134, ty = Math.sin(mid) * 134;
            const item = wheelItems[i];
            const cls = `wheel-sector ${i === selectedWheelIdx ? 'active' : ''} ${item.danger ? 'danger' : ''}`;

            html += `<path d="${d}" class="${cls}" data-idx="${i}"></path>`;
            html += `<text x="${tx}" y="${ty - 4}" text-anchor="middle" fill="#fff" font-size="20" pointer-events="none">${item.icon}</text>`;
            html += `<text x="${tx}" y="${ty + 15}" text-anchor="middle" fill="#eee" font-size="10.5" font-weight="bold" pointer-events="none">${item.label}</text>`;
        }
        svg.innerHTML = html;

        const cur = selectedWheelIdx >= 0 ? wheelItems[selectedWheelIdx] : null;
        document.getElementById('wheel-title').textContent = cur ? cur.label : (wheelMode === 'plan' ? 'План постройки' : 'Киянка');
        document.getElementById('wheel-sub').textContent = cur ? cur.sub : 'Наведите на сектор и отпустите';
    }

    function openWheel(mode, targetId = null) {
        wheelMode = mode;
        wheelTargetId = targetId;
        selectedWheelIdx = -1;

        if (mode === 'plan') {
            wheelItems = PLAN_OPTIONS;
        } else if (mode === 'hammer') {
            const p = pieces.get(targetId);
            if (!p) return;
            wheelItems = [];
            if (p.type !== 'door' && p.type !== 'box' && p.type !== 'furnace' && p.type !== 'workbench') {
                if (p.tier === 'twig') wheelItems.push({ id: 'up_wood', label: 'Улучшить: Дерево', sub: '100 🪵 (250 HP)', icon: '🪵' });
                if (p.tier === 'twig' || p.tier === 'wood') wheelItems.push({ id: 'up_stone', label: 'Улучшить: Камень', sub: '150 🧱 (500 HP)', icon: '🪨' });
                if (p.tier !== 'metal') wheelItems.push({ id: 'up_metal', label: 'Улучшить: Железо', sub: '100 ⚙️ металла (1000 HP)', icon: '⚙️' });
            }
            wheelItems.push({ id: 'demolish', label: 'Сломать / Снять', sub: 'Убрать объект', icon: '💥', danger: true });
        }

        renderWheel();
        wheelEl.style.display = 'flex';
        if (document.pointerLockElement) document.exitPointerLock();
    }

    function closeWheelAndApply() {
        if (!wheelMode) return;
        const mode = wheelMode;
        const choice = selectedWheelIdx >= 0 ? wheelItems[selectedWheelIdx] : null;
        wheelMode = null;
        wheelEl.style.display = 'none';

        if (choice) {
            if (mode === 'plan') {
                selectedType = choice.id;
                rebuildGhostMesh(selectedType);
                if (showToastFn) showToastFn('Выбрано: ' + choice.label, '#2b82ce');
            } else if (mode === 'hammer' && wheelTargetId) {
                if (choice.id === 'up_wood') upgradePieceTo(wheelTargetId, 'wood');
                else if (choice.id === 'up_stone') upgradePieceTo(wheelTargetId, 'stone');
                else if (choice.id === 'up_metal') upgradePieceTo(wheelTargetId, 'metal');
                else if (choice.id === 'demolish') demolishPiece(wheelTargetId, true);
            }
        }
        wheelTargetId = null;
        try { document.body.requestPointerLock(); } catch (err) {}
    }

    function isWheelOpen() { return wheelMode !== null; }
    function isPinOpen() { return pinModalEl && pinModalEl.style.display === 'flex'; }

    function createTriangleGeometry(side, height, yOffset = 0) {
        const h = side * Math.sqrt(3) / 2;
        const shape = new THREE.Shape();
        shape.moveTo(-side / 2, -h / 3);
        shape.lineTo(side / 2, -h / 3);
        shape.lineTo(0, (2 * h) / 3);
        shape.closePath();

        const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, yOffset, 0);
        return geo;
    }

    // ножки фундамента: у каждой своя длина — до земли под этим углом
    function addLegs(group, material, corners) {
        group.userData.legs = corners.map(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1, 0.32), material);
            leg.position.set(lx, -0.4, lz); leg.scale.set(1, 0.8, 1); leg.userData.corner = [lx, lz];
            group.add(leg); return leg;
        });
    }
    function fitLegs(group, x, y, z, rotY) {
        for (const leg of group.userData.legs || []) {
            const [lx, lz] = leg.userData.corner, cs = Math.cos(rotY), sn = Math.sin(rotY);
            const ground = getTerrainHeightFn(x + lx * cs + lz * sn, z - lx * sn + lz * cs);
            const length = Math.max(0.6, y - ground + 0.4);   // чуть уходит в землю
            leg.position.y = -length / 2; leg.scale.set(1, length, 1);
        }
    }

    //<piece-textures>
    // текстуры рисуются кодом: солома из прутьев, дощатое дерево, каменная кладка. Один повтор — 3×3 метра
    function paintPiece(kind, ctx, s) {
        let n = 4321 + kind.length * 131;
        const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647;
        const rgb = (r, g, b, k = 1, a = 1) => `rgba(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0},${a})`;
        const line = (x1, y1, x2, y2, w, color) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
        const speckle = (count, a) => { for (let i = 0; i < count; i++) { const v = rnd() < 0.5 ? 0 : 255; ctx.fillStyle = `rgba(${v},${v},${v},${rnd() * a})`; ctx.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 2.5, 1 + rnd() * 2.5); } };
        ctx.lineCap = 'round';
        if (kind === 'twig') {
            ctx.fillStyle = '#6d5428'; ctx.fillRect(0, 0, s, s);
            for (let i = 0; i < 900; i++) {   // солома
                const x = rnd() * s, y = rnd() * s, a = Math.PI / 2 + (rnd() - 0.5) * 0.5, l = 20 + rnd() * 60;
                line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 1 + rnd() * 2.5, rgb(205, 170, 92, 0.65 + rnd() * 0.55, 0.85));
            }
            for (let x = 22; x < s; x += 78) { line(x, -5, x + (rnd() - 0.5) * 14, s + 5, 17, '#4a3418'); line(x - 4, -5, x - 4, s + 5, 4, 'rgba(190,150,90,0.55)'); }
            for (const y of [62, 256, 450]) {   // жерди и верёвки в местах связки
                line(-5, y + (rnd() - 0.5) * 10, s + 5, y + (rnd() - 0.5) * 10, 15, '#553c1c'); line(-5, y - 4, s + 5, y - 4, 3, 'rgba(200,160,95,0.5)');
                for (let x = 22; x < s; x += 78) for (const d of [-1, 1]) line(x - 11, y - 11 * d, x + 11, y + 11 * d, 4, '#d8c38c');
            }
            speckle(2500, 0.25);
        } else if (kind === 'wood') {
            const w = s / 8;
            for (let i = 0; i < 8; i++) {   // вертикальные доски разного оттенка
                const x = i * w, tone = 0.78 + rnd() * 0.38;
                ctx.fillStyle = rgb(132, 90, 51, tone); ctx.fillRect(x, 0, w, s);
                ctx.save(); ctx.beginPath(); ctx.rect(x, 0, w, s); ctx.clip();
                for (let g = 0; g < 26; g++) { const gx = x + rnd() * w, y = rnd() * s, l = 40 + rnd() * 220; ctx.strokeStyle = rnd() < 0.65 ? rgb(62, 38, 18, tone, 0.45) : rgb(190, 142, 90, tone, 0.35); ctx.lineWidth = 0.8 + rnd() * 2; ctx.beginPath(); ctx.moveTo(gx, y); ctx.bezierCurveTo(gx + (rnd() - 0.5) * 12, y + l * 0.33, gx + (rnd() - 0.5) * 12, y + l * 0.66, gx + (rnd() - 0.5) * 6, y + l); ctx.stroke(); }
                if (rnd() < 0.7) { const kx = x + w * (0.25 + rnd() * 0.5), ky = rnd() * s; for (let r = 9; r > 1; r -= 2.5) { ctx.strokeStyle = rgb(55, 32, 14, 1, 0.75); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(kx, ky, r * 0.55, r, 0, 0, 6.3); ctx.stroke(); } }
                ctx.restore();
                ctx.fillStyle = 'rgba(22,12,5,0.85)'; ctx.fillRect(x, 0, 3.5, s);
                ctx.fillStyle = 'rgba(225,180,125,0.28)'; ctx.fillRect(x + 4, 0, 2, s);
            }
            for (const y of [42, 470]) {   // поперечные брусья с гвоздями
                ctx.fillStyle = '#5d3d20'; ctx.fillRect(0, y - 22, s, 44);
                for (let g = 0; g < 14; g++) { const gy = y - 18 + rnd() * 36; line(0, gy, s, gy + (rnd() - 0.5) * 5, 1 + rnd(), 'rgba(35,20,8,0.45)'); }
                ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, y + 22, s, 5); ctx.fillStyle = 'rgba(230,185,130,0.3)'; ctx.fillRect(0, y - 22, s, 3);
                for (let i = 0; i < 8; i++) { const x = i * w + w / 2; ctx.fillStyle = '#23211f'; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.3); ctx.fill(); ctx.fillStyle = '#9a958c'; ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 2, 0, 6.3); ctx.fill(); }
            }
            speckle(3500, 0.22);
        } else if (kind === 'metal') {
            const w = s / 3, h = s / 2;
            for (let c = 0; c < 3; c++) for (let r = 0; r < 2; r++) {   // листы
                const x = c * w, y = r * h, tone = 0.84 + rnd() * 0.3;
                ctx.fillStyle = rgb(112, 112, 112, tone); ctx.fillRect(x, y, w, h);
                for (let rib = x + 24; rib < x + w - 20; rib += 28) { line(rib, y + 14, rib, y + h - 14, 7, 'rgba(0,0,0,0.2)'); line(rib - 4, y + 14, rib - 4, y + h - 14, 3, 'rgba(255,255,255,0.17)'); }
                ctx.fillStyle = 'rgba(20,18,16,0.85)'; ctx.fillRect(x, y, 4, h); ctx.fillRect(x, y, w, 4);
                ctx.fillStyle = 'rgba(235,232,225,0.3)'; ctx.fillRect(x + 4, y + 4, 2, h - 4); ctx.fillRect(x + 4, y + 4, w - 4, 2);
                for (let i = 0; i <= 4; i++) for (const [bx, by] of [[x + 14 + i * (w - 28) / 4, y + 15], [x + 14 + i * (w - 28) / 4, y + h - 13], [x + 13, y + 15 + i * (h - 28) / 4], [x + w - 11, y + 15 + i * (h - 28) / 4]]) {
                    ctx.fillStyle = '#35322e'; ctx.beginPath(); ctx.arc(bx, by, 5, 0, 6.3); ctx.fill();
                    ctx.fillStyle = '#b8b4ac'; ctx.beginPath(); ctx.arc(bx - 1.4, by - 1.4, 2.2, 0, 6.3); ctx.fill();
                }
            }
            for (let i = 0; i < 75; i++) {   // ржавчина и потёки
                const x = rnd() * s, y = rnd() * s;
                ctx.fillStyle = rgb(135 + rnd() * 40, 68 + rnd() * 25, 28, 1, 0.12 + rnd() * 0.3); ctx.beginPath(); ctx.ellipse(x, y, 3 + rnd() * 20, 2 + rnd() * 12, rnd() * 3, 0, 6.3); ctx.fill();
                if (i % 3 === 0) line(x, y, x + (rnd() - 0.5) * 3, y + 18 + rnd() * 55, 1.5 + rnd() * 2.5, 'rgba(120,58,22,0.3)');
            }
            for (let i = 0; i < 45; i++) { const x = rnd() * s, y = rnd() * s; line(x, y, x + 8 + rnd() * 26, y + (rnd() - 0.5) * 18, 1, 'rgba(225,222,215,0.35)'); }
            speckle(3000, 0.2);
        } else {
            ctx.fillStyle = '#55524c'; ctx.fillRect(0, 0, s, s);   // раствор
            const rows = 6, h = s / rows;
            for (let r = 0; r < rows; r++) {
                const widths = []; let total = 0;
                while (total < s - 70) { const w = 80 + rnd() * 80; widths.push(w); total += w; }
                const k = s / total; let x = (r % 2) * 47 + rnd() * 20;
                for (const raw of widths) {
                    const w = raw * k, tone = 0.8 + rnd() * 0.38, warm = (rnd() - 0.5) * 12;
                    const j = () => (rnd() - 0.5) * 7;
                    const pts = [[4 + j(), 4 + j()], [w / 2, 3 + j()], [w - 4 + j(), 4 + j()], [w - 3 + j(), h / 2], [w - 4 + j(), h - 4 + j()], [w / 2, h - 3 + j()], [4 + j(), h - 4 + j()], [3 + j(), h / 2]];
                    const spots = Array.from({ length: 22 }, () => [rnd() * w, rnd() * h, 1.5 + rnd() * 6, rnd()]);
                    for (const dx of [0, -s]) {   // камень на краю продолжается с другой стороны
                        const bx = (x % s) + dx, by = r * h;
                        const path = () => { ctx.beginPath(); pts.forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](bx + px, by + py)); ctx.closePath(); };
                        path(); ctx.fillStyle = rgb(136 + warm, 134, 128 - warm, tone); ctx.fill();
                        ctx.save(); path(); ctx.clip();
                        for (const [px, py, rad, v] of spots) { ctx.fillStyle = v < 0.5 ? 'rgba(45,42,38,0.22)' : 'rgba(215,212,200,0.2)'; ctx.beginPath(); ctx.arc(bx + px, by + py, rad, 0, 6.3); ctx.fill(); }
                        line(bx + 3, by + 5, bx + w - 3, by + 5, 5, 'rgba(235,232,222,0.3)'); line(bx + 3, by + h - 5, bx + w - 3, by + h - 5, 7, 'rgba(25,22,18,0.35)');
                        ctx.restore();
                    }
                    x += w;
                }
            }
            speckle(5000, 0.25);
        }
    }
    //</piece-textures>

    const tierMats = {};
    function tierMaterial(tier) {
        if (tierMats[tier]) return tierMats[tier];
        const cv = document.createElement('canvas'); cv.width = cv.height = 512;
        paintPiece(tier, cv.getContext('2d'), 512);
        const map = new THREE.CanvasTexture(cv);
        map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
        return tierMats[tier] = new THREE.MeshStandardMaterial({ map, color: 0xffffff, roughness: 0.92, flatShading: true });
    }
    // раскладывает текстуру по размерам детали в метрах, чтобы доски и камни не растягивались
    function worldUV(mesh) {
        const geo = mesh.geometry, pos = geo.attributes && geo.attributes.position, uv = geo.attributes && geo.attributes.uv, nor = geo.attributes && geo.attributes.normal;
        if (!pos || !uv || !nor || geo.userData.worldUV) return;
        geo.userData.worldUV = true;
        for (let i = 0; i < pos.count; i++) {
            const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
            const x = pos.getX(i) + mesh.position.x, y = pos.getY(i) + mesh.position.y, z = pos.getZ(i) + mesh.position.z;
            const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
            uv.setXY(i, u / GRID + 0.5, v / GRID);
        }
        uv.needsUpdate = true;
    }

    function createPieceGeometryGroup(type, tier, isGhost = false, isOpen = false, lockState = null) {
        const g = new THREE.Group();
        const mat = isGhost
            ? ghostMatValid
            : tierMaterial(tier);

        if (type === 'foundation') {
            const top = new THREE.Mesh(new THREE.BoxGeometry(GRID, 0.35, GRID), mat); top.position.y = 0.175;
            const base = new THREE.Mesh(new THREE.BoxGeometry(GRID * 0.94, 0.22, GRID * 0.94), mat); base.position.y = -0.08;
            g.add(top, base);
            addLegs(g, mat, [[-1.31, -1.31], [1.31, -1.31], [1.31, 1.31], [-1.31, 1.31]]);
        } else if (type === 'tri_foundation') {
            const top = new THREE.Mesh(createTriangleGeometry(GRID, 0.35, 0), mat);
            const base = new THREE.Mesh(createTriangleGeometry(GRID * 0.94, 0.22, -0.19), mat);
            g.add(top, base);
            addLegs(g, mat, [[-1.2, TRI_H / 3 * 0.8], [1.2, TRI_H / 3 * 0.8], [0, -TRI_H * 2 / 3 * 0.8]]);
        } else if (type === 'floor') {
            const slab = new THREE.Mesh(new THREE.BoxGeometry(GRID, 0.22, GRID), mat);
            g.add(slab);
        } else if (type === 'tri_floor') {
            const slab = new THREE.Mesh(createTriangleGeometry(GRID, 0.22, -0.11), mat);
            g.add(slab);
        } else if (type === 'wall') {
            const w = new THREE.Mesh(new THREE.BoxGeometry(GRID, WALL_H, 0.22), mat); w.position.y = WALL_H / 2;
            g.add(w);
        } else if (type === 'half_wall') {
            const w = new THREE.Mesh(new THREE.BoxGeometry(GRID, HALF_WALL_H, 0.22), mat); w.position.y = HALF_WALL_H / 2;
            g.add(w);
        } else if (type === 'window_wall') {
            const bot = new THREE.Mesh(new THREE.BoxGeometry(GRID, 1.0, 0.22), mat); bot.position.y = 0.5;
            const top = new THREE.Mesh(new THREE.BoxGeometry(GRID, 0.9, 0.22), mat); top.position.y = 2.55;
            const left = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.22), mat); left.position.set(-1.075, 1.55, 0);
            const right = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.22), mat); right.position.set(1.075, 1.55, 0);
            g.add(bot, top, left, right);
        } else if (type === 'doorway') {
            const left = new THREE.Mesh(new THREE.BoxGeometry(0.95, WALL_H, 0.22), mat); left.position.set(-1.025, WALL_H / 2, 0);
            const right = new THREE.Mesh(new THREE.BoxGeometry(0.95, WALL_H, 0.22), mat); right.position.set(1.025, WALL_H / 2, 0);
            const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.22), mat); lintel.position.set(0, 2.575, 0);
            g.add(left, right, lintel);
        } else if (type === 'door') {
            const iron = tier === 'metal';
            const doorMat = isGhost ? mat : iron ? tierMaterial('metal') : new THREE.MeshStandardMaterial({ color: 0x6b3e1e, roughness: 0.85, flatShading: true });
            const metalMat = isGhost ? mat : new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.6, roughness: 0.4 });

            const hinge = new THREE.Group();
            hinge.position.set(-0.52, 0, 0);

            const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.04, 2.1, 0.1), doorMat);
            leaf.position.set(0.52, 1.05, 0);
            const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), metalMat);
            knob.position.set(0.92, 1.0, 0.08);
            const knobBack = knob.clone(); knobBack.position.z = -0.08;

            const lockGroup = new THREE.Group();
            lockGroup.position.set(0.88, 1.25, 0);
            const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.16), metalMat);
            const lockLed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.17), new THREE.MeshBasicMaterial({ color: lockState?.code ? 0xff2222 : 0x22ff44 }));
            lockLed.position.y = 0.05;
            lockGroup.add(lockBody, lockLed);
            lockGroup.visible = !!lockState;

            hinge.add(leaf, knob, knobBack, lockGroup);
            if (!isGhost) {
                const seam = new THREE.MeshStandardMaterial({ color: 0x2c180a, roughness: 1 });
                const add = (w, h, d, material, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); hinge.add(m); };
                if (iron) {   // усиление крест-накрест вместо досок и смотровая щель
                    for (const turn of [1.09, -1.09]) for (const z of [-0.058, 0.058]) { add(1.9, 0.07, 0.014, metalMat, 0.52, 1.0, z); hinge.children[hinge.children.length - 1].rotation.z = turn; }
                    add(0.36, 0.09, 0.13, metalMat, 0.52, 1.52, 0); add(0.28, 0.03, 0.14, seam, 0.52, 1.52, 0);
                } else for (let i = 1; i < 5; i++) add(0.012, 2.08, 0.104, seam, i * 0.208, 1.05, 0);
                for (const y of [0.28, 1.72]) {
                    add(0.98, 0.1, 0.125, metalMat, 0.5, y, 0);
                    for (let i = 0; i < 5; i++) add(0.035, 0.035, 0.145, seam, 0.12 + i * 0.2, y, 0);
                    add(0.09, 0.2, 0.135, metalMat, 0.02, y, 0);
                }
            }
            if (isOpen) hinge.rotation.y = Math.PI / 2.1;

            g.userData.hinge = hinge;
            g.userData.lockGroup = lockGroup;
            g.userData.lockLed = lockLed;
            g.add(hinge);
        } else if (type === 'box') {
            const boxMat = isGhost ? mat : new THREE.MeshStandardMaterial({ color: 0x7d5129, roughness: 0.85, flatShading: true });
            const bandMat = isGhost ? mat : new THREE.MeshStandardMaterial({ color: 0x3b3b3b, roughness: 0.6 });
            const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.65, 0.72), boxMat); body.position.y = 0.325;
            const lid = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.10, 0.76), boxMat); lid.position.y = 0.68;
            const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.78), bandMat); strap1.position.set(-0.42, 0.35, 0);
            const strap2 = strap1.clone(); strap2.position.x = 0.42;

            const lockGroup = new THREE.Group();
            lockGroup.position.set(0, 0.56, 0.39);
            const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, 0.08), bandMat);
            const lockLed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.09), new THREE.MeshBasicMaterial({ color: lockState?.code ? 0xff2222 : 0x22ff44 }));
            lockLed.position.y = 0.04;
            lockGroup.add(lockBody, lockLed);
            lockGroup.visible = !!lockState;

            g.userData.lockGroup = lockGroup;
            g.userData.lockLed = lockLed;
            g.add(body, lid, strap1, strap2, lockGroup);
            if (!isGhost) {
                const seam = new THREE.MeshStandardMaterial({ color: 0x3a2210, roughness: 1 });
                const add = (w, h, d, material, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); g.add(m); };
                for (const y of [0.22, 0.44]) add(1.352, 0.014, 0.724, seam, 0, y, 0);
                for (const x of [-0.66, 0.66]) for (const z of [-0.345, 0.345]) add(0.07, 0.66, 0.07, bandMat, x, 0.33, z);
                add(0.18, 0.13, 0.02, bandMat, 0, 0.54, 0.368);
            }
        } else if (type === 'workbench') {
            const make = (color, metalness = 0) => isGhost ? mat : new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness, flatShading: true });
            const wood = make(0x80582f), dark = make(0x4e351c), steel = make(0x6d747a, 0.6), red = make(0x9c3a28);
            const add = (w, h, d, material, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); g.add(m); };
            add(1.6, 0.12, 0.8, wood, 0, 0.86, 0);                    // столешница
            for (const x of [-0.7, 0.7]) for (const z of [-0.31, 0.31]) add(0.12, 0.8, 0.12, dark, x, 0.4, z);
            add(1.45, 0.07, 0.62, dark, 0, 0.28, 0);                  // нижняя полка
            add(1.6, 0.72, 0.07, dark, 0, 1.28, -0.37);               // щит для инструментов
            add(0.07, 0.4, 0.04, wood, -0.5, 1.3, -0.31); add(0.24, 0.1, 0.07, steel, -0.5, 1.5, -0.31);   // молоток
            add(0.45, 0.14, 0.03, steel, 0.05, 1.34, -0.32);          // пила
            add(0.3, 0.18, 0.22, red, 0.5, 1.01, 0.05);               // ящик с инструментами
            add(0.16, 0.1, 0.2, steel, -0.55, 0.97, 0.27); add(0.05, 0.05, 0.3, steel, -0.55, 0.97, 0.32); // тиски
            add(0.34, 0.12, 0.28, steel, 0.25, 0.38, 0);              // железки на полке
        } else if (type === 'furnace') {
            const stoneMat = isGhost ? mat : new THREE.MeshStandardMaterial({ color: 0x5c5a55, roughness: 0.95, flatShading: true });
            const darkMat = isGhost ? mat : new THREE.MeshStandardMaterial({ color: 0x23201e, roughness: 0.9 });
            const pipeMat = isGhost ? mat : new THREE.MeshStandardMaterial({ color: 0x3d3b38, metalness: 0.55, roughness: 0.5 });

            const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.55, 9), stoneMat); base.position.y = 0.275;
            const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 0.45, 9), stoneMat); dome.position.y = 0.775;
            const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.52, 8), pipeMat); chimney.position.y = 1.22;
            const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 10), pipeMat); rim.rotation.x = Math.PI / 2; rim.position.y = 1.48;
            const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.22), darkMat); mouth.position.set(0, 0.24, 0.50);
            const embers = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.16), isGhost ? mat : new THREE.MeshBasicMaterial({ color: 0x3a1405 }));
            embers.position.set(0, 0.17, 0.54);

            g.userData.embers = embers;
            g.add(base, dome, chimney, rim, mouth, embers);
        } else if (type === 'codelock') {
            const lockMat = isGhost ? mat : new THREE.MeshStandardMaterial({ color: 0x2d3238, metalness: 0.6, roughness: 0.4 });
            const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.12), lockMat);
            const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.13), isGhost ? mat : new THREE.MeshBasicMaterial({ color: 0x22ff44 }));
            led.position.y = 0.06;
            g.add(body, led);
        }

        if (!isGhost) g.traverse(c => { if (c.isMesh && c.material === mat) worldUV(c); });
        return g;
    }

    function createBlueOutlineForMesh(meshGroup) {
        const outlineGroup = new THREE.Group();
        const lineMat = new THREE.LineBasicMaterial({ color: 0x38a3ff, linewidth: 2 });
        meshGroup.traverse(child => {
            if (child.isMesh && child.geometry) {
                const edges = new THREE.EdgesGeometry(child.geometry, 25);
                const line = new THREE.LineSegments(edges, lineMat);
                line.position.copy(child.position);
                line.rotation.copy(child.rotation);
                line.scale.copy(child.scale);
                outlineGroup.add(line);
            }
        });
        outlineGroup.visible = false;
        return outlineGroup;
    }

    function rebuildGhostMesh(type) {
        if (!ghostGroup) return;
        while (ghostGroup.children.length) ghostGroup.remove(ghostGroup.children[0]);
        const preview = createPieceGeometryGroup(type, 'wood', true);
        ghostGroup.add(preview);
        activeGhostKey = type;
    }

    function setGhostMaterial(valid) {
        if (!ghostGroup) return;
        const m = valid ? ghostMatValid : ghostMatInvalid;
        ghostGroup.traverse(c => { if (c.isMesh) c.material = m; });
    }

    function rotatePiece() { rotationStep = (rotationStep + 1) % 6; }

    function getPlanCost(type) {
        if (type === 'tri_foundation' || type === 'tri_floor' || type === 'half_wall') return 15;
        return 25;
    }

    // ═════════ МАГНИТ ═════════
    const WALL_TYPES = ['wall', 'half_wall', 'window_wall', 'doorway'];
    const isFoundationType = t => t === 'foundation' || t === 'tri_foundation';
    const isFloorType = t => t === 'floor' || t === 'tri_floor';
    const isTri = t => t === 'tri_foundation' || t === 'tri_floor';
    const surfaceY = p => p.y + (isFoundationType(p.type) ? 0.35 : 0.11);   // верх фундамента / потолка
    const wallHeight = t => t === 'half_wall' ? HALF_WALL_H : WALL_H;
    const inradius = t => isTri(t) ? TRI_H / 3 : GRID / 2;                  // от центра до середины грани

    // грани детали: направление наружу (в мире) и середина грани
    function getEdges(p) {
        const sides = isTri(p.type) ? 3 : 4;
        const first = (isTri(p.type) ? Math.PI / 2 : 0) - p.rotY;
        const r = inradius(p.type);
        return Array.from({ length: sides }, (_, i) => {
            const dir = first + i * Math.PI * 2 / sides;
            return { dir, x: p.x + Math.cos(dir) * r, z: p.z + Math.sin(dir) * r };
        });
    }
    // поворот новой плиты, чтобы её грань легла на грань соседней
    const neighborRot = (type, dir) => isTri(type) ? -dir - Math.PI / 2 : -dir;

    function getAim() {
        const dir = new THREE.Vector3();
        cameraRef.getWorldDirection(dir);
        return { o: cameraRef.position, d: dir };
    }
    // насколько точка далека от линии взгляда (чем меньше, тем сильнее «магнит»)
    function rayScore(aim, x, y, z) {
        const vx = x - aim.o.x, vy = y - aim.o.y, vz = z - aim.o.z;
        const t = Math.max(0, Math.min(10, vx * aim.d.x + vy * aim.d.y + vz * aim.d.z));
        if (Math.hypot(vx, vy, vz) > 10) return Infinity;
        return Math.hypot(vx - aim.d.x * t, vy - aim.d.y * t, vz - aim.d.z * t) / Math.max(t, 1) + t * 0.002;
    }
    // для плит: куда взгляд попадает на высоте самой плиты
    function flatScore(aim, x, y, z) {
        if (Math.abs(aim.d.y) > 0.05) {
            const t = (y - aim.o.y) / aim.d.y;
            if (t > 0 && t < 11) return Math.hypot(aim.o.x + aim.d.x * t - x, aim.o.z + aim.d.z * t - z) + t * 0.04;
        }
        return rayScore(aim, x, y, z) * 4 + 0.3;
    }
    // точка на земле или постройке, куда смотрит игрок
    function aimPoint(aim) {
        for (let t = 0.6; t <= 7; t += 0.15) {
            const x = aim.o.x + aim.d.x * t, y = aim.o.y + aim.d.y * t, z = aim.o.z + aim.d.z * t;
            for (const p of pieces.values()) {
                if ((isFoundationType(p.type) || isFloorType(p.type)) && y <= surfaceY(p) && y > surfaceY(p) - 0.4 && insidePlate(p, x, z)) return { x, z, base: p };
            }
            if (y <= getTerrainHeightFn(x, z)) return { x, z, base: null };
        }
        const flat = Math.hypot(aim.d.x, aim.d.z) || 1;
        return { x: aim.o.x + aim.d.x / flat * 4, z: aim.o.z + aim.d.z / flat * 4, base: null };
    }
    const insidePlate = (p, x, z) => getEdges(p).every(e => (x - p.x) * Math.cos(e.dir) + (z - p.z) * Math.sin(e.dir) <= inradius(p.type) + 0.02);

    function plateOccupied(test, type, x, y, z) {
        for (const p of pieces.values()) {
            if (!test(p.type) || Math.abs(p.y - y) > 1.0) continue;
            // чуть меньше расстояния между соседями, чтобы соседи не считались занятым местом
            const minDist = (inradius(type) + inradius(p.type)) * 0.9;
            if (Math.hypot(p.x - x, p.z - z) < minDist) return true;
        }
        return false;
    }
    function wallOccupied(type, x, y, z) {
        for (const p of pieces.values()) {
            if (!WALL_TYPES.includes(p.type) || Math.hypot(p.x - x, p.z - z) > 0.4) continue;
            if (y < p.y + wallHeight(p.type) - 0.2 && p.y < y + wallHeight(type) - 0.2) return true;
        }
        return false;
    }

    // расстояние по земле от точки до площади, которую займёт деталь (0 и меньше — внутри)
    function footprint(type, x, z, rotY) {
        if (isFoundationType(type) || isFloorType(type)) {
            const edges = getEdges({ type, x, z, rotY });
            return (px, pz) => Math.max(...edges.map(e => (px - x) * Math.cos(e.dir) + (pz - z) * Math.sin(e.dir) - inradius(type)));
        }
        const [halfX, halfZ] = type === 'box' ? [0.7, 0.39] : type === 'furnace' ? [0.55, 0.55] : type === 'workbench' ? [0.82, 0.42] : [GRID / 2 - 0.1, 0.11];
        const cs = Math.cos(rotY), sn = Math.sin(rotY);
        return (px, pz) => {
            const dx = px - x, dz = pz - z;
            return Math.hypot(Math.max(0, Math.abs(dx * cs - dz * sn) - halfX), Math.max(0, Math.abs(dx * sn + dz * cs) - halfZ));
        };
    }

    function computePlacement(targetType, yaw, isDeployableItem) {
        const aim = getAim();
        const spot = aimPoint(aim);
        let x = spot.x, z = spot.z;
        let y = spot.base ? surfaceY(spot.base) : getTerrainHeightFn(x, z);
        let rotY = yaw + rotationStep * Math.PI / 12;
        let valid = isDeployableItem ? true : (getResFn('Дерево') >= getPlanCost(targetType));
        let snapTargetId = null;
        let best = null;
        const consider = (score, limit, candidate) => { if (score < limit && (!best || score < best.score)) best = { score, ...candidate }; };
        const apply = () => { x = best.x; y = best.y; z = best.z; rotY = best.rotY; };

        if (isFoundationType(targetType)) {
            for (const p of pieces.values()) {
                if (!isFoundationType(p.type)) continue;
                for (const e of getEdges(p)) {
                    const dist = inradius(targetType);
                    const cx = e.x + Math.cos(e.dir) * dist, cz = e.z + Math.sin(e.dir) * dist;
                    if (plateOccupied(isFoundationType, targetType, cx, p.y, cz)) continue;
                    consider(flatScore(aim, cx, p.y + 0.35, cz), 2.6, { x: cx, y: p.y, z: cz, rotY: neighborRot(targetType, e.dir) });
                }
            }
            if (best) apply();
            else {
                y = getTerrainHeightFn(x, z);
                if (plateOccupied(isFoundationType, targetType, x, y, z)) valid = false;
                // вплотную к чужой сетке без стыковки ставить нельзя
                for (const p of pieces.values()) if (isFoundationType(p.type) && Math.hypot(p.x - x, p.z - z) < inradius(p.type) + inradius(targetType) + 0.35) valid = false;
            }
        } else if (WALL_TYPES.includes(targetType)) {
            const h = wallHeight(targetType);
            const offer = (cx, cy, cz, r) => {
                if (wallOccupied(targetType, cx, cy, cz)) return;
                consider(Math.min(rayScore(aim, cx, cy + h / 2, cz), rayScore(aim, cx, cy + 0.15, cz)), 0.6, { x: cx, y: cy, z: cz, rotY: r });
            };
            for (const p of pieces.values()) {
                if (isFoundationType(p.type) || isFloorType(p.type)) {
                    for (const e of getEdges(p)) offer(e.x, surfaceY(p), e.z, Math.PI / 2 - e.dir + (rotationStep % 2) * Math.PI);
                } else if (WALL_TYPES.includes(p.type)) {
                    offer(p.x, p.y + wallHeight(p.type), p.z, p.rotY);   // стена на стену
                }
            }
            if (best) apply(); else valid = false;
        } else if (isFloorType(targetType)) {
            const offer = (cx, cy, cz, r) => {
                if (plateOccupied(isFloorType, targetType, cx, cy, cz)) return;
                consider(flatScore(aim, cx, cy, cz), 2.8, { x: cx, y: cy, z: cz, rotY: r });
            };
            const hasWallUnder = (cx, cy, cz) => [...pieces.values()].some(w => WALL_TYPES.includes(w.type) && Math.abs(w.y + wallHeight(w.type) - cy) < 0.3 && Math.hypot(w.x - cx, w.z - cz) < GRID * 0.75);
            for (const p of pieces.values()) {
                if (isFoundationType(p.type) || isFloorType(p.type)) {
                    // крыша над клеткой того же вида
                    if (isTri(p.type) === isTri(targetType)) offer(p.x, surfaceY(p) + WALL_H, p.z, p.rotY);
                    for (const e of getEdges(p)) {
                        const cx = e.x + Math.cos(e.dir) * inradius(targetType), cz = e.z + Math.sin(e.dir) * inradius(targetType);
                        const cy = isFloorType(p.type) ? p.y : surfaceY(p) + WALL_H;
                        if (isFloorType(p.type) || hasWallUnder(cx, cy, cz)) offer(cx, cy, cz, neighborRot(targetType, e.dir));
                    }
                }
            }
            if (best) apply(); else valid = false;
        } else if (targetType === 'door') {
            for (const p of pieces.values()) {
                if (p.type !== 'doorway') continue;
                consider(rayScore(aim, p.x, p.y + 1.1, p.z), 0.55, { x: p.x, y: p.y, z: p.z, rotY: p.rotY });
            }
            if (!best) valid = false;
            else {
                apply();
                for (const p of pieces.values()) if (p.type === 'door' && Math.hypot(p.x - x, p.z - z) < 0.4 && Math.abs(p.y - y) < 1) valid = false;
            }
        } else if (targetType === 'box' || targetType === 'furnace' || targetType === 'workbench') {
            rotY = yaw + rotationStep * Math.PI / 4;
            for (const p of pieces.values()) if ((p.type === 'box' || p.type === 'furnace' || p.type === 'workbench') && Math.hypot(p.x - x, p.z - z) < (p.type === 'workbench' || targetType === 'workbench' ? 1.5 : 1.1) && Math.abs(p.y - y) < 1) valid = false;
        } else if (targetType === 'codelock') {
            for (const p of pieces.values()) {
                if ((p.type !== 'door' && p.type !== 'box') || p.lock) continue;
                consider(rayScore(aim, p.x, p.y + (p.type === 'door' ? 1.1 : 0.5), p.z), 0.45, { x: p.x, y: p.y + (p.type === 'door' ? 1.25 : 0.6), z: p.z, rotY: p.rotY, id: p.id });
            }
            if (!best) valid = false;
            else { apply(); snapTargetId = best.id; }
        }

        // дороги, РТ, деревья, камни и прочие предметы
        let blockReason = null;
        // печку и верстак нельзя ставить в воду и на крутой склон
        if ((targetType === 'furnace' || targetType === 'workbench') && !spot.base) {
            const h = getTerrainHeightFn;
            if (y < 0.3) blockReason = 'В воде не поставить';
            else if (Math.abs(h(x + 0.6, z) - h(x - 0.6, z)) + Math.abs(h(x, z + 0.6) - h(x, z - 0.6)) > 0.9) blockReason = 'Слишком крутой склон';
            if (blockReason) valid = false;
        }
        if (!blockReason && targetType !== 'codelock' && targetType !== 'door' && blockFn) {
            blockReason = blockFn({ x, y, z, height: isFoundationType(targetType) ? 2.2 : WALL_TYPES.includes(targetType) ? wallHeight(targetType) : 1, distance: footprint(targetType, x, z, rotY) });
            if (blockReason) valid = false;
        }

        return { x, y, z, rotY, valid, snapTargetId, targetType, isDeployableItem, blockReason };
    }

    function updatePreview(heldItemName, yaw) {
        if (!ghostGroup) return;
        const isPlan = heldItemName === 'План постройки';
        const deployType = DEPLOYABLE_MAP[heldItemName] || null;

        if ((!isPlan && !deployType) || wheelMode) {
            ghostGroup.visible = false;
            currentPreview = null;
            return;
        }

        const targetType = isPlan ? selectedType : deployType;
        if (activeGhostKey !== targetType) rebuildGhostMesh(targetType);

        currentPreview = computePlacement(targetType, yaw, !!deployType);
        currentPreview.item = heldItemName;
        ghostGroup.visible = true;
        ghostGroup.position.set(currentPreview.x, currentPreview.y, currentPreview.z);
        ghostGroup.rotation.y = currentPreview.rotY;
        if (ghostGroup.children[0]) fitLegs(ghostGroup.children[0], currentPreview.x, currentPreview.y, currentPreview.z, currentPreview.rotY);
        setGhostMaterial(currentPreview.valid);
    }

    function updateHammerHighlight(isHoldingHammer, raycaster) {
        let nextHoverId = null;
        if (isHoldingHammer && !wheelMode && buildRaycastTargets.length) {
            const hits = raycaster.intersectObjects(buildRaycastTargets);
            if (hits.length && hits[0].distance <= 4.8 && hits[0].object.userData.buildId) {
                nextHoverId = hits[0].object.userData.buildId;
            }
        }
        if (nextHoverId !== hoveredPieceId) {
            if (hoveredPieceId && pieces.has(hoveredPieceId)) pieces.get(hoveredPieceId).outlineMesh.visible = false;
            hoveredPieceId = nextHoverId;
            if (hoveredPieceId && pieces.has(hoveredPieceId)) pieces.get(hoveredPieceId).outlineMesh.visible = true;
        }
    }

    function spawnPiece(data) {
        if (pieces.has(data.id)) return;
        const mesh = createPieceGeometryGroup(data.type, data.tier || 'wood', false, !!data.isOpen, data.lock || null);
        mesh.position.set(data.x, data.y, data.z);
        mesh.rotation.y = data.rotY;
        fitLegs(mesh, data.x, data.y, data.z, data.rotY);

        const outlineMesh = createBlueOutlineForMesh(mesh);
        mesh.add(outlineMesh);

        mesh.traverse(child => {
            if (child.isMesh && child.parent !== outlineMesh) {
                child.userData.buildId = data.id;
                buildRaycastTargets.push(child);
            }
        });

        sceneRef.add(mesh);
        pieces.set(data.id, { ...data, hp: TIERS[data.tier || 'wood'].hp, mesh, outlineMesh });

        if (data.type === 'box' && spawnContainerFn) {
            spawnContainerFn({
                id: 'box_inv_' + data.id,
                kind: 'crate',
                title: 'Большой деревянный ящик',
                x: data.x, z: data.z, rotY: data.rotY,
                items: data.items || new Array(24).fill(null)
            });
        } else if (data.type === 'furnace' && spawnContainerFn) {
            spawnContainerFn({
                id: 'furnace_inv_' + data.id,
                kind: 'furnace',
                title: 'Малая печь',
                x: data.x, z: data.z, rotY: data.rotY,
                items: data.items || new Array(4).fill(null),
                isLit: !!data.isLit,
                burnProgress: 0
            });
        }
    }

    function tryPlace() {
        if (!currentPreview || !currentPreview.valid) return false;
        const { targetType, isDeployableItem, snapTargetId } = currentPreview;

        if (isDeployableItem) {
            if (consumeHeldItemFn && !consumeHeldItemFn()) return false;
        } else {
            const cost = getPlanCost(targetType);
            if (getResFn('Дерево') < cost) return false;
            consumeResFn('Дерево', cost);
        }

        if (targetType === 'codelock' && snapTargetId) {
            const target = pieces.get(snapTargetId);
            if (!target) return false;
            const lockData = { ownerId: myIdRef, code: null, authed: [myIdRef] };
            applyLockState(target.id, lockData);
            if (playSoundFn) playSoundFn('loot');
            if (broadcastFn) broadcastFn({ type: 'build_lock', buildId: target.id, lock: lockData });
            if (showToastFn) showToastFn('Замок установлен! Нажмите E чтобы задать PIN-код', '#2b82ce');
            return true;
        }

        const isStructural = !['door', 'box', 'furnace', 'workbench'].includes(targetType);
        const data = {
            id: 'bld_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
            type: targetType,
            tier: isStructural ? 'twig' : currentPreview.item === 'Железная дверь' ? 'metal' : 'wood',
            x: currentPreview.x, y: currentPreview.y, z: currentPreview.z,
            rotY: currentPreview.rotY, isOpen: false, lock: null
        };
        spawnPiece(data);
        if (playSoundFn) playSoundFn(targetType === 'furnace' ? 'stone' : 'gather');
        if (window.RustVFX) RustVFX.spawnGatherHit(new THREE.Vector3(data.x, data.y + 0.5, data.z), targetType === 'furnace' ? 'stone' : 'tree', false);
        if (broadcastFn) broadcastFn({ type: 'build_place', piece: data });
        return true;
    }

    function applyLockState(buildId, lockData) {
        const p = pieces.get(buildId);
        if (!p) return;
        p.lock = lockData;
        if (p.mesh.userData.lockGroup) {
            p.mesh.userData.lockGroup.visible = !!lockData;
            if (p.mesh.userData.lockLed) p.mesh.userData.lockLed.material.color.setHex(lockData?.code ? 0xff2222 : 0x22ff44);
        }
    }

    function upgradePieceTo(buildId, targetTier) {
        const p = pieces.get(buildId);
        if (!p) return;
        if (targetTier === 'wood' && getResFn('Дерево') >= 100) consumeResFn('Дерево', 100);
        else if (targetTier === 'stone' && getResFn('Камень') >= 150) consumeResFn('Камень', 150);
        else if (targetTier === 'metal' && getResFn('Металл') >= 100) consumeResFn('Металл', 100);
        else { if (showToastFn) showToastFn('Недостаточно ресурсов!', '#ce422b'); return; }

        applyTierVisuals(buildId, targetTier);
        if (playSoundFn) playSoundFn(targetTier === 'metal' ? 'barrel' : 'gather');
        if (window.RustVFX) RustVFX.spawnGatherHit(new THREE.Vector3(p.x, p.y + 1.0, p.z), targetTier === 'stone' || targetTier === 'metal' ? 'stone' : 'tree', true);
        if (broadcastFn) broadcastFn({ type: 'build_upgrade', buildId, tier: targetTier });
    }

    function applyTierVisuals(buildId, tier) {
        const p = pieces.get(buildId);
        if (!p) return;
        p.tier = tier;
        p.hp = TIERS[tier].hp;
        const mat = tierMaterial(tier);
        p.mesh.traverse(c => { if (c.isMesh && c.parent !== p.outlineMesh) c.material = mat; });
    }

    const BREAK_FX_RANGE = 16;
    function demolishPiece(buildId, sendNet = false) {
        const p = pieces.get(buildId);
        if (!p) return;
        if (hoveredPieceId === buildId) hoveredPieceId = null;
        if (p.type === 'box' && removeContainerFn) removeContainerFn('box_inv_' + buildId);
        if (p.type === 'furnace' && removeContainerFn) removeContainerFn('furnace_inv_' + buildId);
        sceneRef.remove(p.mesh);
        pieces.delete(buildId);
        for (let i = buildRaycastTargets.length - 1; i >= 0; i--) {
            if (buildRaycastTargets[i].userData.buildId === buildId) buildRaycastTargets.splice(i, 1);
        }
        // эффект разрушения трясёт камеру, поэтому запускаем его и звук только у тех, кто рядом
        if (Math.hypot(p.x - cameraRef.position.x, p.z - cameraRef.position.z) < BREAK_FX_RANGE) {
            if (window.RustVFX) RustVFX.spawnBarrelBreak(new THREE.Vector3(p.x, p.y + 0.5, p.z));
            if (playSoundFn) playSoundFn('barrel');
        }
        if (sendNet && broadcastFn) broadcastFn({ type: 'build_demolish', buildId });
    }

    function hasAccessToLock(p) {
        if (!p.lock || !p.lock.code) return true;
        if (p.lock.authed.includes(myIdRef)) return true;
        if (isTeamFn && isTeamFn(p.lock.ownerId)) return true;
        return false;
    }

    function openPinModal(buildId, title) {
        pinTargetId = buildId;
        document.getElementById('pin-modal-title').textContent = title;
        const inp = document.getElementById('pin-code-input');
        inp.value = '';
        pinModalEl.style.display = 'flex';
        if (document.pointerLockElement) document.exitPointerLock();
        setTimeout(() => inp.focus(), 30);
    }

    function confirmPinInput() {
        const code = document.getElementById('pin-code-input').value.trim();
        if (!/^\d{4}$/.test(code)) {
            if (showToastFn) showToastFn('Введите ровно 4 цифры!', '#ce422b');
            return;
        }
        const p = pieces.get(pinTargetId);
        pinModalEl.style.display = 'none';
        if (p && p.lock) {
            if (!p.lock.code) {
                p.lock.code = code;
                applyLockState(p.id, p.lock);
                if (broadcastFn) broadcastFn({ type: 'build_lock', buildId: p.id, lock: p.lock });
                if (showToastFn) showToastFn('PIN-код установлен!', '#4caf50');
            } else if (p.lock.code === code) {
                p.lock.authed.push(myIdRef);
                if (broadcastFn) broadcastFn({ type: 'build_lock', buildId: p.id, lock: p.lock });
                if (showToastFn) showToastFn('Доступ разрешён!', '#4caf50');
            } else {
                if (showToastFn) showToastFn('Неверный PIN-код!', '#ce422b');
            }
        }
        pinTargetId = null;
        try { document.body.requestPointerLock(); } catch (err) {}
    }

    function interactWithPiece(buildId, openLootFn) {
        const p = pieces.get(buildId);
        if (!p) return;

        if (p.lock && !p.lock.code) {
            openPinModal(buildId, 'Задайте 4-значный PIN');
            return;
        }
        if (p.lock && !hasAccessToLock(p)) {
            openPinModal(buildId, 'Введите PIN-код');
            return;
        }

        if (p.type === 'door') {
            p.isOpen = !p.isOpen;
            if (p.mesh.userData.hinge) p.mesh.userData.hinge.rotation.y = p.isOpen ? Math.PI / 2.1 : 0;
            if (playSoundFn) playSoundFn('loot');
            if (broadcastFn) broadcastFn({ type: 'build_door', buildId, isOpen: p.isOpen });
        } else if (p.type === 'box' && openLootFn) {
            openLootFn('box_inv_' + buildId);
        } else if (p.type === 'furnace' && openLootFn) {
            openLootFn('furnace_inv_' + buildId);
        }
    }

    function setDoorState(buildId, isOpen) {
        const p = pieces.get(buildId);
        if (!p || p.type !== 'door') return;
        p.isOpen = isOpen;
        if (p.mesh.userData.hinge) p.mesh.userData.hinge.rotation.y = p.isOpen ? Math.PI / 2.1 : 0;
    }

    function setFurnaceLitVisuals(buildId, isLit) {
        const p = pieces.get(buildId);
        if (!p || p.type !== 'furnace' || !p.mesh.userData.embers) return;
        p.mesh.userData.embers.material.color.setHex(isLit ? 0xff6a1a : 0x3a1405);
    }

    // выталкивание из повёрнутого прямоугольника; offset — сдвиг вдоль самой детали
    function pushOutRotated(pos, radius, p, offset, halfX, halfZ) {
        const cs = Math.cos(p.rotY), sn = Math.sin(p.rotY);
        const cx = p.x + cs * offset, cz = p.z - sn * offset;
        const dx = pos.x - cx, dz = pos.z - cz;
        const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
        const overlapX = (halfX + radius) - Math.abs(lx), overlapZ = (halfZ + radius) - Math.abs(lz);
        if (overlapX <= 0 || overlapZ <= 0) return;
        let mx = 0, mz = 0;
        if (overlapX < overlapZ) mx = lx >= 0 ? overlapX : -overlapX;
        else mz = lz >= 0 ? overlapZ : -overlapZ;
        pos.x += mx * cs + mz * sn;
        pos.z += -mx * sn + mz * cs;
    }

    function resolveCollisions(pos, baseGroundY, radius = 0.36, eyeHeight = 1.8) {
        let floorY = baseGroundY;
        const feetY = pos.y - eyeHeight;
        const headY = pos.y + 0.15;

        for (const p of pieces.values()) {
            if (isFoundationType(p.type) || isFloorType(p.type)) {
                const topY = surfaceY(p);
                const botY = isFoundationType(p.type) ? (p.y - 1.0) : (p.y - 0.11);
                // насколько игрок внутри контура плиты
                let depth = Infinity, side = null;
                for (const e of getEdges(p)) {
                    const gap = inradius(p.type) + radius * 0.6 - ((pos.x - p.x) * Math.cos(e.dir) + (pos.z - p.z) * Math.sin(e.dir));
                    if (gap < depth) { depth = gap; side = e; }
                }
                if (depth > 0) {
                    if (feetY >= topY - 0.45 && feetY <= topY + 0.35) {
                        if (topY > floorY) floorY = topY;
                    } else if (headY > botY && feetY < topY - 0.45) {
                        pos.x += Math.cos(side.dir) * depth;
                        pos.z += Math.sin(side.dir) * depth;
                    }
                }
            } else if (p.type === 'wall' || p.type === 'half_wall' || p.type === 'window_wall') {
                if (headY > p.y && feetY < p.y + wallHeight(p.type) - 0.05) pushOutRotated(pos, radius, p, 0, GRID / 2, 0.11);
            } else if (p.type === 'doorway') {
                if (headY > p.y && feetY < p.y + WALL_H - 0.05) {
                    pushOutRotated(pos, radius * 0.8, p, -1.025, 0.475, 0.11);
                    pushOutRotated(pos, radius * 0.8, p, 1.025, 0.475, 0.11);
                }
            } else if (p.type === 'door' && !p.isOpen) {
                if (headY > p.y && feetY < p.y + 2.1) pushOutRotated(pos, radius, p, 0, 0.56, 0.08);
            } else if (p.type === 'box') {
                if (headY > p.y && feetY < p.y + 0.72) pushOutRotated(pos, radius, p, 0, 0.68, 0.38);
            } else if (p.type === 'furnace') {
                if (headY > p.y && feetY < p.y + 1.35) pushOutRotated(pos, radius, p, 0, 0.52, 0.52);
            } else if (p.type === 'workbench') {
                if (headY > p.y && feetY < p.y + 0.95) pushOutRotated(pos, radius, p, 0, 0.8, 0.4);
            }
        }
        return floorY;
    }

    function clearAll() {
        for (const p of pieces.values()) sceneRef.remove(p.mesh);
        pieces.clear();
        buildRaycastTargets.length = 0;
        hoveredPieceId = null;
    }

    function init(opts) {
        if (!wheelEl) injectUI();
        sceneRef = opts.scene; cameraRef = opts.camera; getTerrainHeightFn = opts.getTerrainHeight;
        broadcastFn = opts.broadcast; consumeResFn = opts.consumeResource; getResFn = opts.getTotalResource;
        playSoundFn = opts.playSound; showToastFn = opts.showToast;
        blockFn = opts.getBlockReason;
        spawnContainerFn = opts.spawnContainer; removeContainerFn = opts.removeContainer;
        myIdRef = opts.myIdRef; isTeamFn = opts.isTeamFn; consumeHeldItemFn = opts.consumeHeldItem;

        ghostMatValid = new THREE.MeshBasicMaterial({ color: 0x2b82ce, transparent: true, opacity: 0.45, depthWrite: false });
        ghostMatInvalid = new THREE.MeshBasicMaterial({ color: 0xce422b, transparent: true, opacity: 0.45, depthWrite: false });
        ghostGroup = new THREE.Group();
        rebuildGhostMesh('foundation');
        ghostGroup.visible = false;
        sceneRef.add(ghostGroup);
    }

    return {
        init, updatePreview, updateHammerHighlight, rotatePiece, tryPlace,
        openWheel, closeWheelAndApply, isWheelOpen, isPinOpen,
        getMaxHp: tier => TIERS[tier || 'wood'].hp,
        getBlockReason: () => currentPreview?.blockReason || null,
        getPreview: () => currentPreview,
        spawnPiece, applyTierVisuals, setDoorState, setFurnaceLitVisuals, applyLockState, demolishPiece,
        interactWithPiece, resolveCollisions, clearAll,
        getPieces: () => pieces,
        getRaycastTargets: () => buildRaycastTargets,
        isDeployableName: name => !!DEPLOYABLE_MAP[name]
    };
})();
