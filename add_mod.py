with open('game.html', 'r', encoding='utf-8') as f:
    g = f.read()

hook = """
    <script src="mod_menu.js"></script>
    <script>
        if (window.RustModMenu) {
            RustModMenu.init({
                icons: typeof ITEM_ICONS !== 'undefined' ? ITEM_ICONS : {},
                clothing: typeof CLOTHING !== 'undefined' ? CLOTHING : {},
                isStackable: typeof isStackable === 'function' ? isStackable : () => false,
                giveItem: (name, count) => { if (typeof addItemToInventory === 'function') addItemToInventory(name, count); },
                toast: (msg, col) => { if (typeof showToast === 'function') showToast(msg, col); },
                isGameStarted: () => typeof isGameStarted !== 'undefined' && isGameStarted && !isDead,
                canLockPointer: () => typeof isGameStarted !== 'undefined' && isGameStarted && !isDead && !isInvOpen && !isMapOpen && !isChatOpen,
                healFull: () => { if (typeof myHp !== 'undefined') { myHp = 100; if (typeof updateVitalsUI === 'function') updateVitalsUI(); showToast('HP: 100!', '#4caf50'); } }
            });
        }
    </script>
</body>"""

if 'mod_menu.js' not in g:
    g = g.replace('</body>', hook, 1)
    with open('game.html', 'w', encoding='utf-8') as f:
        f.write(g)
print('OK: mod_menu.js создан и подключён в game.html!')
