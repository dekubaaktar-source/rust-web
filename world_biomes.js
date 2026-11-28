window.RustWorldBiomes = (() => {
    function getBiome(x, z, h) {
        if (h < 1.6) return 'beach';
        if (h > 20) return 'snow';
        const moisture = Math.sin(x * 0.007 + 1.1) * Math.cos(z * 0.007 - 0.6);
        const heat = Math.cos(x * 0.0055 - z * 0.005);
        if (heat > 0.38 && moisture < 0.0) return 'desert';
        if (moisture > 0.3 && h < 7.5) return 'swamp';
        if (h > 12.5) return 'highland';
        return 'forest';
    }

    function computeDiverseHeight(x, z, mapSize, getCoastRadius, getRoadDistance) {
        const dist = Math.hypot(x / (mapSize / 2), z / (mapSize / 2));
        const hills = (Math.sin(x / 65 * 1.2 + z / 65 * 0.7) + Math.cos(x / 65 * 0.6 - z / 65 * 1.3)) * 0.24;
        const ridge = Math.abs(Math.sin(x * 0.009 + Math.cos(z * 0.008) * 1.1)) * 0.28;
        const micro = Math.sin(x * 0.032) * Math.cos(z * 0.032) * 0.65;

        let h = (hills + ridge + 0.42) * 34.0 * Math.max(0, 1.15 - Math.pow(dist, 1.55)) - 1.5 + micro;

        const lakeDist = Math.hypot(x - 110, z + 95);
        if (lakeDist < 54) {
            const k = Math.cos((lakeDist / 54) * (Math.PI / 2));
            h -= k * k * 11.5;
        }

        const plateauDist = Math.hypot(x + 145, z - 65);
        if (plateauDist < 62) {
            const p = Math.max(0, 1 - plateauDist / 62);
            h += p * p * 7.0;
        }

        const r = Math.hypot(x, z), coast = getCoastRadius(Math.atan2(z, x));
        let t = Math.max(0, Math.min(1, (r - (coast - 85)) / 42));
        t = t * t * (3 - 2 * t);
        h += (Math.max(-2, (coast - r) * 0.075) - h) * t;

        if (h < 0) return h * 3.5;

        const rd = getRoadDistance(x, z);
        if (rd < 5.5 && h > 1.2) {
            const blend = Math.max(0, 1 - rd / 5.5);
            h -= blend * 0.28;
        }
        return h;
    }

    function applyBiomeColor(c, px, pz, y, rd) {
        if (y < -2.5) { c.setHex(0x3f4942); return; }
        if (y < -0.4) { c.setHex(0x6e6549); return; }
        if (y < 0.35) { c.setHex(0x948362); return; }
        if (y < 1.6) { c.setHex(0xe2cfa0); return; }
        if (rd < 4.2) { c.setHex(0x72624c); return; }
        if (rd < 5.6) { c.setHex(0x5d5a40); return; }

        const biome = getBiome(px, pz, y);
        if (biome === 'snow') c.setHex(0xdce2e6);
        else if (biome === 'desert') c.setHex(0xc9a86a);
        else if (biome === 'swamp') c.setHex(0x4b5c38);
        else if (biome === 'highland') c.setHex(0x7a766c);
        else c.setHex(y < 2.8 ? 0x8ea34b : 0x628736);

        const tint = 0.94 + (Math.abs(Math.sin(px * 12.9898 + pz * 78.233) * 43758.5453) % 1) * 0.12;
        c.multiplyScalar(tint);
    }

    function getMapPixelRGB(wx, wz, th, rd) {
        if (th < 0) return [20, 90, 140];
        if (th < 1.6) return [210, 190, 130];
        if (rd < 4.5) return [145, 122, 90];
        const biome = getBiome(wx, wz, th);
        if (biome === 'snow') return [235, 242, 250];
        if (biome === 'desert') return [204, 170, 106];
        if (biome === 'swamp') return [75, 95, 58];
        if (biome === 'highland') return [124, 120, 110];
        return [61, 110, 50];
    }

    return { getBiome, computeDiverseHeight, applyBiomeColor, getMapPixelRGB };
})();
