with open('combat_forge.js', 'r', encoding='utf-8') as f:
    cf = f.read()

# 1. Добавляем звук автомата и 3D-модель Штурмового автомата в combat_forge.js
rifle_code = """
    function createAssaultRifleMesh(THREE, helpers) {
        const { part, rough, boxG, cylG, mat } = helpers;
        const g = new THREE.Group();
        const steel = new THREE.MeshStandardMaterial({ color: 0x3b3f46, metalness: 0.8, roughness: 0.38, flatShading: true });
        const darkMetal = new THREE.MeshStandardMaterial({ color: 0x222428, metalness: 0.85, roughness: 0.45, flatShading: true });
        const wood = new THREE.MeshStandardMaterial({ color: 0x6e4324, roughness: 0.88, flatShading: true });
        const rustMetal = new THREE.MeshStandardMaterial({ color: 0x5c4738, metalness: 0.65, roughness: 0.55, flatShading: true });

        // Приклад (дерево с металлическим затыльником)
        const stock = part(g, rough(boxG(0.036, 0.085, 0.19, 2, 2, 3), 0.06, 41), wood, 0, -0.025, 0.17, -0.14, 0, 0);
        part(g, boxG(0.038, 0.088, 0.015), darkMetal, 0, -0.038, 0.265, -0.14, 0, 0);

        // Рукоятка и спусковая скоба
        part(g, rough(boxG(0.032, 0.095, 0.042), 0.05, 19), wood, 0, -0.055, 0.045, 0.26, 0, 0);
        part(g, boxG(0.024, 0.022, 0.045), darkMetal, 0, -0.028, -0.005);

        // Ствольная коробка и крышка
        part(g, boxG(0.042, 0.056, 0.21), steel, 0, 0.012, -0.015);
        part(g, cylG(0.021, 0.021, 0.205, 10), rustMetal, 0, 0.036, -0.015, Math.PI / 2);
        part(g, boxG(0.012, 0.014, 0.032), darkMetal, 0.024, 0.024, -0.03); // затвор

        // Изогнутый рожок (магазин на 30 патронов)
        const mag1 = part(g, boxG(0.030, 0.09, 0.048), darkMetal, 0, -0.052, -0.058, -0.22, 0, 0);
        const mag2 = part(g, boxG(0.029, 0.085, 0.046), rustMetal, 0, -0.125, -0.085, -0.42, 0, 0);

        // Деревянное цевьё и газовая трубка
        part(g, rough(boxG(0.044, 0.046, 0.145, 2, 2, 2), 0.06, 77), wood, 0, 0.006, -0.185);
        part(g, cylG(0.012, 0.012, 0.145, 10), darkMetal, 0, 0.034, -0.185, Math.PI / 2);

        // Длинный ствол, мушка и дульный тормоз-компенсатор
        part(g, cylG(0.010, 0.011, 0.19, 10), steel, 0, 0.016, -0.335, Math.PI / 2);
        part(g, boxG(0.008, 0.026, 0.016), darkMetal, 0, 0.034, -0.395); // стойка мушки
        part(g, cylG(0.013, 0.013, 0.038, 10), darkMetal, 0, 0.016, -0.435, Math.PI / 2); // ДТК

        // Дульная вспышка
        const flash = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.055, 0),
            new THREE.MeshBasicMaterial({ color: 0xffc43b, transparent: true, opacity: 0.92 })
        );
        flash.scale.set(1.3, 1.3, 2.7);
        flash.position.set(0, 0.016, -0.47);
        flash.visible = false;
        g.add(flash);

        return { group: g, flash };
    }
"""

if 'createAssaultRifleMesh' not in cf:
    cf = cf.replace(
        "if (type === 'revolver_shoot') {",
        """if (type === 'rifle_shoot') {
            playTone(audioCtx, t, 0.11, 'sawtooth', 230, 48, 0.52);
            playTone(audioCtx, t, 0.07, 'sine', 145, 34, 0.62);
            playNoiseBurst(audioCtx, t, 0.18, 'bandpass', 2200, 420, 0.78, 0.9);
            playNoiseBurst(audioCtx, t + 0.015, 0.42, 'lowpass', 1100, 160, 0.32, 0.7);
            return true;
        }
        if (type === 'revolver_shoot') {""",
        1
    )
    cf = cf.replace('return {\n        playRealisticSound,', rifle_code + '\n    return {\n        playRealisticSound, createAssaultRifleMesh,', 1)
    with open('combat_forge.js', 'w', encoding='utf-8') as f:
        f.write(cf)

with open('game.html', 'r', encoding='utf-8') as f:
    g = f.read()

# 2. Добавляем иконки, стаки и переменные для Автомата и Винтовочных патронов 5.56 (только для автомата!)
g = g.replace(
    "'Самодельный револьвер': '🔫', 'Патроны 9мм': '🔸',",
    "'Самодельный револьвер': '🔫', 'Патроны 9мм': '🔸', 'Штурмовой автомат': '🪖', 'Винтовочные патроны': '🔹',",
    1
)
g = g.replace(
    "'Патроны 9мм'",
    "'Патроны 9мм', 'Винтовочные патроны'",
    1
)
g = g.replace(
    "let revolverAmmo = 0, revolverReloadTimer = 0, lastRevolverShot = 0, isAimingRevolver = false, revolverKick = 0, muzzleFlashTimer = 0;",
    """let revolverAmmo = 0, revolverReloadTimer = 0, lastRevolverShot = 0, isAimingRevolver = false, revolverKick = 0, muzzleFlashTimer = 0;
        const RIFLE_MAX_AMMO = 30, RIFLE_RELOAD_TIME = 2.15, RIFLE_FIRE_COOLDOWN = 115;
        let rifleAmmo = 0, rifleReloadTimer = 0, lastRifleShot = 0, isAimingRifle = false, rifleKick = 0, isFiringAuto = false;
        let recoilPitch = 0, recoilYaw = 0;""",
    1
)

# 3. Карточки крафта для Штурмового автомата и Винтовочных патронов (только для автомата)
g = g.replace(
    '<div class="craft-row-card">\n                            <div class="craft-item-left"><div class="craft-big-icon">🏹</div>',
    '''<div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🪖</div><div class="craft-item-info"><h4>Штурмовой автомат</h4><p>Автоматическая винтовка на 30 патронов (использует только Винтовочные патроны).</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">🌲 80 Дерева<br>🔩 2 Трубы<br>⚙️ 150 Металла</div><button class="btn-craft-action" id="craft-rifle">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🔹</div><div class="craft-item-info"><h4>Винтовочные патроны (x20)</h4><p>Патроны калибра 5.56. Подходят только для Штурмового автомата.</p></div></div>
                            <div class="craft-item-right"><div class="craft-cost">💥 25 Пороха<br>⚙️ 30 Металла</div><button class="btn-craft-action" id="craft-ammo556">Скрафтить</button></div>
                        </div>
                        <div class="craft-row-card">
                            <div class="craft-item-left"><div class="craft-big-icon">🏹</div>''',
    1
)

g = g.replace(
    "$('craft-ammo9').disabled = !(getTotalResource('Порох') >= 15 && metal >= 20);",
    """$('craft-ammo9').disabled = !(getTotalResource('Порох') >= 15 && metal >= 20);
            $('craft-rifle').disabled = !(wood >= 80 && getTotalResource('Металлическая труба') >= 2 && metal >= 150);
            $('craft-ammo556').disabled = !(getTotalResource('Порох') >= 25 && metal >= 30);""",
    1
)

g = g.replace(
    "$('craft-arrows').onclick = () => {",
    """$('craft-rifle').onclick = () => { if (getTotalResource('Дерево') >= 80 && getTotalResource('Металлическая труба') >= 2 && getTotalResource('Металл') >= 150) { consumeResource('Дерево', 80); consumeResource('Металлическая труба', 2); consumeResource('Металл', 150); addItemToInventory('Штурмовой автомат', 1); } };
        $('craft-ammo556').onclick = () => { if (getTotalResource('Порох') >= 25 && getTotalResource('Металл') >= 30) { consumeResource('Порох', 25); consumeResource('Металл', 30); addItemToInventory('Винтовочные патроны', 20); } };
        $('craft-arrows').onclick = () => {""",
    1
)

# 4. 3D-модель автомата в руках
g = g.replace(
    "heldToolGroup.add(toolRevolver);",
    """heldToolGroup.add(toolRevolver);
        const rifleView = (window.RustCombatForge && RustCombatForge.createAssaultRifleMesh) ? RustCombatForge.createAssaultRifleMesh(THREE, { part, rough, boxG, cylG, mat }) : { group: new THREE.Group(), flash: new THREE.Object3D() };
        const toolRifle = rifleView.group;
        heldToolGroup.add(toolRifle);""",
    1
)
g = g.replace(
    "toolRevolver.visible = name === 'Самодельный револьвер';",
    "toolRevolver.visible = name === 'Самодельный револьвер'; toolRifle.visible = name === 'Штурмовой автомат';",
    1
)

# 5. Поднимаем револьвер выше в кадре + добавляем позицию автомата + отдача камеры
g = g.replace(
    "py = (ads ? -0.095 : -0.19) - rel * 0.09 + kick * 0.025;",
    "py = (ads ? -0.072 : -0.135) - rel * 0.08 + kick * 0.022;",
    1
)

# Добавляем блок позиционирования автомата в updateViewmodel
g = g.replace(
    "revolverKick = Math.max(0, revolverKick - dt * 6.5);",
    """revolverKick = Math.max(0, revolverKick - dt * 6.5);
            rifleKick = Math.max(0, rifleKick - dt * 9.0);
            if (toolRifle.visible) {
                const kick = Math.sin(rifleKick * Math.PI) * rifleKick;
                const rel = rifleReloadTimer > 0 ? Math.sin((1 - rifleReloadTimer / RIFLE_RELOAD_TIME) * Math.PI) : 0;
                const ads = isAimingRifle && rifleReloadTimer <= 0 ? 1 : 0;
                px = (ads ? 0.0 : 0.24) - rel * 0.05;
                py = (ads ? -0.068 : -0.13) - rel * 0.08 + kick * 0.018;
                pz = (ads ? -0.32 : -0.38) + kick * 0.065;
                rx = (ads ? 0.005 : 0.02) + kick * 0.16 - rel * 0.38;
                ry = ads ? 0.0 : 0.05;
                rz = (ads ? 0.0 : 0.03) + rel * 0.45;
            } else""",
    1
)

# 6. Перезарядка (R) и стрельба с отдачей и маленьким разбросом для Револьвера (9мм) и Автомата (5.56)
g = g.replace(
    """if (getActiveHeldItemName() === 'Самодельный револьвер') {
                        if (revolverReloadTimer <= 0 && revolverAmmo < REVOLVER_MAX_AMMO && getTotalResource('Патроны 9мм') > 0) {
                            isAimingRevolver = false; revolverReloadTimer = REVOLVER_RELOAD_TIME; playSound('revolver_reload');
                        }
                    } else if (window.RustBuilding) RustBuilding.rotatePiece();""",
    """const heldW = getActiveHeldItemName();
                    if (heldW === 'Самодельный револьвер') {
                        if (revolverReloadTimer <= 0 && revolverAmmo < REVOLVER_MAX_AMMO && getTotalResource('Патроны 9мм') > 0) {
                            isAimingRevolver = false; revolverReloadTimer = REVOLVER_RELOAD_TIME; playSound('revolver_reload');
                        }
                    } else if (heldW === 'Штурмовой автомат') {
                        if (rifleReloadTimer <= 0 && rifleAmmo < RIFLE_MAX_AMMO && getTotalResource('Винтовочные патроны') > 0) {
                            isAimingRifle = false; isFiringAuto = false; rifleReloadTimer = RIFLE_RELOAD_TIME; playSound('revolver_reload');
                        }
                    } else if (window.RustBuilding) RustBuilding.rotatePiece();""",
    1
)

# Обновляем выстрел револьвера (маленький разброс + отдача камеры) и добавляем стрельбу автомата
old_rev_fire = """                    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
                    const pBoxes = Array.from(remotePlayers.values()).filter(rp => !rp.isDead).flatMap(rp => rp.hitboxes);
                    const pHits = raycaster.intersectObjects(pBoxes);
                    if (pHits.length && pHits[0].distance <= 140 && pHits[0].object.userData.playerId) {
                        showHitmarker();
                        if (window.RustVFX) RustVFX.spawnBloodHit(pHits[0].point);
                        channel.postMessage({ type: 'hit_player', server: currentServerId, id: myId, targetId: pHits[0].object.userData.playerId, damage: 45, attackerName: myName, weapon: 'Самодельный револьвер' });
                    }"""

new_rev_fire = """                    const spread = isAimingRevolver ? 0.004 : 0.016;
                    raycaster.setFromCamera(new THREE.Vector2((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread), camera);
                    recoilPitch += isAimingRevolver ? 0.032 : 0.048;
                    recoilYaw += (Math.random() - 0.5) * 0.018;
                    const pBoxes = Array.from(remotePlayers.values()).filter(rp => !rp.isDead).flatMap(rp => rp.hitboxes);
                    const pHits = raycaster.intersectObjects(pBoxes);
                    if (pHits.length && pHits[0].distance <= 140 && pHits[0].object.userData.playerId) {
                        showHitmarker();
                        if (window.RustVFX) RustVFX.spawnBloodHit(pHits[0].point);
                        channel.postMessage({ type: 'hit_player', server: currentServerId, id: myId, targetId: pHits[0].object.userData.playerId, damage: 45, attackerName: myName, weapon: 'Самодельный револьвер' });
                    }"""
g = g.replace(old_rev_fire, new_rev_fire, 1)

g = g.replace(
    "if (wName === 'Факел' && (e.button === 0 || e.button === 2)) {",
    """if (wName === 'Штурмовой автомат') {
                if (e.button === 2) { isAimingRifle = true; return; }
                if (e.button === 0) { isFiringAuto = true; return; }
            }
            if (wName === 'Факел' && (e.button === 0 || e.button === 2)) {""",
    1
)

g = g.replace(
    "if (e.button === 2) isAimingRevolver = false;",
    "if (e.button === 2) { isAimingRevolver = false; isAimingRifle = false; }\n            if (e.button === 0) isFiringAuto = false;",
    1
)

# 7. Автоматическая стрельба очередью, отдача камеры и HUD патронов в цикле animate()
auto_fire_loop = """            if (recoilPitch > 0 || Math.abs(recoilYaw) > 0.0001) {
                const stepP = recoilPitch * Math.min(1, dt * 16);
                const stepY = recoilYaw * Math.min(1, dt * 16);
                pitch = Math.min(Math.PI / 2 - 0.05, pitch + stepP);
                yaw += stepY;
                recoilPitch -= stepP;
                recoilYaw -= stepY;
            }
            if (muzzleFlashTimer > 0) {
                muzzleFlashTimer -= dt;
                if (muzzleFlashTimer <= 0) { revolverView.flash.visible = false; rifleView.flash.visible = false; }
            }
            if (rifleReloadTimer > 0) {
                rifleReloadTimer = Math.max(0, rifleReloadTimer - dt);
                if (rifleReloadTimer === 0) {
                    const load = Math.min(RIFLE_MAX_AMMO - rifleAmmo, getTotalResource('Винтовочные патроны'));
                    if (load > 0) { consumeResource('Винтовочные патроны', load); rifleAmmo += load; }
                }
            }
            if (isFiringAuto && getActiveHeldItemName() === 'Штурмовой автомат' && !isDead && !isInvOpen && !isMapOpen && !isChatOpen && rifleReloadTimer <= 0) {
                if (performance.now() - lastRifleShot >= RIFLE_FIRE_COOLDOWN) {
                    lastRifleShot = performance.now();
                    if (rifleAmmo <= 0) {
                        isFiringAuto = false;
                        playSound('revolver_dry');
                    } else {
                        rifleAmmo--; rifleKick = 1; muzzleFlashTimer = 0.04; rifleView.flash.visible = true;
                        playSound('rifle_shoot');
                        if (window.RustVFX) RustVFX.addShake(0.055);
                        const spread = isAimingRifle ? 0.005 : 0.019;
                        raycaster.setFromCamera(new THREE.Vector2((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread), camera);
                        recoilPitch += isAimingRifle ? 0.022 : 0.034;
                        recoilYaw += (Math.random() - 0.5) * 0.022;
                        const pBoxes = Array.from(remotePlayers.values()).filter(rp => !rp.isDead).flatMap(rp => rp.hitboxes);
                        const pHits = raycaster.intersectObjects(pBoxes);
                        if (pHits.length && pHits[0].distance <= 170 && pHits[0].object.userData.playerId) {
                            showHitmarker();
                            if (window.RustVFX) RustVFX.spawnBloodHit(pHits[0].point);
                            channel.postMessage({ type: 'hit_player', server: currentServerId, id: myId, targetId: pHits[0].object.userData.playerId, damage: 34, attackerName: myName, weapon: 'Штурмовой автомат' });
                        }
                    }
                }
            }"""

g = g.replace(
    "if (muzzleFlashTimer > 0) { muzzleFlashTimer -= dt; if (muzzleFlashTimer <= 0) revolverView.flash.visible = false; }",
    auto_fire_loop,
    1
)

g = g.replace(
    """                if (getActiveHeldItemName() === 'Самодельный револьвер') {
                    ammoHud.style.display = 'flex';
                    $('ammo-weapon-name').textContent = revolverReloadTimer > 0 ? 'Перезарядка...' : 'Револьвер (9мм)';
                    $('ammo-count-val').textContent = `${revolverAmmo} / ${getTotalResource('Патроны 9мм')}`;
                } else ammoHud.style.display = 'none';""",
    """                const curW = getActiveHeldItemName();
                if (curW === 'Самодельный револьвер') {
                    ammoHud.style.display = 'flex';
                    $('ammo-weapon-name').textContent = revolverReloadTimer > 0 ? 'Перезарядка...' : 'Револьвер (9мм)';
                    $('ammo-count-val').textContent = `${revolverAmmo} / ${getTotalResource('Патроны 9мм')}`;
                } else if (curW === 'Штурмовой автомат') {
                    ammoHud.style.display = 'flex';
                    $('ammo-weapon-name').textContent = rifleReloadTimer > 0 ? 'Перезарядка...' : 'Автомат (5.56)';
                    $('ammo-count-val').textContent = `${rifleAmmo} / ${getTotalResource('Винтовочные патроны')}`;
                } else ammoHud.style.display = 'none';""",
    1
)

with open('game.html', 'w', encoding='utf-8') as f:
    f.write(g)

# 8. Добавляем Автомат и Винтовочные патроны в mod_menu.js
if __import__('os').path.exists('mod_menu.js'):
    with open('mod_menu.js', 'r', encoding='utf-8') as f:
        mm = f.read()
    if 'Штурмовой автомат' not in mm:
        mm = mm.replace(
            "'Самодельный револьвер', 'Патроны 9мм',",
            "'Самодельный револьвер', 'Патроны 9мм', 'Штурмовой автомат', 'Винтовочные патроны',",
            1
        )
        with open('mod_menu.js', 'w', encoding='utf-8') as f:
            f.write(mm)

print('Готово! Револьвер поднят, добавлены отдача, разброс, Штурмовой автомат и Винтовочные патроны 5.56.')
