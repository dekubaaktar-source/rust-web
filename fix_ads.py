with open('game.html', 'r', encoding='utf-8') as f:
    g = f.read()

# 1. Выравниваем револьвер и автомат точно по центру прицела при зажатии ПКМ
g = g.replace(
    "py = (ads ? -0.072 : -0.135) - rel * 0.08 + kick * 0.022;",
    "py = (ads ? -0.056 : -0.135) - rel * 0.08 + kick * 0.022;",
    1
)
g = g.replace(
    "py = (ads ? -0.068 : -0.13) - rel * 0.08 + kick * 0.018;",
    "py = (ads ? -0.046 : -0.13) - rel * 0.08 + kick * 0.018;",
    1
)

# 2. Добавляем плавный зум камеры (FOV) при прицеливании на ПКМ для револьвера и автомата
ads_zoom_code = """            const isAimingNow = (toolRevolver.visible && isAimingRevolver && revolverReloadTimer <= 0) || (toolRifle.visible && isAimingRifle && rifleReloadTimer <= 0);
            const chEl = document.getElementById('crosshair');
            if (chEl) chEl.style.transform = isAimingNow ? 'translate(-50%, -50%) scale(0.55)' : 'translate(-50%, -50%) scale(1)';
            if (toolRevolver.visible || toolRifle.visible) {
                const targetFov = isAimingNow ? 54 : 75;
                if (Math.abs(camera.fov - targetFov) > 0.05) {
                    camera.fov += (targetFov - camera.fov) * dt * 11;
                    camera.updateProjectionMatrix();
                }
            } else"""

g = g.replace("            if (toolBow.visible) {", ads_zoom_code + " if (toolBow.visible) {", 1)

with open('game.html', 'w', encoding='utf-8') as f:
    f.write(g)

print('Готово! Прицел на ПКМ для револьвера и автомата настроен.')
