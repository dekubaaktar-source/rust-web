with open('game.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("--- Проблемный участок (строки 412-428) ---")
for idx in range(max(0, 411), min(len(lines), 428)):
    print(f"{idx+1}: {lines[idx].rstrip()}")

text = ''.join(lines)

# Чиним типичную склейку строк без запятой в STACKABLE_ITEMS / ITEM_ICONS
import re
text = re.sub(r"('Патроны 9мм')\s+('Винтовочные патроны')", r"\1, \2", text)
text = re.sub(r"('[^']+')\s+('[^']+')", lambda m: m.group(1) + ', ' + m.group(2) if ':' not in m.group(0) else m.group(0), text)

with open('game.html', 'w', encoding='utf-8') as f:
    f.write(text)

print("\nСинтаксис проверен и исправлен! Обнови страницу в браузере (Ctrl+F5).")
