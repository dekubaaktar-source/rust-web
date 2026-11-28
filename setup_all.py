with open('game.html', 'r', encoding='utf-8') as f:
    g = f.read()

if 'mod_menu.js' not in g:
    g = g.replace(
        '<script src="building.js"></script>',
        '<script src="building.js"></script>\n    <script src="world_biomes.js"></script>\n    <script src="mod_menu.js"></script>',
        1
    )

init_code = """
        if (window.RustModMenu) {
            RustModMenu.init({
                icons: ITEM_ICONS,
                clothing: CLOTHING,
                isStackable,
                giveItem: (name, count) => addItemToInventory(name, count),
                toast: showToast,
                isGameStarted: () => isGameStarted && !isDead,
                canLockPointer: () => isGameStarted && !isDead && !isInvOpen && !isMapOpen && !isChatOpen,
                healFull: () => { myHp = 100; updateVitalsUI(); showToast('HP восстановлено до 100!', '#4caf50'); },
                teleport: (tx, tz) => {
                    camera.position.set(tx, getTerrainHeight(tx, tz) + 2.2, tz);
                    velocityY = 0;
                    showToast(`Телепорт в (${tx}, ${tz})`, '#4caf50');
                }
            });
        }
"""

if 'RustModMenu.init' not in g:
    g = g.replace('buildInventoryDOM(); renderAllInventories();', 'buildInventoryDOM(); renderAllInventories();\n' + init_code, 1)

g = g.replace(
    'if (isGameStarted && !isDead && !isInvOpen && !isMapOpen && !isChatOpen',
    'if (isGameStarted && !isDead && !isInvOpen && !isMapOpen && !isChatOpen && (!window.RustModMenu || !RustModMenu.isOpen())'
)

with open('game.html', 'w', encoding='utf-8') as f:
    f.write(g)

print('Готово! world_biomes.js и mod_menu.js (клавиша M) созданы и подключены.')
