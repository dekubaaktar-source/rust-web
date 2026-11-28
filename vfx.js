// vfx.js — Модуль визуальных эффектов для RUST WEB
window.RustVFX = (function () {
    let sceneRef = null;
    let cameraRef = null;
    let shakeIntensity = 0;
    const particles = [];

    // Переиспользуемая геометрия для частиц (оптимизация FPS)
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    function init(scene, camera) {
        sceneRef = scene;
        cameraRef = camera;
    }

    function addShake(amount) {
        shakeIntensity = Math.min(0.35, shakeIntensity + amount);
    }

    function spawnParticles(pos, colorHex, count, speed, scale, gravity = 18, life = 0.55) {
        if (!sceneRef) return;
        const mat = new THREE.MeshBasicMaterial({ color: colorHex });
        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(boxGeo, mat);
            mesh.position.copy(pos);
            const s = scale * (0.6 + Math.random() * 0.8);
            mesh.scale.set(s, s, s);
            mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);

            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * 2,
                0.4 + Math.random() * 1.4,
                (Math.random() - 0.5) * 2
            ).normalize().multiplyScalar(speed * (0.5 + Math.random() * 0.8));

            sceneRef.add(mesh);
            particles.push({ mesh, vel, gravity, life, maxLife: life });
        }
    }

    // Эффект добычи ресурса (щепки или каменная крошка)
    function spawnGatherHit(point, type, isWeakspot) {
        if (type === 'tree') {
            spawnParticles(point, 0x8b5a2b, isWeakspot ? 14 : 6, isWeakspot ? 5.5 : 3.2, 0.07, 16, 0.5);
        } else {
            spawnParticles(point, 0x9aa0a6, isWeakspot ? 14 : 6, isWeakspot ? 5.5 : 3.2, 0.08, 20, 0.5);
        }

        if (isWeakspot) {
            // Золотые/красные искры при попадании в крит-точку
            spawnParticles(point, type === 'tree' ? 0xff3b30 : 0xffd60a, 12, 6.5, 0.06, 8, 0.4);
            addShake(0.09);
        } else {
            addShake(0.035);
        }
    }

    // Эффект разрушения бочки (обломки металла + пыль)
    function spawnBarrelBreak(pos) {
        const center = pos.clone().add(new THREE.Vector3(0, 0.5, 0));
        spawnParticles(center, 0x235789, 12, 6.0, 0.14, 20, 0.75);
        spawnParticles(center, 0x8c3b2b, 10, 5.5, 0.12, 20, 0.75);
        spawnParticles(center, 0xcccccc, 8, 3.0, 0.22, 2, 0.65);
        addShake(0.14);
    }

    // Эффект попадания по игроку
    function spawnBloodHit(point) {
        spawnParticles(point, 0xb80d0d, 14, 4.8, 0.065, 18, 0.45);
        addShake(0.06);
    }

    // След за летящей стрелой
    function spawnArrowTrail(pos) {
        if (Math.random() > 0.45) return;
        spawnParticles(pos, 0xffffff, 1, 0.4, 0.03, 0, 0.22);
    }

    // Вспышка экрана при получении урона
    function triggerDamageFlash(flashElement) {
        if (!flashElement) return;
        flashElement.style.boxShadow = 'inset 0 0 95px rgba(220, 20, 20, 0.9)';
        addShake(0.18);
        setTimeout(() => {
            flashElement.style.boxShadow = 'inset 0 0 80px rgba(220, 20, 20, 0)';
        }, 240);
    }

    // Анимация факела в руке
    function updateTorch(flameMesh, lightObj, timeMs) {
        if (!flameMesh || !lightObj) return;
        const flicker = Math.sin(timeMs * 0.018) * 0.18 + Math.cos(timeMs * 0.043) * 0.08;
        flameMesh.scale.set(1 - flicker * 0.3, 0.9 + flicker, 1 - flicker * 0.3);
        lightObj.intensity = 1.35 + flicker * 1.2;
    }

    // Обновление частиц и тряски камеры каждый кадр
    function update(dt) {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                sceneRef.remove(p.mesh);
                particles.splice(i, 1);
                continue;
            }
            p.vel.y -= p.gravity * dt;
            p.mesh.position.addScaledVector(p.vel, dt);
            p.mesh.rotation.x += 6 * dt;
            p.mesh.rotation.y += 6 * dt;
            const ratio = p.life / p.maxLife;
            p.mesh.scale.multiplyScalar(0.96 + ratio * 0.04);
        }

        if (cameraRef && shakeIntensity > 0.001) {
            cameraRef.rotation.z = (Math.random() - 0.5) * shakeIntensity;
            shakeIntensity *= Math.pow(0.05, dt);
        } else if (cameraRef && cameraRef.rotation.z !== 0 && shakeIntensity <= 0.001) {
            cameraRef.rotation.z = 0;
            shakeIntensity = 0;
        }
    }

    return {
        init,
        addShake,
        spawnGatherHit,
        spawnBarrelBreak,
        spawnBloodHit,
        spawnArrowTrail,
        triggerDamageFlash,
        updateTorch,
        update
    };
})();