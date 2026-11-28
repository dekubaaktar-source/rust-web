window.RustCombatForge = (() => {
    let noiseBufferCache = null;

    function getNoiseBuffer(audioCtx) {
        if (noiseBufferCache) return noiseBufferCache;
        const len = audioCtx.sampleRate * 1.5;
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
            const w = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + w * 0.029;
            b1 = 0.985 * b1 + w * 0.032;
            b2 = 0.950 * b2 + w * 0.048;
            data[i] = (b0 + b1 + b2 + w * 0.18) * 0.5;
        }
        noiseBufferCache = buf;
        return buf;
    }

    function playNoiseBurst(audioCtx, t, dur, type, f1, f2, gainVal, q = 1.2) {
        const src = audioCtx.createBufferSource();
        src.buffer = getNoiseBuffer(audioCtx);
        const flt = audioCtx.createBiquadFilter();
        flt.type = type;
        flt.Q.value = q;
        flt.frequency.setValueAtTime(f1, t);
        if (f2 !== f1) flt.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(gainVal, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
        src.start(t); src.stop(t + dur);
    }

    function playTone(audioCtx, t, dur, wave, f1, f2, gainVal) {
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(f1, t);
        if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
        g.gain.setValueAtTime(gainVal, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(t); osc.stop(t + dur);
    }

    // Реалистичный многослойный звук (выстрел револьвера, перезарядка, камень, дерево, бочка)
    function playRealisticSound(audioCtx, type) {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const t = audioCtx.currentTime;
        if (type === 'rifle_shoot') {
            playTone(audioCtx, t, 0.11, 'sawtooth', 230, 48, 0.52);
            playTone(audioCtx, t, 0.07, 'sine', 145, 34, 0.62);
            playNoiseBurst(audioCtx, t, 0.18, 'bandpass', 2200, 420, 0.78, 0.9);
            playNoiseBurst(audioCtx, t + 0.015, 0.42, 'lowpass', 1100, 160, 0.32, 0.7);
            return true;
        }
        if (type === 'revolver_shoot') {
            playTone(audioCtx, t, 0.14, 'sawtooth', 190, 38, 0.55);
            playTone(audioCtx, t, 0.09, 'sine', 120, 28, 0.65);
            playNoiseBurst(audioCtx, t, 0.22, 'bandpass', 1800, 320, 0.75, 0.8);
            playNoiseBurst(audioCtx, t + 0.02, 0.55, 'lowpass', 950, 140, 0.35, 0.7);
            playTone(audioCtx, t + 0.03, 0.06, 'triangle', 3200, 1100, 0.14);
            return true;
        }
        if (type === 'revolver_dry') {
            playTone(audioCtx, t, 0.035, 'square', 1650, 620, 0.18);
            playNoiseBurst(audioCtx, t, 0.03, 'highpass', 2400, 1200, 0.12, 2.0);
            return true;
        }
        if (type === 'revolver_reload') {
            playTone(audioCtx, t, 0.06, 'triangle', 980, 420, 0.2);
            playNoiseBurst(audioCtx, t, 0.05, 'bandpass', 2600, 1400, 0.16, 2.5);
            for (let i = 0; i < 4; i++) {
                const st = t + 0.24 + i * 0.22;
                playTone(audioCtx, st, 0.045, 'sine', 2400 + i * 110, 1300, 0.14);
                playNoiseBurst(audioCtx, st, 0.04, 'bandpass', 3200, 1800, 0.12, 3.0);
            }
            playTone(audioCtx, t + 1.38, 0.08, 'square', 720, 260, 0.24);
            playNoiseBurst(audioCtx, t + 1.38, 0.07, 'bandpass', 2100, 900, 0.22, 2.2);
            return true;
        }
        if (type === 'stone') {
            playTone(audioCtx, t, 0.08, 'triangle', 680, 190, 0.28);
            playTone(audioCtx, t, 0.05, 'sine', 1850, 920, 0.14);
            playNoiseBurst(audioCtx, t, 0.16, 'bandpass', 2200, 750, 0.28, 1.5);
            return true;
        }
        if (type === 'gather') {
            playTone(audioCtx, t, 0.11, 'sine', 175, 62, 0.36);
            playTone(audioCtx, t, 0.06, 'triangle', 340, 120, 0.22);
            playNoiseBurst(audioCtx, t, 0.11, 'bandpass', 950, 380, 0.26, 1.4);
            return true;
        }
        if (type === 'barrel') {
            playTone(audioCtx, t, 0.22, 'triangle', 210, 72, 0.38);
            playTone(audioCtx, t, 0.18, 'sawtooth', 430, 165, 0.22);
            playNoiseBurst(audioCtx, t, 0.14, 'bandpass', 1400, 480, 0.26, 2.4);
            return true;
        }
        return false;
    }

    // Детальный многогранный булыжник со сколами и кварцем
    function buildDetailedRock(THREE, helpers) {
        const { part, rough, boxG } = helpers;
        const g = new THREE.Group();
        const gDark = new THREE.MeshStandardMaterial({ color: 0x57544e, roughness: 0.95, flatShading: true });
        const gMid = new THREE.MeshStandardMaterial({ color: 0x6f6c64, roughness: 0.92, flatShading: true });
        const gLight = new THREE.MeshStandardMaterial({ color: 0x878379, roughness: 0.88, flatShading: true });
        const quartz = new THREE.MeshStandardMaterial({ color: 0xb6b2a6, roughness: 0.55, metalness: 0.1, flatShading: true });

        const main = part(g, rough(new THREE.IcosahedronGeometry(0.145, 1), 0.24, 14), gMid, 0, 0, 0, 0.18, 0.4, -0.1);
        main.scale.set(1.18, 0.78, 1.06);
        part(g, rough(new THREE.OctahedronGeometry(0.095, 0), 0.22, 7), gDark, -0.065, 0.032, -0.055, 0.5, 0.8, 0.2).scale.set(1.15, 0.75, 0.95);
        part(g, rough(new THREE.DodecahedronGeometry(0.085, 0), 0.2, 19), gLight, 0.075, 0.015, -0.045, -0.3, 1.1, 0.4).scale.set(0.95, 0.8, 1.1);
        part(g, rough(new THREE.OctahedronGeometry(0.072, 0), 0.18, 23), gLight, 0.01, -0.02, -0.115, 0.7, 0.2, 0.5).scale.set(1.25, 0.65, 0.9);
        part(g, new THREE.OctahedronGeometry(0.026, 0), quartz, -0.03, 0.078, -0.02, 0.4, 0.9, 0.2);
        part(g, new THREE.OctahedronGeometry(0.020, 0), quartz, 0.055, 0.052, 0.03, 1.1, 0.3, 0.6);
        return g;
    }

    // 3D-модель 8-зарядного самодельного револьвера (рукоять с бинтами, барабан с долами, ствол-труба)
    function createRevolverMesh(THREE, helpers) {
        const { part, rough, boxG, cylG, torG, mat } = helpers;
        const g = new THREE.Group();
        const gunMetal = new THREE.MeshStandardMaterial({ color: 0x5c6066, metalness: 0.78, roughness: 0.38, flatShading: true });
        const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2f3237, metalness: 0.82, roughness: 0.45, flatShading: true });
        const brassMat = new THREE.MeshStandardMaterial({ color: 0xb89336, metalness: 0.8, roughness: 0.35 });
        const woodGrip = new THREE.MeshStandardMaterial({ color: 0x523622, roughness: 0.92, flatShading: true });
        const wrap1 = new THREE.MeshStandardMaterial({ color: 0xc2b293, roughness: 0.95, flatShading: true });
        const wrap2 = new THREE.MeshStandardMaterial({ color: 0xa69474, roughness: 0.95, flatShading: true });

        const gripGroup = new THREE.Group();
        gripGroup.position.set(0, -0.055, 0.045);
        gripGroup.rotation.x = 0.28;
        part(gripGroup, rough(boxG(0.036, 0.135, 0.052, 2, 4, 2), 0.08, 12), woodGrip, 0, -0.045, 0);
        for (let i = 0; i < 6; i++) {
            part(gripGroup, rough(boxG(0.042, 0.019, 0.058, 2, 1, 2), 0.06, 30 + i), i % 2 === 0 ? wrap1 : wrap2, 0, -0.005 - i * 0.017, 0, (i % 3 - 1) * 0.08, 0.05 * (i % 2), (i % 2 === 0 ? 1 : -1) * 0.14);
        }
        part(gripGroup, boxG(0.044, 0.016, 0.060), wrap1, 0, -0.025, 0, 0.22, 0.15, -0.28);
        g.add(gripGroup);

        part(g, boxG(0.034, 0.058, 0.115), gunMetal, 0, 0.012, 0.005);
        part(g, boxG(0.026, 0.010, 0.105), darkSteel, 0, 0.045, -0.005);
        part(g, boxG(0.028, 0.012, 0.095), darkSteel, 0, -0.018, -0.012);
        const guard = part(g, torG(0.022, 0.0045, 12), darkSteel, 0, -0.032, 0.012, 0, Math.PI / 2, 0);
        guard.scale.set(1.15, 0.85, 1);
        part(g, boxG(0.005, 0.018, 0.008), gunMetal, 0, -0.028, 0.016, -0.35, 0, 0);

        const cylGroup = new THREE.Group();
        cylGroup.position.set(0, 0.014, -0.014);
        part(cylGroup, cylG(0.029, 0.029, 0.074, 14), gunMetal, 0, 0, 0, Math.PI / 2);
        for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            part(cylGroup, boxG(0.007, 0.007, 0.054), darkSteel, Math.cos(ang) * 0.0285, Math.sin(ang) * 0.0285, 0, 0, 0, ang);
            part(cylGroup, cylG(0.0042, 0.0042, 0.076, 6), brassMat, Math.cos(ang) * 0.018, Math.sin(ang) * 0.018, 0, Math.PI / 2);
        }
        part(cylGroup, cylG(0.007, 0.007, 0.086, 8), darkSteel, 0, 0, 0, Math.PI / 2);
        g.add(cylGroup);

        part(g, cylG(0.011, 0.009, 0.022, 8), darkSteel, 0, 0.032, 0.068, Math.PI / 2 - 0.35);
        part(g, boxG(0.014, 0.014, 0.016), gunMetal, 0, 0.044, 0.052, -0.3, 0, 0);
        part(g, boxG(0.018, 0.014, 0.012), darkSteel, 0, 0.052, 0.036);
        part(g, cylG(0.0125, 0.0135, 0.145, 12), gunMetal, 0, 0.028, -0.128, Math.PI / 2);
        part(g, cylG(0.0065, 0.0065, 0.146, 8), mat(0x111214, 1), 0, 0.028, -0.129, Math.PI / 2);
        part(g, cylG(0.0075, 0.0075, 0.105, 10), darkSteel, 0, 0.008, -0.108, Math.PI / 2);
        part(g, boxG(0.028, 0.034, 0.014), darkSteel, 0, 0.018, -0.115);
        part(g, boxG(0.026, 0.012, 0.012), gunMetal, 0, 0.032, -0.072);
        part(g, boxG(0.006, 0.018, 0.014), darkSteel, 0, 0.044, -0.188);

        const flash = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.048, 0),
            new THREE.MeshBasicMaterial({ color: 0xffb833, transparent: true, opacity: 0.92 })
        );
        flash.scale.set(1.2, 1.2, 2.4);
        flash.position.set(0, 0.028, -0.22);
        flash.visible = false;
        g.add(flash);

        return { group: g, cylinder: cylGroup, flash };
    }

    // Логика работы печи: Дерево как топливо даёт Уголь, Серная руда плавится в Серу
    function tickFurnaces(worldContainers, dt, MAX_STACK, callbacks) {
        for (const c of worldContainers.values()) {
            if (c.kind !== 'furnace' || !c.isLit) continue;
            c.burnProgress = (c.burnProgress || 0) + dt;
            if (c.burnProgress < 2.4) continue;
            c.burnProgress = 0;

            const woodIdx = c.items.findIndex(it => it && it.name === 'Дерево' && it.count > 0);
            if (woodIdx === -1) {
                c.isLit = false;
                callbacks.onExtinguish(c);
                continue;
            }

            c.items[woodIdx].count--;
            if (c.items[woodIdx].count <= 0) c.items[woodIdx] = null;

            const pushOutput = (itemName, qty) => {
                for (let s = 0; s < c.items.length; s++) {
                    if (c.items[s] && c.items[s].name === itemName && c.items[s].count < MAX_STACK) {
                        c.items[s].count += qty;
                        return true;
                    }
                }
                for (let s = 2; s < c.items.length; s++) {
                    if (!c.items[s]) { c.items[s] = { name: itemName, count: qty }; return true; }
                }
                for (let s = 0; s < c.items.length; s++) {
                    if (!c.items[s]) { c.items[s] = { name: itemName, count: qty }; return true; }
                }
                return false;
            };

            // Дерево, сгорая в печи как топливо, всегда даёт Уголь
            pushOutput('Уголь', 1);

            // Если в печи есть Серная руда — плавим в Серу
            const oreIdx = c.items.findIndex(it => it && it.name === 'Серная руда' && it.count > 0);
            if (oreIdx !== -1) {
                c.items[oreIdx].count--;
                if (c.items[oreIdx].count <= 0) c.items[oreIdx] = null;
                pushOutput('Сера', 2);
            }

            callbacks.onSync(c);
        }
    }

    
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

    return {
        playRealisticSound, createAssaultRifleMesh,
        buildDetailedRock,
        createRevolverMesh,
        tickFurnaces
    };
})();