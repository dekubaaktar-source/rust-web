window.RustModMenu = (() => {
    let isOpen = false, panelEl = null, gridEl = null, searchEl = null, deps = null;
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

    function buildUI() {
        if (panelEl) return;
        const style = document.createElement('style');
        style.textContent = `
            #rust-mod-menu { position: fixed; inset: 0; background: rgba(10,10,12,0.82); backdrop-filter: blur(4px); display: none; align-items: center; justify-content: center; z-index: 9999; font-family: 'Segoe UI', sans-serif; }
            .mod-window { width: 720px; max-width: 94vw; max-height: 84vh; background: #18191c; border: 2px solid #ce422b; border-radius: 6px; display: flex; flex-direction: column; box-shadow: 0 18px 50px rgba(0,0,0,0.85); overflow: hidden; }
            .mod-header { padding: 14px 18px; background: #202226; border-bottom: 1px solid #333; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
            .mod-header h2 { font-size: 17px; color: #fff; margin: 0; }
            .mod-header span { color: #ce422b; }
            .mod-search { background: #111; border: 1px solid #444; color: #fff; padding: 6px 10px; border-radius: 4px; font-size: 13px; width: 220px; outline: none; }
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
                    <h2>🛠️ <span>MOD MENU</span> — Все предметы (M — закрыть)</h2>
                    <input type="text" class="mod-search" id="mod-search-input" placeholder="Поиск предмета...">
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

    function open() { buildUI(); isOpen = true; renderItems(searchEl.value); panelEl.style.display = 'flex'; if (document.pointerLockElement) document.exitPointerLock(); setTimeout(() => searchEl.focus(), 20); }
    function close() { isOpen = false; if (panelEl) panelEl.style.display = 'none'; if (deps?.canLockPointer?.()) document.body.requestPointerLock(); }
    function toggle() { isOpen ? close() : open(); }

    function init(config) {
        deps = config;
        window.addEventListener('keydown', e => {
            if (!deps?.isGameStarted?.()) return;
            if (document.activeElement?.tagName === 'INPUT' && document.activeElement !== searchEl) return;
            if (e.code === 'KeyM') { e.preventDefault(); toggle(); }
            else if (e.code === 'Escape' && isOpen) { e.preventDefault(); e.stopImmediatePropagation(); close(); }
        }, true);
    }
    return { init, open, close, toggle, isOpen: () => isOpen };
})();
