with open('game.html', 'r', encoding='utf-8') as f:
    g = f.read()

# 1. Чиним строку 420 (убираем лишнюю вставку в ITEM_ICONS и добавляем 'Винтовочные патроны' в STACKABLE_ITEMS)
g = g.replace(
    "'Самодельный револьвер': '🔫', 'Патроны 9мм', 'Винтовочные патроны': '🔸', 'Штурмовой автомат': '🪖', 'Винтовочные патроны': '🔹',",
    "'Самодельный револьвер': '🔫', 'Патроны 9мм': '🔸', 'Штурмовой автомат': '🪖', 'Винтовочные патроны': '🔹',"
)
g = g.replace(
    "const STACKABLE_ITEMS = new Set(['Дерево', 'Камень', 'Стрела', 'Металл', 'Серная руда', 'Сера', 'Уголь', 'Порох', 'Металлическая труба', 'Патроны 9мм']);",
    "const STACKABLE_ITEMS = new Set(['Дерево', 'Камень', 'Стрела', 'Металл', 'Серная руда', 'Сера', 'Уголь', 'Порох', 'Металлическая труба', 'Патроны 9мм', 'Винтовочные патроны']);"
)

# 2. Убираем старый переход в главное меню по клавише M (теперь M отвечает только за мод-меню)
old_m_handler = """            if (e.code === 'KeyM' && isGameStarted && !isDead && !isChatOpen && !isInvOpen && !isMapOpen) {
                if (document.pointerLockElement) document.exitPointerLock(); mainMenu.style.display = 'flex'; gameUI.style.display = 'none';
            }"""
g = g.replace(old_m_handler, "")

# 3. Не даём персонажу двигаться, пока открыто мод-меню
g = g.replace(
    "if (isGameStarted && !isDead && !isInvOpen && !isMapOpen && !isChatOpen && (!window.RustBuilding || !RustBuilding.isPinOpen || !RustBuilding.isPinOpen())) {",
    "if (isGameStarted && !isDead && !isInvOpen && !isMapOpen && !isChatOpen && (!window.RustModMenu || !RustModMenu.isOpen()) && (!window.RustBuilding || !RustBuilding.isPinOpen || !RustBuilding.isPinOpen())) {"
)

with open('game.html', 'w', encoding='utf-8') as f:
    f.write(g)

print("Готово! Синтаксис на 420-й строке исправлен, клавиша M больше не выбрасывает в меню серверов.")
