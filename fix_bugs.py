with open('game.html', 'r', encoding='utf-8') as f:
    g = f.read()

# 1. Чиним возможную синтаксическую ошибку от прошлого патча fix_ads.py
broken_block = """            const isAimingNow = (toolRevolver.visible && isAimingRevolver && revolverReloadTimer <= 0) || (toolRifle.visible && isAimingRifle && rifleReloadTimer <= 0);
            const chEl = document.getElementById('crosshair');
            if (chEl) chEl.style.transform = isAimingNow ? 'translate(-50%, -50%) scale(0.55)' : 'translate(-50%, -50%) scale(1)';
            if (toolRevolver.visible || toolRifle.visible) {
                const targetFov = isAimingNow ? 54 : 75;
                if (Math.abs(camera.fov - targetFov) > 0.05) {
                    camera.fov += (targetFov - camera.fov) * dt * 11;
                    camera.updateProjectionMatrix();
                }
            } else if (toolBow.visible) {"""

if broken_block in g:
    g = g.replace(broken_block, "            if (toolBow.visible) {", 1)

# 2. Безопасно добавляем зум камеры на ПКМ перед обновлением рук в animate()
clean_ads_zoom = """            const isAimingGun = (typeof toolRevolver !== 'undefined' && toolRevolver.visible && isAimingRevolver && revolverReloadTimer <= 0) || (typeof toolRifle !== 'undefined' && toolRifle.visible && isAimingRifle && rifleReloadTimer <= 0);
            const chEl = document.getElementById('crosshair');
            if (chEl) chEl.style.transform = isAimingGun ? 'translate(-50%, -50%) scale(0.55)' : 'translate(-50%, -50%) scale(1)';
            const targetFov = isAimingGun ? 54 : (isDrawingBow ? 75 - bowCharge * 12 : 75);
            if (Math.abs(camera.fov - targetFov) > 0.05) {
                camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 11);
                camera.updateProjectionMatrix();
            }
            updateViewmodel(dt, time, isMoving);"""

if 'isAimingGun' not in g:
    g = g.replace('            updateViewmodel(dt, time, isMoving);', clean_ads_zoom, 1)

# 3. Запрещаем Escape выбрасывать на экран выбора серверов, если открыто мод-меню
g = g.replace(
    "if (e.code === 'Escape' && isGameStarted) {",
    "if (e.code === 'Escape' && window.RustModMenu && RustModMenu.isOpen()) { RustModMenu.close(); return; }\n            if (e.code === 'Escape' && isGameStarted) {",
    1
)

with open('game.html', 'w', encoding='utf-8') as f:
    f.write(g)

# 4. В mod_menu.js блокируем всплытие Escape (stopImmediatePropagation) и не даём кнопкам перехватывать фокус
with open('mod_menu.js', 'r', encoding='utf-8') as f:
    mm = f.read()

mm = mm.replace(
    "else if (e.code === 'Escape' && isOpen) { e.preventDefault(); close(); }",
    "else if (e.code === 'Escape' && isOpen) { e.preventDefault(); e.stopImmediatePropagation(); close(); }",
    1
)
mm = mm.replace(
    "window.addEventListener('keydown', e => {",
    "window.addEventListener('keydown', e => {",
    1
)
# Используем capture: true, чтобы mod_menu перехватывал Escape раньше game.html
mm = mm.replace(
    "        });\n    }\n    return { init",
    "        }, true);\n    }\n    return { init",
    1
)

with open('mod_menu.js', 'w', encoding='utf-8') as f:
    f.write(mm)

print('Готово! Ошибка запуска исправлена, закрытие мод-меню больше не выбрасывает на выбор серверов.')
