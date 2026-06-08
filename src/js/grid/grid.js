const TRANSMISSION = window.TRANSMISSION = {
    isAreaOccupied: function(c, r, w, h, ignoreId = null) {
        if (c < 0 || c + w > window.MAP.cols || r < 0 || r + h > window.MAP.rows) {
            return true;
        }
        function overlaps(x1, y1, w1, h1, x2, y2, w2, h2) {
            return !(x1 + w1 <= x2 || x2 + w2 <= x1 || y1 + h1 <= y2 || y2 + h2 <= y1);
        }
        for (let p of window.STATE.players) {
            if (p.hq) {
                if (overlaps(c, r, w, h, p.hq.c, p.hq.r, 2, 2)) return true;
            }
        }
        for (let p of window.STATE.players) {
            if (p.buildings) {
                for (let b of p.buildings) {
                    let bw = b.w || 2;
                    let bh = b.h || 2;
                    if (b.type === 'pole') { bw = 1; bh = 1; }
                    else if (b.type === 'solar_horiz') { bw = 2; bh = 1; }
                    else if (b.type === 'solar_vert') { bw = 1; bh = 2; }
                    if (overlaps(c, r, w, h, b.c, b.r, bw, bh)) return true;
                }
            }
        }
        if (window.STATE.constructions) {
            for (let constObj of window.STATE.constructions) {
                if (constObj.id === ignoreId) continue;
                let cw = constObj.w || 2;
                let ch = constObj.h || 2;
                if (overlaps(c, r, w, h, constObj.c, constObj.r, cw, ch)) return true;
            }
        }
        if (window.STATE.villages) {
            for (let v of window.STATE.villages) {
                let vw = v.w || 2;
                let vh = v.h || 2;
                if (overlaps(c, r, w, h, v.c, v.r, vw, vh)) return true;
            }
        }
        return false;
    },

    calculateCost: function(p, grossIncome) {
        let poleCount = (p.buildings || []).filter(b => b.type === 'pole').length;
        let towerCount = (p.buildings || []).filter(b => b.type === 'tower').length;
        
        let transCostRate = Math.max(0, 0.25 - (poleCount * 0.03) - (towerCount * 0.08));
        let transCostExpense = Math.round(grossIncome * transCostRate);
        
        return {
            rate: transCostRate,
            expense: transCostExpense
        };
    },

    updateLines: function() {
        const svg = document.getElementById('player-lines');
        if (!svg) return;
        svg.innerHTML = '';

        // Helper: get closest point on the main transmission ladder-like open N-S grid
        function getClosestPointOnLoop(px, py) {
            function clamp(val, min, max) {
                return Math.max(min, Math.min(max, val));
            }
            
            let points = [
                { x: 13.5, y: clamp(py, 0, 24) }, // Left vertical trunk
                { x: 29.5, y: clamp(py, 0, 24) }, // Right vertical trunk
                { x: clamp(px, 13.5, 29.5), y: 3.5 }, // Top cross-connection
                { x: clamp(px, 13.5, 29.5), y: 19.5 } // Bottom cross-connection
            ];
            
            let bestPoint = points[0];
            let minDist = Math.hypot(px - points[0].x, py - points[0].y);
            
            for (let i = 1; i < points.length; i++) {
                let dist = Math.hypot(px - points[i].x, py - points[i].y);
                if (dist < minDist) {
                    minDist = dist;
                    bestPoint = points[i];
                }
            }
            return bestPoint;
        }

        // Helper: draw player colored cable with animated lightning
        function drawPlayerCable(x1, y1, x2, y2, color, isDamaged) {
            let midX = (x1 + x2) / 2;
            let pathD = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
            
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', pathD);
            path.setAttribute('stroke', isDamaged ? '#888888' : color);
            path.setAttribute('stroke-width', '0.14');
            path.setAttribute('fill', 'none');
            path.setAttribute('opacity', '0.85');
            path.setAttribute('stroke-linecap', 'round');
            path.setAttribute('stroke-linejoin', 'round');
            svg.appendChild(path);

            if (!isDamaged) {
                const animText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                animText.setAttribute('fill', color);
                animText.setAttribute('font-size', '0.8');
                animText.setAttribute('font-weight', 'bold');
                animText.setAttribute('text-anchor', 'middle');
                animText.setAttribute('dominant-baseline', 'middle');
                animText.textContent = '⚡';

                const animMotion = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
                animMotion.setAttribute('dur', '3s');
                animMotion.setAttribute('repeatCount', 'indefinite');
                animMotion.setAttribute('path', pathD);
                animText.appendChild(animMotion);
                svg.appendChild(animText);
            }
        }

        // 1. Draw static main N-S transmission grid (white, thick) with animated lightning moving back and forth
        const mainGridPath = "M 13.5 0 L 13.5 24 M 29.5 0 L 29.5 24 M 13.5 3.5 L 29.5 3.5 M 13.5 19.5 L 29.5 19.5";

        const mainLine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        mainLine.setAttribute('d', mainGridPath);
        mainLine.setAttribute('stroke', '#ffffff');
        mainLine.setAttribute('stroke-width', '0.24');
        mainLine.setAttribute('fill', 'none');
        mainLine.setAttribute('opacity', '0.95');
        mainLine.setAttribute('stroke-linecap', 'round');
        mainLine.setAttribute('stroke-linejoin', 'round');
        mainLine.setAttribute('style', 'filter: drop-shadow(0 0 0.1vw #ffffff);');
        svg.appendChild(mainLine);

        // Helper: create animated lightning moving along a specific path
        function createLightningOnPath(pathD, color, dur, begin = '0s') {
            const animText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            animText.setAttribute('fill', color);
            animText.setAttribute('font-size', '0.9');
            animText.setAttribute('font-weight', 'bold');
            animText.setAttribute('text-anchor', 'middle');
            animText.setAttribute('dominant-baseline', 'middle');
            animText.textContent = '⚡';

            const animMotion = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
            animMotion.setAttribute('dur', dur);
            animMotion.setAttribute('repeatCount', 'indefinite');
            animMotion.setAttribute('path', pathD);
            animMotion.setAttribute('begin', begin);
            animText.appendChild(animMotion);
            svg.appendChild(animText);
        }

        // Left trunk N->S (Yellow)
        createLightningOnPath("M 13.5 0 L 13.5 24", "#ffff33", "6s", "0s");
        createLightningOnPath("M 13.5 0 L 13.5 24", "#ffff33", "6s", "3s");
        // Left trunk S->N (White)
        createLightningOnPath("M 13.5 24 L 13.5 0", "#ffffff", "6s", "1.5s");
        createLightningOnPath("M 13.5 24 L 13.5 0", "#ffffff", "6s", "4.5s");

        // Right trunk N->S (Yellow)
        createLightningOnPath("M 29.5 0 L 29.5 24", "#ffff33", "6s", "0.75s");
        createLightningOnPath("M 29.5 0 L 29.5 24", "#ffff33", "6s", "3.75s");
        // Right trunk S->N (White)
        createLightningOnPath("M 29.5 24 L 29.5 0", "#ffffff", "6s", "2.25s");
        createLightningOnPath("M 29.5 24 L 29.5 0", "#ffffff", "6s", "5.25s");

        // Top cross L->R (Yellow)
        createLightningOnPath("M 13.5 3.5 L 29.5 3.5", "#ffff33", "4s", "0s");
        // Top cross R->L (White)
        createLightningOnPath("M 29.5 3.5 L 13.5 3.5", "#ffffff", "4s", "2s");

        // Bottom cross L->R (Yellow)
        createLightningOnPath("M 13.5 19.5 L 29.5 19.5", "#ffff33", "4s", "1s");
        // Bottom cross R->L (White)
        createLightningOnPath("M 29.5 19.5 L 13.5 19.5", "#ffffff", "4s", "3s");

        // 2. Draw 5 state-owned red towers (red triangles with flashing lights)
        const towerPoints = [
            { x: 13.5, y: 3.5 },
            { x: 13.5, y: 19.5 },
            { x: 29.5, y: 3.5 },
            { x: 29.5, y: 19.5 },
            { x: 29.5, y: 11.5 }
        ];
        towerPoints.forEach(pt => {
            const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
            const pointsStr = `${pt.x},${pt.y - 0.6} ${pt.x - 0.5},${pt.y + 0.4} ${pt.x + 0.5},${pt.y + 0.4}`;
            poly.setAttribute('points', pointsStr);
            poly.setAttribute('fill', '#ff0000');
            poly.setAttribute('stroke', '#000000');
            poly.setAttribute('stroke-width', '0.08');
            svg.appendChild(poly);
            
            const beacon = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            beacon.setAttribute('cx', pt.x);
            beacon.setAttribute('cy', pt.y - 0.6);
            beacon.setAttribute('r', '0.15');
            beacon.setAttribute('fill', '#ff3333');
            
            const anim = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
            anim.setAttribute('attributeName', 'opacity');
            anim.setAttribute('values', '0.2;1.0;0.2');
            anim.setAttribute('dur', '1.2s');
            anim.setAttribute('repeatCount', 'indefinite');
            beacon.appendChild(anim);
            svg.appendChild(beacon);
        });

        // 3. Draw village distribution lines (dashed grey)
        const villageLinks = [
            { from: { x: 18.0, y: 1.0 }, to: { x: 18.0, y: 3.5 } },
            { from: { x: 21.0, y: 10.0 }, to: { x: 13.5, y: 10.0 } },
            { from: { x: 24.0, y: 23.0 }, to: { x: 24.0, y: 19.5 } },
            { from: { x: 5.0, y: 21.0 }, to: { x: 13.5, y: 21.0 } }, // Simplified straight connection to left trunk
            { from: { x: 32.0, y: 16.0 }, to: { x: 29.5, y: 16.0 } }
        ];
        villageLinks.forEach(lnk => {
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            let dStr = `M ${lnk.from.x} ${lnk.from.y}`;
            if (lnk.mid) {
                dStr += ` L ${lnk.mid.x} ${lnk.mid.y}`;
            }
            dStr += ` L ${lnk.to.x} ${lnk.to.y}`;
            
            path.setAttribute('d', dStr);
            path.setAttribute('stroke', '#d3d3d3');
            path.setAttribute('stroke-width', '0.08');
            path.setAttribute('stroke-dasharray', '0.15, 0.15');
            path.setAttribute('fill', 'none');
            path.setAttribute('opacity', '0.85');
            svg.appendChild(path);
        });

        // 4. Draw player lines
        window.STATE.players.forEach(p => {
            if (!p.hq) return;
            
            let hqX = p.hq.c + 1.0;
            let hqY = p.hq.r + 1.0;
            let hqDest = getClosestPointOnLoop(hqX, hqY);
            const hqBuilding = (p.buildings || []).find(b => b.type === 'hq');
            const isHqDamaged = hqBuilding && hqBuilding.damaged;
            drawPlayerCable(hqX, hqY, hqDest.x, hqDest.y, p.company.color, isHqDamaged);

            if (p.buildings) {
                p.buildings.forEach(b => {
                    if (b.type === 'hq') return;
                    
                    let bw = b.w || (b.type === 'pole' ? 1 : (b.type === 'solar_horiz' ? 2 : (b.type === 'solar_vert' ? 1 : 2)));
                    let bh = b.h || (b.type === 'pole' ? 1 : (b.type === 'solar_horiz' ? 1 : (b.type === 'solar_vert' ? 2 : 2)));
                    let bx = b.c + bw / 2;
                    let by = b.r + bh / 2;
                    
                    const isB_Damaged = b.damaged;

                    if (b.type === 'pole' || b.type === 'tower') {
                        let dest = getClosestPointOnLoop(bx, by);
                        drawPlayerCable(bx, by, dest.x, dest.y, p.company.color, isB_Damaged);
                    } else {
                        let nearestPoleOrTower = null;
                        let minDist = Infinity;
                        p.buildings.forEach(otherB => {
                            if (otherB.type === 'pole' || otherB.type === 'tower') {
                                let obw = otherB.w || (otherB.type === 'pole' ? 1 : 2);
                                let obh = otherB.h || (otherB.type === 'pole' ? 1 : 2);
                                let obx = otherB.c + obw / 2;
                                let oby = otherB.r + obh / 2;
                                let d = Math.hypot(bx - obx, by - oby);
                                if (d < minDist) {
                                    minDist = d;
                                    nearestPoleOrTower = { x: obx, y: oby };
                                }
                            }
                        });
                        
                        let mainDest = getClosestPointOnLoop(bx, by);
                        let mainDist = Math.hypot(bx - mainDest.x, by - mainDest.y);
                        
                        if (nearestPoleOrTower && minDist < mainDist) {
                            drawPlayerCable(bx, by, nearestPoleOrTower.x, nearestPoleOrTower.y, p.company.color, isB_Damaged);
                        } else {
                            drawPlayerCable(bx, by, mainDest.x, mainDest.y, p.company.color, isB_Damaged);
                        }
                    }
                });
            }
        });
    }
};
