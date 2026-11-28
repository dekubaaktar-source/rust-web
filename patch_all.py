with open('game.html', 'r', encoding='utf-8') as f:
    g = f.read()

def rep(src, old, new):
    assert old in src, f"Не найден блок: {old[:50]}"
    return src.replace(old, new, 1)

# 1. Подключаем модули world_biomes.js и combat_forge.js
g = rep(g,
    '<script src="building.js"></script>',
    '<script src="building.js"></script>\n    <script src="world_biomes.js"></script>\n    <script src="combat_forge.js"></script>'
)

# 2. CSS: 4 слота брони, HUD патронов и панель печи
g = rep(g,
    '.inv-grid-wear { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 12px; width: 50%; }',
    '''.inv-grid-wear { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 12px; width: 66%; }
        #weapon-ammo-hud { position: fixed; bottom: 52px; right: 20px; width: 185px; background: rgba(20,20,20,0.85); border: 1px solid rgba(255,255,255,0.1); border-radius: 2px; padding: 6px 10px; display: none; justify-content: space-between; align-items: center; font-size: 12px; font-weight: bold; color: #eee; }
        #furnace-panel { display: none; margin-top: 12px; padding-top: 12px; border-top: 1px solid #333; }
        .btn-furnace-toggle { width: 100%; padding: 9px; border: none; border-radius: 3px; font-weight: bold; color: #fff; cursor: pointer; font-size: 13px; }'''
)

# 3. HTML: HUD патронов, ресурсы в крафте, рецепты и панель печи
g = rep(g,
    '<div id="hud-vitals"><div class="bar"><div class="bar-fill" id="hp-fill"></div>HP: <span id="hp-val" style="margin-left:5px;">100</span></div></div>',
    '<div id="weapon-ammo-hud"><span id="ammo-weapon-name">Револьвер</span><span id="ammo-count-val" style="color:#ffcc00;">8 / 0</span></div>\n        <div id="hud-vitals"><div class="bar"><div class="bar-fill" id="hp-fill"></div>HP: <span id="hp-val" style="margin-left:5px;">100</span></div></div>'
)

g = rep(g,
    '<span>⚙️ Металл: <strong id="craft-res-metal" style="color:#fff;">0</strong></span>',
    '''<span>⚙️ Металл: <strong id="craft-res-metal" style="color:#fff;">0</strong></span>
                        <span>🟡 Сера: <strong id="craft-res-sulfur" style="color:#fff;">0</strong></span>
                        <span>💥 Порох: <strong id="craft-res-gp" style="color:#fff;">0</strong></span>'''
)

g = rep(g,
    '<div class="craft-row-card">\n                            <div class="craft-item-left"><div class="craft-big-icon">🏹</div>',
    '''<div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🔥</div><div class="craft-item-info"><h4>Малая печь</h4><p>Плавит серную руду в серу и выжигает дерево в уголь.</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">🧱 50 Камня<br>🌲 20 Дерева</div><button class="btn-craft-action" id="craft-furnace">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🔩</div><div class="craft-item-info"><h4>Металлическая труба</h4><p>Компонент для сборки огнестрельного оружия.</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">⚙️ 25 Металла</div><button class="btn-craft-action" id="craft-pipe">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">💥</div><div class="craft-item-info"><h4>Порох (x10)</h4><p>Основа для изготовления патронов.</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">🟡 15 Серы<br>🖤 10 Угля</div><button class="btn-craft-action" id="craft-gunpowder">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🔫</div><div class="craft-item-info"><h4>Самодельный револьвер</h4><p>8-зарядный револьвер (ЛКМ — выстрел, ПКМ — прицел, R — перезарядка).</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">🌲 35 Дерева<br>🔩 1 Труба<br>⚙️ 75 Металла</div><button class="btn-craft-action" id="craft-revolver">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🔸</div><div class="craft-item-info"><h4>Патроны 9мм (x10)</h4><p>Боеприпасы для самодельного револьвера.</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">💥 15 Пороха<br>⚙️ 20 Металла</div><button class="btn-craft-action" id="craft-ammo9">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🏹</div>'''
)

g = rep(g,
    'id="craft-iron-legs">Скрафтить</button></div>\n                        </div>',
    '''id="craft-iron-legs">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">👟</div><div class="craft-item-info"><h4>Тканевые ботинки</h4><p>Базовая обувь: защита 3%.</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">🌲 25 Дерева</div><button class="btn-craft-action" id="craft-cloth-boots">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🥾</div><div class="craft-item-info"><h4>Кожаные ботинки</h4><p>Прочная обувь: защита 5%.</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">🌲 40 Дерева<br>🧱 15 Камня</div><button class="btn-craft-action" id="craft-leather-boots">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🥾</div><div class="craft-item-info"><h4>Железные ботинки</h4><p>Железная броня: защита 10%.</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">⚙️ 35 Металла</div><button class="btn-craft-action" id="craft-iron-boots">Скрафтить</button></div>
                        </div>'''
)

g = rep(g,
    '<div class="inv-grid-loot" id="grid-loot"></div>',
    '''<div class="inv-grid-loot" id="grid-loot"></div>
                <div id="furnace-panel">
                    <div style="font-size:11px;color:#bbb;text-align:center;margin-bottom:6px;">Топливо: Дерево → Уголь &nbsp;|&nbsp; Сырьё: Серная руда → Сера</div>
                    <button class="btn-furnace-toggle" id="btn-furnace-toggle" style="background:#d35400;">🔥 Зажечь печь</button>
                </div>'''
)

# 4. Иконки, стаки, 4 слота экипировки (ботинки всем + хазмат в 1 слот)
g = rep(g,
    "'Антирад костюм': { set: 'hazmat', slot: 1, fullBody: true, armor: 36, icon: '☣️' },",
    """'Тканевые ботинки': { set: 'cloth', slot: 3, armor: 3, icon: '👟' },
            'Кожаные ботинки': { set: 'leather', slot: 3, armor: 5, icon: '🥾' },
            'Железные ботинки': { set: 'iron', slot: 3, armor: 10, icon: '🥾' },
            'Антирад костюм': { set: 'hazmat', slot: 1, fullBody: true, armor: 40, icon: '☣️' },"""
)

g = rep(g,
    "const STACKABLE_ITEMS = new Set(['Дерево', 'Камень', 'Стрела', 'Металл']);",
    """Object.assign(ITEM_ICONS, { 'Серная руда': '🪨', 'Сера': '🟡', 'Уголь': '🖤', 'Порох': '💥', 'Металлическая труба': '🔩', 'Самодельный револьвер': '🔫', 'Патроны 9мм': '🔸', 'Малая печь': '🔥' });
        const STACKABLE_ITEMS = new Set(['Дерево', 'Камень', 'Стрела', 'Металл', 'Серная руда', 'Сера', 'Уголь', 'Порох', 'Металлическая труба', 'Патроны 9мм']);
        const REVOLVER_MAX_AMMO = 8, REVOLVER_RELOAD_TIME = 1.65, REVOLVER_FIRE_COOLDOWN = 260;
        let revolverAmmo = 0, revolverReloadTimer = 0, lastRevolverShot = 0, isAimingRevolver = false, revolverKick = 0, muzzleFlashTimer = 0;"""
)

g = rep(g, '!slotsData.wear[0] && !slotsData.wear[2]', '!slotsData.wear[0] && !slotsData.wear[2] && !slotsData.wear[3]')
g = rep(g, 'wear: new Array(3).fill(null)', 'wear: new Array(4).fill(null)')
g = rep(g, "createSlots('grid-wear', 3, 'wear', '52px')", "createSlots('grid-wear', 4, 'wear', '52px')")
g = rep(g,
    "const wearHints = suitActive ? ['Занято (Костюм)', 'Торс', 'Занято (Костюм)'] : ['Шлем', 'Торс', 'Штаны'];",
    "const wearHints = suitActive ? ['Занято (Костюм)', 'Торс', 'Занято (Костюм)', 'Занято (Костюм)'] : ['Шлем', 'Торс', 'Поножи', 'Ботинки'];"
)
g = rep(g,
    'for (let i = 0; i < 3; i++) renderSlotElement(gWear[i], slotsData.wear[i], false, wearHints[i]);',
    'for (let i = 0; i < 4; i++) renderSlotElement(gWear[i], slotsData.wear[i], false, wearHints[i]);'
)

g = rep(g,
    "IRON_RECIPES = [['craft-iron-head', 'Железный шлем', 40], ['craft-iron-body', 'Железный нагрудник', 75], ['craft-iron-legs', 'Железные поножи', 55]];",
    "IRON_RECIPES = [['craft-iron-head', 'Железный шлем', 40], ['craft-iron-body', 'Железный нагрудник', 75], ['craft-iron-legs', 'Железные поножи', 55], ['craft-iron-boots', 'Железные ботинки', 35]];"
)

g = rep(g,
    "$('craft-arrows').disabled = !(wood >= 25 && stone >= 10);",
    """$('craft-arrows').disabled = !(wood >= 25 && stone >= 10);
            if ($('craft-res-sulfur')) $('craft-res-sulfur').innerText = getTotalResource('Сера');
            if ($('craft-res-gp')) $('craft-res-gp').innerText = getTotalResource('Порох');
            $('craft-furnace').disabled = !(stone >= 50 && wood >= 20);
            $('craft-pipe').disabled = !(metal >= 25);
            $('craft-gunpowder').disabled = !(getTotalResource('Сера') >= 15 && getTotalResource('Уголь') >= 10);
            $('craft-revolver').disabled = !(wood >= 35 && getTotalResource('Металлическая труба') >= 1 && metal >= 75);
            $('craft-ammo9').disabled = !(getTotalResource('Порох') >= 15 && metal >= 20);
            $('craft-cloth-boots').disabled = !(wood >= 25);
            $('craft-leather-boots').disabled = !(wood >= 40 && stone >= 15);"""
)

# 5. Связки с world_biomes.js и combat_forge.js
g = rep(g,
    'function playSound(type) {',
    'function playSound(type) {\n            if (window.RustCombatForge && RustCombatForge.playRealisticSound(audioCtx, type)) return;'
)
g = rep(g,
    'function getTerrainHeight(x, z) {',
    'function getTerrainHeight(x, z) {\n            if (window.RustWorldBiomes) return RustWorldBiomes.computeDiverseHeight(x, z, mapSize, getCoastRadius, getRoadDistance);'
)
g = rep(g,
    'if (y < -2.5) c.setHex(0x4a5044);',
    'if (window.RustWorldBiomes) { RustWorldBiomes.applyBiomeColor(c, px, pz, y, rd); } else if (y < -2.5) c.setHex(0x4a5044);'
)
g = rep(g,
    'let r = 20, g = 90, b = 140;',
    'let [r, g, b] = window.RustWorldBiomes ? RustWorldBiomes.getMapPixelRGB(wx, wz, th, rd) : [20, 90, 140]; if (!window.RustWorldBiomes)'
)
g = rep(g,
    'function buildRock() {',
    'function buildRock() {\n            if (window.RustCombatForge) return RustCombatForge.buildDetailedRock(THREE, { part, rough, boxG });'
)

# 6. Револьвер в руках, печь, серная руда на карте, ботинки в 3D
g = rep(g,
    'const bowParts = createBowMeshPair();',
    '''const revolverView = window.RustCombatForge ? RustCombatForge.createRevolverMesh(THREE, { part, rough, boxG, cylG, torG, mat }) : { group: new THREE.Group(), cylinder: new THREE.Group(), flash: new THREE.Object3D() };
        const toolRevolver = revolverView.group;
        heldToolGroup.add(toolRevolver);
        const bowParts = createBowMeshPair();'''
)

g = rep(g,
    "toolBow.visible = name === 'Лук';",
    "toolBow.visible = name === 'Лук'; toolRevolver.visible = name === 'Самодельный револьвер';"
)

g = rep(g,
    "const isStone = i % 4 === 0, objId = 'obj_' + i, g = new THREE.Group();",
    "const isStone = i % 4 === 0, isSulfur = isStone && (i % 12 === 0), objId = 'obj_' + i, g = new THREE.Group();"
)
g = rep(g,
    "part(look, rock.ore, nature.ore);",
    "part(look, rock.ore, isSulfur ? mat(0xd9b310, 0.55, 0.25) : nature.ore);"
)
g = rep(g,
    "g.userData = { id: objId, type: 'stone', hp: 200, look };",
    "g.userData = { id: objId, type: isSulfur ? 'sulfur' : 'stone', hp: 200, look };"
)
g = rep(g,
    "const resName = g.userData.type === 'tree' ? 'Дерево' : 'Камень';",
    "const resName = g.userData.type === 'tree' ? 'Дерево' : (g.userData.type === 'sulfur' ? 'Серная руда' : 'Камень');"
)

g = rep(g,
    "if (info.fullBody) expandedWear.push({ set: info.set, slot: 0 }, { set: info.set, slot: 1 }, { set: info.set, slot: 2 });",
    "if (info.fullBody) expandedWear.push({ set: info.set, slot: 0 }, { set: info.set, slot: 1 }, { set: info.set, slot: 2 }, { set: info.set, slot: 3 });"
)

g = rep(g,
    "else part(sh, cylG(0.102, 0.102, 0.045, 10), trim, 0, -0.34, 0);",
    """else part(sh, cylG(0.102, 0.102, 0.045, 10), trim, 0, -0.34, 0);
                    }
                }
                if (info.slot === 3) {
                    for (const knee of [rp.leftKnee, rp.rightKnee]) {
                        const b = on(knee);
                        part(b, cylG(0.088, 0.082, 0.16, 10), main, 0, -0.28, 0);
                        part(b, boxG(0.15, 0.08, 0.24), trim, 0, -0.35, -0.04);"""
)

# 7. Обработчики крафта и стрельбы из револьвера + тик печей
g = rep(g,
    "$('craft-arrows').onclick = () => {",
    """$('craft-furnace').onclick = () => { if (getTotalResource('Камень') >= 50 && getTotalResource('Дерево') >= 20) { consumeResource('Камень', 50); consumeResource('Дерево', 20); addItemToInventory('Малая печь', 1); } };
        $('craft-pipe').onclick = () => { if (getTotalResource('Металл') >= 25) { consumeResource('Металл', 25); addItemToInventory('Металлическая труба', 1); } };
        $('craft-gunpowder').onclick = () => { if (getTotalResource('Сера') >= 15 && getTotalResource('Уголь') >= 10) { consumeResource('Сера', 15); consumeResource('Уголь', 10); addItemToInventory('Порох', 10); } };
        $('craft-revolver').onclick = () => { if (getTotalResource('Дерево') >= 35 && getTotalResource('Металлическая труба') >= 1 && getTotalResource('Металл') >= 75) { consumeResource('Дерево', 35); consumeResource('Металлическая труба', 1); consumeResource('Металл', 75); addItemToInventory('Самодельный револьвер', 1); } };
        $('craft-ammo9').onclick = () => { if (getTotalResource('Порох') >= 15 && getTotalResource('Металл') >= 20) { consumeResource('Порох', 15); consumeResource('Металл', 20); addItemToInventory('Патроны 9мм', 10); } };
        $('craft-cloth-boots').onclick = () => { if (getTotalResource('Дерево') >= 25) { consumeResource('Дерево', 25); addItemToInventory('Тканевые ботинки', 1); } };
        $('craft-leather-boots').onclick = () => { if (getTotalResource('Дерево') >= 40 && getTotalResource('Камень') >= 15) { consumeResource('Дерево', 40); consumeResource('Камень', 15); addItemToInventory('Кожаные ботинки', 1); } };
        $('craft-arrows').onclick = () => {"""
)

g = rep(g,
    "if (e.code === 'KeyR' && window.RustBuilding) RustBuilding.rotatePiece();",
    """if (e.code === 'KeyR') {
                    if (getActiveHeldItemName() === 'Самодельный револьвер') {
                        if (revolverReloadTimer <= 0 && revolverAmmo < REVOLVER_MAX_AMMO && getTotalResource('Патроны 9мм') > 0) {
                            isAimingRevolver = false; revolverReloadTimer = REVOLVER_RELOAD_TIME; playSound('revolver_reload');
                        }
                    } else if (window.RustBuilding) RustBuilding.rotatePiece();
                }"""
)

g = rep(g,
    "if (wName === 'Факел' && (e.button === 0 || e.button === 2)) {",
    """if (wName === 'Самодельный револьвер') {
                if (e.button === 2) { isAimingRevolver = true; return; }
                if (e.button === 0 && revolverReloadTimer <= 0 && performance.now() - lastRevolverShot >= REVOLVER_FIRE_COOLDOWN) {
                    lastRevolverShot = performance.now();
                    if (revolverAmmo <= 0) { playSound('revolver_dry'); return; }
                    revolverAmmo--; revolverKick = 1; muzzleFlashTimer = 0.055; revolverView.flash.visible = true; revolverView.cylinder.rotation.z += Math.PI / 4;
                    playSound('revolver_shoot');
                    if (window.RustVFX) RustVFX.addShake(0.085);
                    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
                    const pBoxes = Array.from(remotePlayers.values()).filter(rp => !rp.isDead).flatMap(rp => rp.hitboxes);
                    const pHits = raycaster.intersectObjects(pBoxes);
                    if (pHits.length && pHits[0].distance <= 140 && pHits[0].object.userData.playerId) {
                        showHitmarker();
                        if (window.RustVFX) RustVFX.spawnBloodHit(pHits[0].point);
                        channel.postMessage({ type: 'hit_player', server: currentServerId, id: myId, targetId: pHits[0].object.userData.playerId, damage: 45, attackerName: myName, weapon: 'Самодельный револьвер' });
                    }
                    return;
                }
            }
            if (wName === 'Факел' && (e.button === 0 || e.button === 2)) {"""
)

g = rep(g,
    "if (e.button === 0 && isDrawingBow) {",
    "if (e.button === 2) isAimingRevolver = false;\n            if (e.button === 0 && isDrawingBow) {"
)

# 8. Фикс замирания персонажа при открытии Tab или радиального круга + тик печей
g = rep(g,
    "if (e.code === 'Space' && isGrounded && document.pointerLockElement && !isDead && !isInvOpen && !isMapOpen && !isChatOpen) {",
    "if (e.code === 'Space' && isGrounded && isGameStarted && !isDead && !isInvOpen && !isMapOpen && !isChatOpen) {"
)

g = rep(g,
    "if (document.pointerLockElement && !isDead && !isInvOpen && !isMapOpen && !isChatOpen) {",
    """if (muzzleFlashTimer > 0) { muzzleFlashTimer -= dt; if (muzzleFlashTimer <= 0) revolverView.flash.visible = false; }
            if (revolverReloadTimer > 0) {
                revolverReloadTimer = Math.max(0, revolverReloadTimer - dt);
                if (revolverReloadTimer === 0) {
                    const load = Math.min(REVOLVER_MAX_AMMO - revolverAmmo, getTotalResource('Патроны 9мм'));
                    if (load > 0) { consumeResource('Патроны 9мм', load); revolverAmmo += load; }
                }
            }
            const ammoHud = $('weapon-ammo-hud');
            if (ammoHud) {
                if (getActiveHeldItemName() === 'Самодельный револьвер') {
                    ammoHud.style.display = 'flex';
                    $('ammo-weapon-name').textContent = revolverReloadTimer > 0 ? 'Перезарядка...' : 'Револьвер (9мм)';
                    $('ammo-count-val').textContent = `${revolverAmmo} / ${getTotalResource('Патроны 9мм')}`;
                } else ammoHud.style.display = 'none';
            }
            if (window.RustCombatForge) {
                RustCombatForge.tickFurnaces(worldContainers, dt, MAX_STACK, {
                    onExtinguish: c => { const bId = c.id.replace('furnace_inv_', ''); if (window.RustBuilding) RustBuilding.setFurnaceLitVisuals(bId, false); },
                    onSync: c => { if (openedContainerId === c.id) renderOpenedContainer(); }
                });
            }
            if (isGameStarted && !isDead && !isInvOpen && !isMapOpen && !isChatOpen && (!window.RustBuilding || !RustBuilding.isPinOpen || !RustBuilding.isPinOpen())) {"""
)

with open('game.html', 'w', encoding='utf-8') as f:
    f.write(g)

print("УСПЕХ! game.html полностью пропатчен и связан с world_biomes.js и combat_forge.js.")
