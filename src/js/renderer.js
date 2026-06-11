const RENDERER = window.RENDERER = {
    mapDiv: null,
    wrapperDiv: null,
    hud: null,
    zoomScale: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    startX: 0,
    startY: 0,

    renderCardHUD: function() {
        const handDiv = document.getElementById('card-hand');
        if (!handDiv) return;
        handDiv.innerHTML = '';

        // For demonstration, we use exactly the 5 cards from the mockup
        const demoCards = [
            window.ACTION_CARDS.find(c => c.id === 'atk_gang'),
            window.ACTION_CARDS.find(c => c.id === 'atk_gang'),
            window.ACTION_CARDS.find(c => c.id === 'atk_rumor'),
            window.ACTION_CARDS.find(c => c.id === 'def_fire'),
            window.ACTION_CARDS.find(c => c.id === 'buff_infra')
        ];

        demoCards.forEach(c => {
            if(!c) return;
            let cardDiv = document.createElement('div');
            cardDiv.className = `playing-card card-${c.type}`;

            let typeLabel = c.type.toUpperCase();

            cardDiv.innerHTML = `
                <div class="card-title">${c.name}</div>
                <div class="card-type">${typeLabel}</div>
                <div class="card-desc">${c.desc}</div>
            `;

            handDiv.appendChild(cardDiv);
        });
    },

    initVillageSidebar: function() {
        const sidebar = document.getElementById('village-sidebar');
        if (!sidebar) return;
        sidebar.innerHTML = '';

        window.STATE.villages.forEach(v => {
            let btn = document.createElement('button');
            btn.innerText = `🔍 ${v.name.split('(')[0]}`;
            btn.style.padding = '0.5vw 1vw';
            btn.style.fontSize = '1vw';
            btn.style.fontWeight = 'bold';
            btn.style.backgroundColor = 'rgba(0,0,0,0.8)';
            btn.style.color = '#fff';
            btn.style.border = `0.2vw solid ${v.color}`;
            btn.style.borderRadius = '0.5vw';
            btn.style.cursor = 'pointer';
            btn.style.boxShadow = '0 0.2vw 0.5vw rgba(0,0,0,0.5)';

            btn.addEventListener('click', () => {
                this.centerOnCell(v.c, v.r);
                this.showVillagePanel(v);
            });

            sidebar.appendChild(btn);
        });
    },

    centerOnCell: function(c, r) {
        let cellVw = 10; // 400vw / 40cols
        let pxPerVw = window.innerWidth / 100;
        let leftPx = c * cellVw * pxPerVw;
        let topPx = r * cellVw * pxPerVw;

        this.zoomScale = 1;

        let screenW = window.innerWidth;
        let screenH = window.innerHeight;

        this.panX = (screenW / 2) - (leftPx * this.zoomScale);
        this.panY = (screenH / 2) - (topPx * this.zoomScale);

        this.updateTransform();
    },

    init: function() {
        if (!document.getElementById('antigravity-grid-styles')) {
            const style = document.createElement('style');
            style.id = 'antigravity-grid-styles';
            style.innerHTML = `
                @keyframes led-blink {
                    0% { opacity: 0.25; filter: brightness(0.7); }
                    100% { opacity: 1.0; filter: brightness(1.4); }
                }
                .led-marker {
                    animation: led-blink 0.6s infinite alternate ease-in-out;
                }
            `;
            document.head.appendChild(style);
        }
        this.mapDiv = document.getElementById('map');
        this.wrapperDiv = document.getElementById('map-wrapper');
        this.hud = document.getElementById('hud');

        this.initGrid();
        this.renderVillages();
        this.initDraggable();
        this.resetView(); // Center map initially
        this.initVillageSidebar();
        this.renderCardHUD();
        this.renderHQs();
        this.renderConstructions();
        this.checkHUDVisibility();
    },

    renderVillages: function() {
        // Remove existing markers if any
        document.querySelectorAll('.village-marker').forEach(el => el.remove());

        let cellWidth = 400 / window.MAP.cols;
        let cellHeight = 240 / window.MAP.rows;

        window.STATE.villages.forEach(v => {
            let marker = document.createElement('div');
            marker.className = 'village-marker';
            marker.dataset.vid = v.id;
            marker.style.position = 'absolute';
            marker.style.left = (v.c * cellWidth) + 'vw';
            marker.style.top = (v.r * cellHeight) + 'vw';
            marker.style.width = (v.w * cellWidth) + 'vw';
            marker.style.height = (v.h * cellHeight) + 'vw';

            // Use village icon
            marker.style.backgroundImage = "url('assets/map_icons/village_icon.png')";
            marker.style.backgroundSize = 'cover';
            marker.style.backgroundPosition = 'center';
            marker.style.backgroundRepeat = 'no-repeat';

            // Add subtle glow matching their specific color
            marker.style.boxShadow = `0 0 1.5vw ${v.color}`;
            marker.style.borderRadius = '0.5vw';

            marker.style.cursor = 'pointer';
            marker.style.zIndex = '100';

            // Add a tooltip for hover so they know which village it is
            marker.title = v.name;

            // Add subtle pulse animation
            marker.style.transition = 'transform 0.2s';
            marker.addEventListener('mouseenter', () => marker.style.transform = 'scale(1.1)');
            marker.addEventListener('mouseleave', () => marker.style.transform = 'scale(1)');

            // If the village is incited and support drops below 70, show the protest overlay animation
            if (v.incited && v.greenSupport < 70) {
                let protestOverlay = document.createElement('div');
                protestOverlay.className = 'protest-overlay';
                protestOverlay.style.position = 'absolute';
                protestOverlay.style.top = '0';
                protestOverlay.style.left = '0';
                protestOverlay.style.width = '100%';
                protestOverlay.style.height = '100%';
                protestOverlay.style.backgroundImage = "url('assets/animations/protest_panel.gif')";
                protestOverlay.style.backgroundSize = 'contain';
                protestOverlay.style.backgroundPosition = 'center';
                protestOverlay.style.backgroundRepeat = 'no-repeat';
                protestOverlay.style.pointerEvents = 'none';
                protestOverlay.style.zIndex = '101';
                marker.appendChild(protestOverlay);
            }

            this.mapDiv.appendChild(marker);
        });
    },

    renderHQs: function() {
        document.querySelectorAll('.hq-marker').forEach(el => el.remove());
        document.querySelectorAll('.plant-marker').forEach(el => el.remove());
        let cellWidth = 400 / window.MAP.cols;
        let cellHeight = 240 / window.MAP.rows;

        window.STATE.players.forEach(p => {
            if (p.hq) {
                let marker = document.createElement('div');
                marker.className = 'hq-marker';
                marker.style.position = 'absolute';
                marker.style.left = (p.hq.c * cellWidth) + 'vw';
                marker.style.top = (p.hq.r * cellHeight) + 'vw';
                marker.style.width = (2 * cellWidth) + 'vw';
                marker.style.height = (2 * cellHeight) + 'vw';
                marker.style.backgroundImage = `url('${p.company.logo}')`;
                marker.style.backgroundSize = 'contain';
                marker.style.backgroundPosition = 'center';
                marker.style.backgroundRepeat = 'no-repeat';
                marker.style.border = `0.3vw solid ${p.company.color}`;
                marker.style.borderRadius = '0.5vw';
                marker.style.boxShadow = `0 0 1vw ${p.company.color}`;
                marker.style.zIndex = '90';
                marker.style.cursor = 'pointer';

                const hqBuilding = (p.buildings || []).find(b => b.type === 'hq');
                if (hqBuilding && hqBuilding.damaged) {
                    marker.style.filter = 'grayscale(1)';
                    marker.style.opacity = '0.7';
                }

                marker.addEventListener('click', (e) => {
                    if (window.STATE.buildMode === 'inspect') {
                        e.stopPropagation();
                        if (hqBuilding) {
                            window.EVENTS.handleInspectBuilding(p, hqBuilding);
                        } else {
                            window.EVENTS.handleInspectBuilding(p, { c: p.hq.c, r: p.hq.r, type: 'hq', w: 2, h: 2 });
                        }
                        return;
                    }
                    e.stopPropagation();
                    this.showPlayerDetails(p.index);
                });
                this.mapDiv.appendChild(marker);
            }
            if (p.buildings) {
                p.buildings.forEach(b => {
                    let marker = document.createElement('div');
                    marker.className = 'plant-marker';
                    marker.style.position = 'absolute';
                    marker.style.left = (b.c * cellWidth) + 'vw';
                    marker.style.top = (b.r * cellHeight) + 'vw';

                    let bw = b.w || (b.type === 'pole' ? 1 : (b.type === 'solar_horiz' ? 2 : (b.type === 'solar_vert' ? 1 : 2)));
                    let bh = b.h || (b.type === 'pole' ? 1 : (b.type === 'solar_horiz' ? 1 : (b.type === 'solar_vert' ? 2 : 2)));
                    marker.style.width = (bw * cellWidth) + 'vw';
                    marker.style.height = (bh * cellHeight) + 'vw';

                    let bgImg = '';
                    if (b.type === 'substation') bgImg = 'substation.png';
                    else if (b.type === 'pole') bgImg = 'power_pole.png';
                    else if (b.type === 'tower') bgImg = 'tower.png';
                    else if (b.type === 'solar_horiz') bgImg = 'solar_horizontal.png';
                    else if (b.type === 'solar_vert') bgImg = 'solar_vertical.png';
                    else if (b.type === 'wind_onshore') bgImg = 'wind_onshore.png';
                    else if (b.type === 'wind_offshore') bgImg = 'wind_offshore.png';
                    else if (b.type === 'incinerator') bgImg = 'incinerator.png';
                    else if (b.type === 'hq') return;

                    marker.style.backgroundImage = `url('assets/buildings/${bgImg}')`;
                    marker.style.backgroundSize = 'contain';
                    marker.style.backgroundPosition = 'center';
                    marker.style.backgroundRepeat = 'no-repeat';
                    marker.style.zIndex = '85';
                    marker.style.cursor = 'pointer';

                    if (b.damaged) {
                        marker.style.filter = 'grayscale(1)';
                        marker.style.opacity = '0.7';
                    }

                    // Show player color
                    if (b.type === 'pole' || b.type === 'tower') {
                        marker.style.border = `0.15vw solid ${p.company.color}`;
                        marker.style.borderRadius = '0.3vw';
                        marker.style.boxShadow = `0 0 0.5vw ${p.company.color}`;

                        let led = document.createElement('div');
                        led.className = 'led-marker';
                        led.style.position = 'absolute';
                        led.style.width = '0.5vw';
                        led.style.height = '0.5vw';
                        led.style.borderRadius = '50%';
                        led.style.backgroundColor = p.company.color;
                        led.style.border = '0.08vw solid #fff';
                        led.style.top = '10%';
                        led.style.left = '50%';
                        led.style.transform = 'translateX(-50%)';
                        led.style.boxShadow = `0 0 0.5vw ${p.company.color}`;
                        marker.appendChild(led);
                    } else {
                        marker.style.borderBottom = `0.3vw solid ${p.company.color}`;
                    }

                    marker.addEventListener('click', (e) => {
                        if (window.STATE.buildMode === 'inspect') {
                            e.stopPropagation();
                            window.EVENTS.handleInspectBuilding(p, b);
                            return;
                        }
                    });

                    this.mapDiv.appendChild(marker);
                });
            }
        });
        window.TRANSMISSION.updateLines();
    },



    renderConstructions: function() {
        document.querySelectorAll('.construction-marker').forEach(el => el.remove());
        let cellWidth = 400 / window.MAP.cols;
        let cellHeight = 240 / window.MAP.rows;

        if (!window.STATE.constructions) return;

        window.STATE.constructions.forEach(c => {
            if (c.hideForAnim) return; // Don't render yet

            let marker = document.createElement('div');
            marker.className = 'construction-marker';
            marker.style.position = 'absolute';
            marker.style.left = (c.c * cellWidth) + 'vw';
            marker.style.top = (c.r * cellHeight) + 'vw';
            marker.style.width = (c.w * cellWidth) + 'vw';
            marker.style.height = (c.h * cellHeight) + 'vw';

            let animFile = c.animType ? `${c.animType}.gif` : 'crew_yellow_substation_work.gif';
            marker.style.backgroundImage = `url('assets/animations/${animFile}?v=` + Date.now() + `')`;
            marker.style.backgroundSize = 'contain';
            marker.style.backgroundPosition = 'center';
            marker.style.backgroundRepeat = 'no-repeat';
            marker.style.zIndex = '95';

            // MAGIC: Use CSS mix-blend-mode to remove white background!

            let badge = document.createElement('div');
            badge.innerText = c.turnsLeft;
            badge.style.position = 'absolute';
            badge.style.right = '-0.5vw';
            badge.style.top = '-0.5vw';
            badge.style.width = '3vw';
            badge.style.height = '3vw';
            badge.style.lineHeight = '3vw';
            badge.style.textAlign = 'center';
            badge.style.backgroundColor = '#ff4d4d';
            badge.style.color = 'white';
            badge.style.borderRadius = '50%';
            badge.style.fontWeight = 'bold';
            badge.style.fontSize = '2vw';
            badge.style.boxShadow = '0 0 0.5vw black';
            marker.appendChild(badge);

            this.mapDiv.appendChild(marker);
        });
        window.TRANSMISSION.updateLines();
    },

    playMoveAnimation: function(startC, startR, endC, endR, animName, onComplete) {
        let cellWidth = 400 / window.MAP.cols;
        let cellHeight = 240 / window.MAP.rows;

        let marker = document.createElement('div');
        marker.style.position = 'absolute';
        marker.style.left = (startC * cellWidth) + 'vw';
        marker.style.top = (startR * cellHeight) + 'vw';
        marker.style.width = (2 * cellWidth) + 'vw';
        marker.style.height = (2 * cellHeight) + 'vw';
        marker.style.backgroundImage = `url('assets/animations/${animName}.gif?v=` + Date.now() + `')`;
        marker.style.backgroundSize = 'contain';
        marker.style.backgroundPosition = 'center';
        marker.style.backgroundRepeat = 'no-repeat';
        marker.style.zIndex = '105';
        marker.style.transition = 'left 1.5s linear, top 1.5s linear';
        this.mapDiv.appendChild(marker);

        // Trigger reflow
        marker.getBoundingClientRect();

        setTimeout(() => {
            marker.style.left = (endC * cellWidth) + 'vw';
            marker.style.top = (endR * cellHeight) + 'vw';
        }, 50);

        setTimeout(() => {
            marker.remove();
            if (onComplete) onComplete();
        }, 1550);
    },

    checkHUDVisibility: function() {
        const hud = document.getElementById('card-actions');
        if (!hud) return;
        const player = window.STATE.players[window.STATE.currentPlayerIndex];
        // If no player (setup mode) or player is AI, hide HUD
        if (!player || player.isAI || window.STATE.phase === 'setup') {
            hud.style.display = 'none';
        } else {
            hud.style.display = 'flex';
        }
    },

    initGrid: function() {
        if (!this.mapDiv) return;
        document.querySelectorAll('#map .grid-cell').forEach(el => el.remove());

        let cellWidth = 400 / window.MAP.cols;
        let cellHeight = 240 / window.MAP.rows;

        for (let r = 0; r < window.MAP.rows; r++) {
            for (let c = 0; c < window.MAP.cols; c++) {
                let cell = document.createElement('div');
                cell.className = 'grid-cell';
                cell.style.width = cellWidth + 'vw';
                cell.style.height = cellHeight + 'vw';
                cell.style.left = (c * cellWidth) + 'vw';
                cell.style.top = (r * cellHeight) + 'vw';
                cell.dataset.r = r;
                cell.dataset.c = c;
                this.mapDiv.appendChild(cell);
            }
        }
    },

    initDraggable: function() {
        this.initialPinchDistance = null;
        this.initialZoomScale = 1;
        this.mapDragged = false;

        // Mouse Drag
        this.wrapperDiv.addEventListener('mousedown', (e) => {
            if (e.target.closest('#hud') || e.target.closest('#toolbar') || e.target.closest('.card-ui') || e.target.closest('#village-panel')) return;
            this.isDragging = true;
            this.startX = e.clientX - this.panX;
            this.startY = e.clientY - this.panY;
            this.mouseDownX = e.clientX;
            this.mouseDownY = e.clientY;
            this.mapDragged = false;
            this.wrapperDiv.style.transition = 'none';
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isDragging) return;
            const dx = e.clientX - this.mouseDownX;
            const dy = e.clientY - this.mouseDownY;
            if (Math.hypot(dx, dy) > 8) {
                this.mapDragged = true;
            }
            this.panX = e.clientX - this.startX;
            this.panY = e.clientY - this.startY;
            this.updateTransform();
        });

        window.addEventListener('mouseup', () => {
            this.isDragging = false;
            this.wrapperDiv.style.transition = 'transform 0.3s ease-out';
        });

        // Mouse Wheel Zoom
        this.wrapperDiv.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            this.setZoom(delta);
        }, { passive: false });

        // Touch Drag & Pinch to Zoom
        this.wrapperDiv.addEventListener('touchstart', (e) => {
            if (e.target.closest('#hud') || e.target.closest('#toolbar') || e.target.closest('.card-ui') || e.target.closest('#village-panel')) return;
            if (e.touches.length === 1) {
                this.isDragging = true;
                this.startX = e.touches[0].clientX - this.panX;
                this.startY = e.touches[0].clientY - this.panY;
                this.touchStartX = e.touches[0].clientX;
                this.touchStartY = e.touches[0].clientY;
                this.mapDragged = false;
                this.wrapperDiv.style.transition = 'none';
            } else if (e.touches.length === 2) {
                this.isDragging = false;
                this.initialPinchDistance = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                this.initialZoomScale = this.zoomScale;
                this.wrapperDiv.style.transition = 'none';
            }
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
            if (this.isDragging && e.touches.length === 1) {
                const dx = e.touches[0].clientX - this.touchStartX;
                const dy = e.touches[0].clientY - this.touchStartY;
                if (Math.hypot(dx, dy) > 8) {
                    this.mapDragged = true;
                }
                this.panX = e.touches[0].clientX - this.startX;
                this.panY = e.touches[0].clientY - this.startY;
                this.updateTransform();
            } else if (e.touches.length === 2 && this.initialPinchDistance) {
                e.preventDefault(); // Prevent scrolling while pinching
                const currentDistance = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                const ratio = currentDistance / this.initialPinchDistance;
                this.zoomScale = Math.max(0.15, Math.min(3, this.initialZoomScale * ratio));
                this.updateTransform();
            }
        }, { passive: false });

        window.addEventListener('touchend', () => {
            this.isDragging = false;
            this.initialPinchDistance = null;
            this.wrapperDiv.style.transition = 'transform 0.3s ease-out';
        });
    },

    updateTransform: function() {
        const vw = window.innerWidth / 100;
        const mapWidth = 40 * 10 * vw * this.zoomScale;
        const mapHeight = 24 * 10 * vw * this.zoomScale;

        const minX = window.innerWidth - mapWidth - (window.innerWidth * 0.1);
        const maxX = window.innerWidth * 0.1;
        const minY = window.innerHeight - mapHeight - (window.innerHeight * 0.1);
        const maxY = window.innerHeight * 0.1;

        if (minX > maxX) {
            this.panX = (window.innerWidth - mapWidth) / 2;
        } else {
            if (this.panX < minX) this.panX = minX;
            if (this.panX > maxX) this.panX = maxX;
        }

        if (minY > maxY) {
            this.panY = (window.innerHeight - mapHeight) / 2;
        } else {
            if (this.panY < minY) this.panY = minY;
            if (this.panY > maxY) this.panY = maxY;
        }

        this.wrapperDiv.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoomScale})`;

        // Inverse scaling for labels
        const invScale = 1 / this.zoomScale;
        document.querySelectorAll('.village-label').forEach(lbl => {
            lbl.style.transform = `scale(${invScale})`;
        });
    },

    setZoom: function(delta) {
        this.zoomScale = Math.max(0.15, Math.min(3, this.zoomScale + delta));
        this.updateTransform();
    },

    resetView: function() {
        this.zoomScale = 1;
        const vw = window.innerWidth / 100;
        const mapWidth = 40 * 10 * vw;
        const mapHeight = 24 * 10 * vw;
        this.panX = (window.innerWidth - mapWidth) / 2;
        this.panY = (window.innerHeight - mapHeight) / 2;
        this.updateTransform();
    },

    centerOnHQ: function(player) {
        if (!player || !player.hq) return;

        let cellVw = 10;
        let pxPerVw = window.innerWidth / 100;
        let hqLeft = player.hq.c * cellVw * pxPerVw;
        let hqTop = player.hq.r * cellVw * pxPerVw;

        this.zoomScale = 0.5;

        let screenW = window.innerWidth;
        let screenH = window.innerHeight;

        this.panX = (screenW / 2) - (hqLeft * this.zoomScale);
        this.panY = (screenH / 2) - (hqTop * this.zoomScale);

        this.updateTransform();
    },

    renderHand: function(player) {
        this.checkHUDVisibility();
        const container = document.getElementById('hand-container-new');
        if (!container) return;
        container.innerHTML = '';

        if (!player) return;

        // Update current player name in dashboard header
        const playerNameSpan = document.getElementById('cd-player-name');
        if (playerNameSpan) {
            playerNameSpan.innerText = player.company.name;
            playerNameSpan.style.color = player.company.color;
        }

        // 1. Render Hand Cards
        (player.hand || []).forEach(card => {
            let cardDiv = document.createElement('div');
            cardDiv.className = 'card-ui';
            cardDiv.classList.add('card-type-' + card.type);
            cardDiv.dataset.uid = card.uid;

            // Check if selected for staging
            if (window.STATE.pendingCardPlay && window.STATE.pendingCardPlay.card.uid === card.uid) {
                cardDiv.classList.add('selected');
            }

            cardDiv.style.backgroundImage = `url('assets/${card.img}')`;
            cardDiv.style.backgroundSize = '100% 100%';
            cardDiv.style.backgroundRepeat = 'no-repeat';
            cardDiv.style.backgroundPosition = 'center';
            cardDiv.title = `${card.name}\n${card.desc}`;

            // Add click handler to select/play card
            cardDiv.addEventListener('click', (e) => {
                e.stopPropagation();
                window.EVENTS.selectHandCard(card.uid);
            });

            container.appendChild(cardDiv);
        });

        // 2. Render Staging Area (5 slots)
        const stagingArea = document.getElementById('card-staging-area');
        if (stagingArea) {
            stagingArea.innerHTML = '';

            // Slots: 0, 1, 2 for Action/PR/Atk/Buff; 3, 4 for Defense
            const activeActions = player.activeCards.filter(a => a.card.type !== 'def');
            const activeDefs = player.activeCards.filter(a => a.card.type === 'def');

            for (let i = 0; i < 5; i++) {
                let slotDiv = document.createElement('div');
                slotDiv.className = 'card-slot-ui';
                slotDiv.style.height = '12vh';
                slotDiv.style.aspectRatio = '2 / 3';
                slotDiv.style.width = 'auto';
                slotDiv.style.border = '0.15vw dashed #555';
                slotDiv.style.borderRadius = '0.5vw';
                slotDiv.style.backgroundColor = 'rgba(0,0,0,0.5)';
                slotDiv.style.display = 'flex';
                slotDiv.style.flexDirection = 'column';
                slotDiv.style.alignItems = 'center';
                slotDiv.style.justifyContent = 'center';
                slotDiv.style.color = '#777';
                slotDiv.style.fontSize = '0.7vw';
                slotDiv.style.position = 'relative';
                slotDiv.style.boxSizing = 'border-box';

                let activeCardObj = null;
                if (i < 3) {
                     slotDiv.innerText = `行動 ${i+1}`;
                     if (activeActions[i]) activeCardObj = activeActions[i];
                } else {
                     slotDiv.innerText = `防禦 ${i-2}`;
                     if (activeDefs[i-3]) activeCardObj = activeDefs[i-3];
                }

                if (activeCardObj) {
                     const card = activeCardObj.card;
                     slotDiv.innerText = '';
                     slotDiv.style.backgroundImage = `url('assets/${card.img}')`;
                     slotDiv.style.backgroundSize = '100% 100%';
                     slotDiv.style.backgroundRepeat = 'no-repeat';
                     slotDiv.style.backgroundPosition = 'center';
                     slotDiv.style.border = `0.2vw solid ${player.company.color}`;

                     // Show target info if it has one
                     if (activeCardObj.targetId !== null && activeCardObj.targetId !== undefined) {
                         let targetName = '目標';
                         if (card.type === 'pr') {
                             const village = window.STATE.villages.find(v => v.id === activeCardObj.targetId);
                             if (village) targetName = village.name;
                         } else if (card.type === 'atk') {
                             const targetP = window.STATE.players[activeCardObj.targetId];
                             if (targetP) targetName = targetP.company.name;
                         }

                         let badge = document.createElement('div');
                         badge.innerText = targetName;
                         badge.style.position = 'absolute';
                         badge.style.bottom = '0';
                         badge.style.left = '0';
                         badge.style.width = '100%';
                         badge.style.backgroundColor = 'rgba(0,0,0,0.8)';
                         badge.style.color = '#ffcc00';
                         badge.style.fontSize = '0.6vw';
                         badge.style.textAlign = 'center';
                         badge.style.padding = '0.1vw 0';
                         badge.style.whiteSpace = 'nowrap';
                         badge.style.overflow = 'hidden';
                         badge.style.textOverflow = 'ellipsis';
                         slotDiv.appendChild(badge);
                     }
                }
                stagingArea.appendChild(slotDiv);
            }
        }
    },

    showVillagePanel: function(village) {
        if (!village) return;
        document.getElementById('vp-name').innerText = village.name;
        document.getElementById('vp-pop').innerText = village.pop;
        document.getElementById('vp-happiness').innerText = village.happiness;
        document.getElementById('vp-green').innerText = village.greenSupport;

        let infHtml = '';
        window.STATE.players.forEach(p => {
            const inf = village.influences[p.index] || 0;
            infHtml += `<div style="color:${p.company.color}">${p.company.name}: ${inf}%</div>`;
        });
        if (infHtml === '') infHtml = '無公司進駐';

        const currentPlayer = window.STATE.players[window.STATE.currentPlayerIndex];
        if (currentPlayer) {
            const dp = currentPlayer.darknessPoints !== undefined ? currentPlayer.darknessPoints : 1;
            infHtml += `<div style="border-top:1px dashed #555; margin-top:0.5vw; padding-top:0.5vw; color:#a64dff; font-weight:bold;">我方黑暗點數: ${dp} / 10</div>`;
        }

        document.getElementById('vp-influences').innerHTML = infHtml;

        document.getElementById('village-panel').style.display = 'block';
    },

    hideVillagePanel: function() {
        document.getElementById('village-panel').style.display = 'none';
    },

    updateHUD: function(player) {
        document.getElementById('turn-count').innerText = window.STATE.turnCount;
        document.getElementById('current-year').innerText = window.STATE.year || 1;
        document.getElementById('current-month').innerText = window.STATE.month;
        document.getElementById('current-week').innerText = window.STATE.week;

        const dayMap = {1:'一', 2:'二', 3:'三', 4:'四', 5:'五', 6:'六', 7:'日'};
        const currentDaySpan = document.getElementById('current-day');
        if (currentDaySpan) {
            currentDaySpan.innerText = '星期' + (dayMap[window.STATE.dayOfWeek] || '一');
        }

        const weatherMap = {
            'sun': '晴天',
            'cloudy': '多雲',
            'rain': '雨天',
            'heavy_rain': '豪雨',
            'storm': '颱風',
            'typhoon': '颱風',
            'monsoon_ne': '東北季風',
            'monsoon_sw': '西南季風'
        };
        const currentWeatherSpan = document.getElementById('current-weather');
        if (currentWeatherSpan) {
            currentWeatherSpan.innerText = weatherMap[window.STATE.weather] || window.STATE.weather;
        }

        // Render all active players status in hud-details
        const hudDetails = document.getElementById('hud-details');
        if (hudDetails) {
            let html = '<table style="width:100%; border-collapse:collapse; font-size:1.1vw; color:#fff; text-align:left; margin-top:0.5vw;">';
            html += '<tr style="border-bottom:1px solid #555; color:#ffcc00;"><th style="padding:0.2vw;">公司</th><th style="padding:0.2vw;">資金</th><th style="padding:0.2vw;">綠電</th><th style="padding:0.2vw;">耐久</th><th style="padding:0.2vw;">盈餘</th><th style="padding:0.2vw;">黑暗</th></tr>';

            window.STATE.players.forEach(p => {
                const isCurrent = player && p.index === player.index;
                const borderStyle = isCurrent ? 'border: 2px solid #fff; background:rgba(255,255,255,0.15);' : '';

                let avgHealth = Math.round(((p.hqHealth !== undefined ? p.hqHealth : 100) + (p.facilityHealth !== undefined ? p.facilityHealth : 100)) / 2);
                let netProfit = p.lastNetProfit !== undefined ? p.lastNetProfit : -200;
                let netProfitText = netProfit >= 0 ? `+${netProfit}` : `${netProfit}`;
                let netColor = netProfit >= 0 ? '#00ff00' : '#ff4d4d';
                let dp = p.darknessPoints !== undefined ? p.darknessPoints : 1;

                html += `<tr style="${borderStyle} cursor:pointer;" onclick="event.stopPropagation(); window.RENDERER.showPlayerDetails(${p.index});">
                    <td style="padding:0.3vw; color:${p.company.color}; display:flex; align-items:center; gap:0.2vw; white-space:nowrap;">
                        <img src="${p.company.logo}" style="width:1.2vw; height:1.2vw; object-fit:contain;">
                        ${p.company.name}
                    </td>
                    <td style="padding:0.3vw;">${p.money}G</td>
                    <td style="padding:0.3vw; color:#00ffcc; font-weight:bold;">${p.power || 0} kW</td>
                    <td style="padding:0.3vw; color:${avgHealth > 70 ? '#00ff00' : (avgHealth > 40 ? '#ffcc00' : '#ff3333')}">${avgHealth}%</td>
                    <td style="padding:0.3vw; color:${netColor};">${netProfitText}G</td>
                    <td style="padding:0.3vw; color:#a64dff; font-weight:bold;">${dp}/10</td>
                </tr>`;
            });
            html += '</table>';
            hudDetails.innerHTML = html;
        }

        if (player && player.company) {
            this.hud.style.borderColor = player.company.color;
            let avatarImg = document.getElementById('hud-avatar');
            if (avatarImg) {
                avatarImg.src = player.company.logo;
                avatarImg.style.border = `2px solid ${player.company.color}`;
            }
        }
    },

    centerOnHQIndex: function(index) {
        const p = window.STATE.players[index];
        if (p) this.centerOnHQ(p);
    },

    calculateFinance: function(p) {
        let solarCount = (p.buildings || []).filter(b => b.type === 'solar_horiz' || b.type === 'solar_vert').length;
        let windCount = (p.buildings || []).filter(b => b.type === 'wind_onshore').length;
        let offshoreCount = (p.buildings || []).filter(b => b.type === 'wind_offshore').length;
        let incineratorCount = (p.buildings || []).filter(b => b.type === 'incinerator').length;
        let poleCount = (p.buildings || []).filter(b => b.type === 'pole').length;
        let towerCount = (p.buildings || []).filter(b => b.type === 'tower').length;

        // Calculate and update the player's total green power capacity (in kW)
        p.power = (solarCount * 100) + (windCount * 200) + (offshoreCount * 500) + (incineratorCount * 300);

        // Weather multipliers
        let wSolar = 1.0;
        let wWind = 1.0;
        let wOffshore = 1.0;

        let wType = window.STATE.weather || 'sun';
        if (wType === 'sun') {
            wSolar = 1.5;
            wWind = 0.8;
            wOffshore = 0.9;
        } else if (wType === 'cloudy') {
            wSolar = 0.6;
            wWind = 0.9;
            wOffshore = 1.0;
        } else if (wType === 'rain') {
            wSolar = 0.3;
            wWind = 1.0;
            wOffshore = 1.15;
        } else if (wType === 'heavy_rain') {
            wSolar = 0.1;
            wWind = 1.2;
            wOffshore = 1.35;
        } else if (wType === 'storm' || wType === 'typhoon') {
            wSolar = 0.0;
            wWind = 0.0;
            wOffshore = 0.0; // Shut down for safety during extreme weather
        } else if (wType === 'monsoon_ne') {
            wSolar = 0.5;
            wWind = 1.4;
            wOffshore = 1.9; // High efficiency in Taiwan Strait under northeast winter monsoon
        } else if (wType === 'monsoon_sw') {
            wSolar = 1.2;
            wWind = 1.1;
            wOffshore = 1.35;
        }

        let facH = p.facilityHealth !== undefined ? p.facilityHealth : 100;
        let hqH = p.hqHealth !== undefined ? p.hqHealth : 100;
        let healthFactor = facH / 100;

        // Taipower FIT calculations (Capacity * WeatherFactor * FITRate * ScaleFactor * Health)
        let solarIncome = Math.round(solarCount * 100 * wSolar * 4.5 * 0.5 * healthFactor);
        let windIncome = Math.round(windCount * 200 * wWind * 2.8 * 0.5 * healthFactor);
        let offshoreIncome = Math.round(offshoreCount * 500 * wOffshore * 5.5 * 0.5 * healthFactor);
        let incineratorIncome = Math.round(incineratorCount * 300 * 1.0 * 3.5 * 0.5 * healthFactor);
        let smartGridIncome = p.smartGrid ? 1000 : 0;
        let grossIncome = solarIncome + windIncome + offshoreIncome + incineratorIncome + smartGridIncome;

        // Transmission Cost
        let transCost = window.TRANSMISSION.calculateCost(p, grossIncome);
        let transCostRate = transCost.rate;
        let transCostExpense = transCost.expense;
        let generationIncome = grossIncome - transCostExpense;

        let localCrewSalary = (p.localCrews || 0) * 300;
        let foreignCrewSalary = (p.foreignCrews || 0) * 800;
        let maintenanceExpense = Math.round(200 + (100 - hqH) * 4 + (p.buildings || []).length * 10) + localCrewSalary + foreignCrewSalary;
        let net = generationIncome - maintenanceExpense;

        return {
            solarIncome,
            windIncome,
            offshoreIncome,
            incineratorIncome,
            smartGridIncome,
            grossIncome,
            transCostRate,
            transCostExpense,
            generationIncome,
            maintenanceExpense,
            net
        };
    },

    showPlayerDetails: function(playerIndex) {
        const p = window.STATE.players[playerIndex];
        if (!p) return;

        document.getElementById('details-player-name').innerText = p.company.name + ' 經營詳情';

        let hqH = p.hqHealth !== undefined ? p.hqHealth : 100;
        let facH = p.facilityHealth !== undefined ? p.facilityHealth : 100;

        document.getElementById('details-hq-health').innerText = `${hqH}%`;
        document.getElementById('details-hq-bar').style.width = `${hqH}%`;
        document.getElementById('details-hq-bar').style.background = hqH > 70 ? '#33cc33' : (hqH > 40 ? '#ffcc00' : '#ff3333');

        document.getElementById('details-facility-health').innerText = `${facH}%`;
        document.getElementById('details-facility-bar').style.width = `${facH}%`;
        document.getElementById('details-facility-bar').style.background = facH > 70 ? '#33cc33' : (facH > 40 ? '#ffcc00' : '#ff3333');

        const finance = this.calculateFinance(p);

        const localCrewSalary = (p.localCrews || 0) * 300;
        const foreignCrewSalary = (p.foreignCrews || 0) * 800;
        const crewSalaryText = localCrewSalary + foreignCrewSalary > 0
            ? `<br>👷 工班薪資：<span style="color:#ff4d4d;">-${localCrewSalary + foreignCrewSalary} G</span> (本地:${p.localCrews || 0} | 外國:${p.foreignCrews || 0})`
            : '';
        const smartGridText = finance.smartGridIncome > 0
            ? ` | 智慧電網:<span style="color:#00ff00;">+${finance.smartGridIncome} G</span>`
            : '';

        const financeDetails = `
            💸 總資金：<span style="color:#ffcc00; font-weight:bold;">${p.money} G</span> | 🌑 黑暗點數：<span style="color:#a64dff; font-weight:bold;">${p.darknessPoints !== undefined ? p.darknessPoints : 1} / 10</span><br>
            ⚡ 發電毛收益：<span style="color:#00ff00;">+${finance.grossIncome} G</span> (光電:${finance.solarIncome} | 陸風:${finance.windIncome} | 離風:${finance.offshoreIncome} | 焚化:${finance.incineratorIncome}${smartGridText})<br>
            ⚡ 輸電/賣電成本：<span style="color:#ff4d4d;">-${finance.transCostExpense} G</span> (費率:${(finance.transCostRate * 100).toFixed(0)}%)<br>
            🔧 營運與維運支出：<span style="color:#ff4d4d;">-${finance.maintenanceExpense} G</span> (基礎與耐久折損)${crewSalaryText}<br>
            📈 每月淨盈餘：<span style="font-weight:bold; color:${finance.net >= 0 ? '#00ff00' : '#ff4d4d'}">${finance.net >= 0 ? '+' : ''}${finance.net} G</span>
        `;
        document.getElementById('details-financials').innerHTML = financeDetails;

        // Render conic-gradient pie chart
        this.renderFinancialPie('details-finance-chart', finance);

        // Render villages influence
        let vHtml = '';
        window.STATE.villages.forEach(v => {
            let inf = v.influences[p.index] || 0;
            vHtml += `<div style="border-bottom:1px solid rgba(255,255,255,0.1); padding:0.2vw 0;">
                <b>${v.name}</b>： 支持度 <span style="color:#ffcc00">${v.greenSupport}%</span> | 影響力 <span style="color:${p.company.color}">${inf}%</span>
            </div>`;
        });
        document.getElementById('details-villages').innerHTML = vHtml;

        // Render work crews info and management buttons
        const localCrews = p.localCrews || 0;
        const foreignCrews = p.foreignCrews || 0;
        const activeLandConsts = (window.STATE.constructions || []).filter(c => c.companyId === p.company.id && c.type !== 'wind_offshore').length;
        const availableLandCrews = (1 + localCrews) - activeLandConsts;

        let crewHtml = `
            <div style="margin-top: 0.5vw; border-top: 1px dashed rgba(255,255,255,0.2); padding-top: 0.5vw;">
                🏠 原始工班：1 | 👷 本地工班：${localCrews} / 2 | 🚢 外國工班：${foreignCrews}<br>
                ⚡ 陸地可用工班：<span style="color:${availableLandCrews > 0 ? '#00ff00' : '#ff4d4d'}; font-weight:bold;">${availableLandCrews}</span> (正在施工：${activeLandConsts})<br>
                <span style="font-size:0.9vw; color:#aaa;">* 陸地工程需消耗陸地可用工班。離岸風電工期中必須維持外國工班，施工完工時外國工班會立即解散。</span>
            </div>
        `;

        const activePlayer = window.STATE.players[window.STATE.currentPlayerIndex];
        if (activePlayer.index === p.index && !activePlayer.isAI) {
            crewHtml += `
                <div style="margin-top: 0.5vw; display: flex; gap: 0.5vw;">
                    <button class="hud-action-btn" style="background:#0055ff; font-size:0.9vw; padding:0.3vw 0.6vw;" ${p.money < 500 || localCrews >= 2 ? 'disabled' : ''} onclick="window.RENDERER.hireLocalCrew(${p.index})">
                        聘請本地工班 (-500G)
                    </button>
                    <button class="hud-action-btn" style="background:#ff5500; font-size:0.9vw; padding:0.3vw 0.6vw;" ${localCrews <= 0 ? 'disabled' : ''} onclick="window.RENDERER.dismissLocalCrew(${p.index})">
                        解聘本地工班 (所有村落信任度-10%)
                    </button>
                </div>
            `;
        }
        document.getElementById('details-crews').innerHTML = crewHtml;

        // Show/hide repair button based on player turn and health
        const repairBtn = document.getElementById('btn-repair-player');
        if (repairBtn) {
            if (activePlayer.index === p.index && !activePlayer.isAI && (hqH < 100 || facH < 100)) {
                repairBtn.style.display = 'block';
                repairBtn.disabled = activePlayer.money < 500;
                repairBtn.onclick = () => {
                    this.repairPlayer(p.index);
                };
            } else {
                repairBtn.style.display = 'none';
            }
        }

        document.getElementById('player-details-popup').style.display = 'flex';
    },

    renderFinancialPie: function(containerId, finance) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const slices = [
            { label: '光電', value: finance.solarIncome, color: '#ffe066' },
            { label: '陸風', value: finance.windIncome, color: '#8fd3ff' },
            { label: '離風', value: finance.offshoreIncome, color: '#66ffd9' },
            { label: '焚化', value: finance.incineratorIncome, color: '#ff6666' },
            { label: '輸電', value: finance.transCostExpense, color: '#e066ff' },
            { label: '運維', value: finance.maintenanceExpense, color: '#ff9966' }
        ].filter(item => item.value > 0);

        const total = slices.reduce((sum, item) => sum + item.value, 0);
        if (!total) {
            container.innerHTML = `<div class="finance-pie" style="background:#333;"></div>`;
            return;
        }

        let currentAngle = 0;
        const gradientParts = slices.map(item => {
            const start = currentAngle;
            const sweep = (item.value / total) * 360;
            currentAngle += sweep;
            return `${item.color} ${start}deg ${currentAngle}deg`;
        });

        const legend = slices.map(item => {
            return `<div class="finance-legend-item"><span><i class="finance-legend-swatch" style="background:${item.color}"></i>${item.label}</span><span>${item.value}G</span></div>`;
        }).join('');

        container.innerHTML = `
            <div class="finance-pie" style="background: conic-gradient(${gradientParts.join(', ')});"></div>
            <div class="finance-legend">
                ${legend}
            </div>
        `;
    },

    hidePlayerDetails: function() {
        document.getElementById('player-details-popup').style.display = 'none';
    },

    showShop: function() {
        const player = window.STATE.players[window.STATE.currentPlayerIndex];
        if (!player || player.isAI) return;

        document.getElementById('shop-player-money').innerText = player.money;

        const listDiv = document.getElementById('shop-cards-list');
        if (listDiv) {
            listDiv.innerHTML = '';
            listDiv.style.gridTemplateColumns = 'repeat(4, 1fr)';

            const shopCards = window.ACTION_CARDS.filter(c => c.type === 'def' || c.type === 'pr');
            // Sort to place defense cards first, then persuasion (PR) cards
            shopCards.sort((a, b) => {
                if (a.type === b.type) return 0;
                return a.type === 'def' ? -1 : 1;
            });

            shopCards.forEach(c => {
                const cost = window.getCardCost(c);

                const cardEl = document.createElement('div');
                cardEl.className = 'ui-panel';
                cardEl.style = 'background: #000055; border: 2px solid #fff; padding: 0.8vw; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 0.4vw; box-sizing: border-box;';

                cardEl.innerHTML = `
                    <div style="font-weight: bold; font-size: 1vw; color: #ffcc00; margin-bottom: 0.2vw; height: 2.2vw; display: flex; align-items: center; justify-content: center;">${c.name}</div>
                    <div style="width: 7vw; height: 10.5vw; background-image: url('assets/${c.img}'); background-size: cover; border: 2px solid #fff; border-radius: 0.5vw; margin-bottom: 0.3vw;"></div>
                    <div style="font-size: 0.8vw; color: #fff; height: 3.5vw; display: flex; align-items: center; justify-content: center; line-height: 1.3;">${c.desc}</div>
                    <div style="font-weight: bold; font-size: 0.95vw; color: #ffd700; margin-top: 0.3vw;">價格: ${cost} G</div>
                    <button class="hud-action-btn" style="background: ${player.money >= cost ? '#4CAF50' : '#888'}; color: #fff; border: 1px solid #fff; width: 95%; margin: 0.3vw auto 0 auto; font-size: 0.9vw; padding: 0.3vw 0;" ${player.money < cost ? 'disabled' : ''} onclick="window.RENDERER.buyCardFromShop('${c.id}')">
                        ${player.money >= cost ? '購買' : '資金不足'}
                    </button>
                `;
                listDiv.appendChild(cardEl);
            });
        }

        document.getElementById('card-shop-modal').style.display = 'flex';
    },

    hideShop: function() {
        document.getElementById('card-shop-modal').style.display = 'none';
    },

    buyCardFromShop: function(cardId) {
        const player = window.STATE.players[window.STATE.currentPlayerIndex];
        if (!player || player.isAI) return;

        const success = window.ENGINE.buyCard(player, cardId);
        if (success) {
            // Update HUD & Hand & Shop
            this.updateHUD(player);
            this.renderHand(player);
            this.showShop(); // Refresh shop display (to update money and buttons)
            alert(`成功購買【${window.ACTION_CARDS.find(c=>c.id===cardId).name}】，已置入手牌區！`);
        }
    },

    repairPlayer: function(playerIndex) {
        const p = window.STATE.players[playerIndex];
        if (!p || p.money < 500) return;

        p.money -= 500;
        p.hqHealth = 100;
        p.facilityHealth = 100;

        if (p.hq) {
            this.playMoveAnimation(p.hq.c - 1, p.hq.r, p.hq.c, p.hq.r, 'crew_yellow_line_repair', () => {
                alert(`${p.company.name} 總部與設施維修完成！`);
                this.updateHUD(p);
                this.hidePlayerDetails();
            });
        } else {
            alert(`${p.company.name} 總部與設施維修完成！`);
            this.updateHUD(p);
            this.hidePlayerDetails();
        }
    },

    spawnAttackEffect: function(type, targetPlayer) {
        if (!targetPlayer || !targetPlayer.hq) return;

        let mapDiv = document.getElementById('map');
        if(!mapDiv) return;

        let cellWidth = 400 / window.MAP.cols;
        let cellHeight = 240 / window.MAP.rows;
        let left = targetPlayer.hq.c * cellWidth;
        let top = targetPlayer.hq.r * cellHeight;

        if (type === 'atk_rumor') {
            let el = document.createElement('div');
            el.className = 'anim-rumor';
            el.style.left = left + 'vw';
            el.style.top = top + 'vw';
            mapDiv.appendChild(el);
            setTimeout(() => el.remove(), 2000);
        } else if (type === 'atk_fire') {
            // Spawn 25 fire particles randomly around the target player's 2x2 HQ
            let count = 25;
            for(let i=0; i<count; i++) {
                let el = document.createElement('div');
                el.className = 'anim-fire-particle';
                let offsetX = Math.random() * cellWidth * 1.8;
                let offsetY = Math.random() * cellHeight * 1.8;
                el.style.left = (left + offsetX) + 'vw';
                el.style.top = (top + offsetY) + 'vw';
                el.style.animationDelay = (Math.random() * 1.5) + 's';

                // Randomize particle size slightly
                let size = 0.8 + Math.random() * 1.0;
                el.style.width = size + 'vw';
                el.style.height = size + 'vw';

                mapDiv.appendChild(el);
                setTimeout(() => el.remove(), 3000);
            }
        } else {
            let count = 3 + Math.floor(Math.random() * 3);
            for(let i=0; i<count; i++) {
                let el = document.createElement('div');
                el.className = 'anim-protester';
                let offsetX = (Math.random() - 0.5) * cellWidth * 3;
                let offsetY = (Math.random() - 0.5) * cellHeight * 3;
                el.style.left = (left + offsetX) + 'vw';
                el.style.top = (top + offsetY) + 'vw';
                el.style.animationDelay = (Math.random() * 0.4) + 's';
                mapDiv.appendChild(el);
                setTimeout(() => el.remove(), 2500);
            }
        }
    },

    setWeatherOverlay: function(weatherType) {
        const overlay = document.getElementById('weather-overlay');
        if (!overlay) return;

        if (weatherType === 'sun') {
            overlay.style.backgroundImage = "url('assets/climate/sun.png')";
            overlay.style.backgroundSize = "15vw 15vw";
            overlay.style.backgroundPosition = "left top";
            overlay.style.backgroundRepeat = "no-repeat";
            overlay.style.opacity = '0.7';
        } else if (weatherType === 'monsoon_ne') {
            overlay.style.backgroundImage = "url('assets/climate/weather_monsoon_ne.png')";
            overlay.style.backgroundSize = "100% 100%";
            overlay.style.backgroundPosition = "center";
            overlay.style.backgroundRepeat = "no-repeat";
            overlay.style.opacity = '0.7';
        } else if (weatherType === 'monsoon_sw') {
            overlay.style.backgroundImage = "url('assets/climate/weather_monsoon_sw.png')";
            overlay.style.backgroundSize = "100% 100%";
            overlay.style.backgroundPosition = "center";
            overlay.style.backgroundRepeat = "no-repeat";
            overlay.style.opacity = '0.7';
        } else if (weatherType === 'heavy_rain' || weatherType === 'typhoon' || weatherType === 'storm') {
            overlay.style.backgroundImage = "url('assets/climate/storm.png')";
            overlay.style.backgroundSize = "100% 100%";
            overlay.style.backgroundPosition = "center";
            overlay.style.backgroundRepeat = "no-repeat";
            overlay.style.opacity = '0.7';
        } else {
            overlay.style.opacity = '0';
        }
    },

    hireLocalCrew: function(playerIndex) {
        const p = window.STATE.players[playerIndex];
        if (!p || p.money < 500 || (p.localCrews || 0) >= 2) return;

        p.money -= 500;
        p.localCrews = (p.localCrews || 0) + 1;
        alert(`${p.company.name} 成功聘請 1 名本地工班（花費 500G，每月薪資支出增加 300G）！`);
        this.showPlayerDetails(playerIndex);
        this.updateHUD(p);
    },

    dismissLocalCrew: function(playerIndex) {
        const p = window.STATE.players[playerIndex];
        if (!p || (p.localCrews || 0) <= 0) return;

        if (confirm(`確定要解聘 1 名本地工班嗎？\n這會使本公司在所有村落的信任度（影響力）降低 10%！`)) {
            p.localCrews = Math.max(0, p.localCrews - 1);

            // Decrease influence in all villages by 10%
            window.STATE.villages.forEach(v => {
                if (v.influences) {
                    v.influences[p.index] = Math.max(0, (v.influences[p.index] || 0) - 10);
                }
            });

            alert(`${p.company.name} 已解聘 1 名本地工班！各村落對您的信任度下降了 10%。`);
            this.showPlayerDetails(playerIndex);
            this.updateHUD(p);
        }
    },

    showEndgame: function(winner) {
        const modal = document.getElementById('endgame-modal');
        if (!modal) return;

        // Set winner text
        const winnerEl = document.getElementById('endgame-winner');
        if (winnerEl) {
            winnerEl.innerText = `🏆 最終贏家：${winner.company.name} 🏆`;
        }

        // 1. Populate rankings list
        const rankingsList = document.getElementById('rankings-list');
        if (rankingsList) {
            rankingsList.innerHTML = '';

            // Sort players by power desc
            const sortedPlayers = [...window.STATE.players].sort((a, b) => b.power - a.power);
            sortedPlayers.forEach((p, idx) => {
                const tr = document.createElement('tr');
                let rowStyle = '';
                if (p.index === winner.index) {
                    rowStyle = 'background: rgba(255, 215, 0, 0.15); font-weight: bold; border: 1px solid gold;';
                }
                tr.style = rowStyle;

                // Rank medal/number
                let rankText = idx + 1;
                if (idx === 0) rankText = '🥇';
                else if (idx === 1) rankText = '🥈';
                else if (idx === 2) rankText = '🥉';

                tr.innerHTML = `
                    <td style="padding: 0.8vw; text-align: center; font-size: 1.2rem;">${rankText}</td>
                    <td style="padding: 0.8vw; text-align: left; color: ${p.company.color || '#fff'}; font-size: 1.2rem;">
                        <span style="display:inline-block; width: 1rem; height: 1rem; margin-right: 0.5rem; background: ${p.company.color}; border: 1px solid #fff; vertical-align: middle;"></span>
                        ${p.company.name} ${p.isAI ? '(AI)' : '(學生)'}
                    </td>
                    <td style="padding: 0.8vw; text-align: right; color: #00ffcc; font-size: 1.2rem; font-weight: bold;">${Math.round(p.power).toLocaleString()} kW</td>
                    <td style="padding: 0.8vw; text-align: right; color: #ffd700; font-size: 1.2rem;">${Math.round(p.money).toLocaleString()} G</td>
                    <td style="padding: 0.8vw; text-align: center; font-size: 1.2rem;">${p.stats?.buildingsBuilt || 0}</td>
                `;
                rankingsList.appendChild(tr);
            });
        }

        // 2. Initialize student select dropdown
        const playerSelect = document.getElementById('eg-player-select');
        if (playerSelect) {
            playerSelect.innerHTML = '';
            window.STATE.players.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.index;
                opt.innerText = `${p.company.name} ${p.isAI ? '(AI)' : '(學生)'}`;
                playerSelect.appendChild(opt);
            });
            // Select first human player if available, else first player
            const firstHuman = window.STATE.players.find(p => !p.isAI);
            playerSelect.value = firstHuman ? firstHuman.index : 0;
        }

        // 3. Render analysis for selected player
        const activePlayerIdx = playerSelect ? parseInt(playerSelect.value) : 0;
        this.updateEndgameAnalysis(activePlayerIdx);

        // 4. Initialize Certificate dates
        const dateInput = document.getElementById('cert-input-date');
        if (dateInput) {
            const today = new Date();
            const yy = today.getFullYear();
            const mm = today.getMonth() + 1;
            const dd = today.getDate();
            dateInput.value = `${yy} 年 ${mm} 月 ${dd} 日`;
        }

        // Sync certificate dynamic preview initially
        this.syncCertificateData();

        // 5. Bind Button events if not already done
        const restartBtn = document.getElementById('btn-restart');
        if (restartBtn) {
            restartBtn.onclick = () => {
                window.location.reload();
            };
        }

        const printBtn = document.getElementById('btn-print-cert');
        if (printBtn) {
            printBtn.onclick = () => {
                window.print();
            };
        }

        // Default tab is rankings
        this.switchEndgameTab('rankings');

        // Show modal as flex container
        modal.style.display = 'flex';
    },

    switchEndgameTab: function(tabName) {
        // Toggle tab button active classes
        const tabs = ['rankings', 'analysis', 'certificate'];
        tabs.forEach(t => {
            const btn = document.getElementById(`tab-btn-${t}`);
            const panel = document.getElementById(`eg-panel-${t}`);
            if (btn) {
                if (t === tabName) btn.classList.add('active');
                else btn.classList.remove('active');
            }
            if (panel) {
                if (t === tabName) panel.classList.add('active');
                else panel.classList.remove('active');
            }
        });
    },

    updateEndgameAnalysis: function(playerIndex) {
        const p = window.STATE.players[playerIndex];
        if (!p || !p.learningReport) return;

        const report = p.learningReport;
        const scores = report.scores;

        // 1. Populate curriculum progress bars
        const barContainer = document.getElementById('analysis-curriculum-bars');
        if (barContainer) {
            barContainer.innerHTML = `
                <div class="curriculum-bar-item">
                    <div class="curriculum-bar-label-row">
                        <span>社會理解（公民參與、地方關係）</span>
                        <span>${scores.socialScore}%</span>
                    </div>
                    <div class="curriculum-bar-bg">
                        <div class="curriculum-bar-fill fill-social" style="width: ${scores.socialScore}%;"></div>
                    </div>
                </div>
                <div class="curriculum-bar-item">
                    <div class="curriculum-bar-label-row">
                        <span>永續決策（資源配置、環境共生）</span>
                        <span>${scores.sustainScore}%</span>
                    </div>
                    <div class="curriculum-bar-bg">
                        <div class="curriculum-bar-fill fill-sustain" style="width: ${scores.sustainScore}%;"></div>
                    </div>
                </div>
                <div class="curriculum-bar-item">
                    <div class="curriculum-bar-label-row">
                        <span>風險管理（天災預警、電網維修）</span>
                        <span>${scores.riskScore}%</span>
                    </div>
                    <div class="curriculum-bar-bg">
                        <div class="curriculum-bar-fill fill-risk" style="width: ${scores.riskScore}%;"></div>
                    </div>
                </div>
                <div class="curriculum-bar-item">
                    <div class="curriculum-bar-label-row">
                        <span>資訊應用（資料解讀、營運控制）</span>
                        <span>${scores.infoScore}%</span>
                    </div>
                    <div class="curriculum-bar-bg">
                        <div class="curriculum-bar-fill fill-info" style="width: ${scores.infoScore}%;"></div>
                    </div>
                </div>
                <div class="curriculum-bar-item">
                    <div class="curriculum-bar-label-row">
                        <span>公共溝通（地方說明、綠能民意）</span>
                        <span>${scores.publicScore}%</span>
                    </div>
                    <div class="curriculum-bar-bg">
                        <div class="curriculum-bar-fill fill-public" style="width: ${scores.publicScore}%;"></div>
                    </div>
                </div>
            `;
        }

        // 2. Set SDG & ESG best achievements
        const sdgTitle = document.getElementById('analysis-sdg-title');
        const sdgDesc = document.getElementById('analysis-sdg-desc');
        if (sdgTitle && sdgDesc) {
            sdgTitle.innerText = report.bestSDG.title;
            sdgDesc.innerText = report.bestSDG.desc;
        }

        const esgTitle = document.getElementById('analysis-esg-title');
        const esgDesc = document.getElementById('analysis-esg-desc');
        if (esgTitle && esgDesc) {
            esgTitle.innerText = report.bestESG.label;
            esgDesc.innerText = report.bestESG.desc;
        }

        // 3. Set teacher feedback comments
        const feedbackEl = document.getElementById('analysis-feedback');
        if (feedbackEl) {
            feedbackEl.innerHTML = report.feedback.map(f => `<div>• ${f}</div>`).join('');
        }

        // Sync certificate layout since player selection changed
        this.syncCertificateData();
    },

    syncCertificateData: function() {
        const playerSelect = document.getElementById('eg-player-select');
        const playerIndex = playerSelect ? parseInt(playerSelect.value) : 0;
        const p = window.STATE.players[playerIndex];
        if (!p || !p.learningReport) return;

        // Get form values
        const nameInput = document.getElementById('cert-input-name');
        const classInput = document.getElementById('cert-input-class');
        const dateInput = document.getElementById('cert-input-date');

        const studentName = (nameInput && typeof nameInput.value === 'string' ? nameInput.value.trim() : '') || "\u3000\u3000\u3000";
        const schoolClass = (classInput && typeof classInput.value === 'string' ? classInput.value.trim() : '') || "\u3000\u3000\u3000";
        const certDate = (dateInput && typeof dateInput.value === 'string' ? dateInput.value.trim() : '') || "\u3000\u5e74\u3000\u6708\u3000\u65e5";

        // Dynamic highlights
        const report = p.learningReport;
        const totalPower = Math.round(p.power).toLocaleString();

        const certHtml = `
            <div class="certificate-layout">
                <div class="cert-border-inner">
                    <div class="cert-header">台灣綠能生存戰</div>
                    <div class="cert-title">學習成果榮譽獎狀</div>

                    <div class="cert-recipient-row">
                        茲證明 <span class="cert-class-underline">${schoolClass}</span> 學生 <span class="cert-name-underline">${studentName}</span>
                    </div>

                    <div class="cert-body">
                        在綠能模擬學習評量中，代表 <span class="cert-company-highlight">${p.company.name}</span> 團隊表現優異。在面對地方溝通、能源配置與極端天災威脅下，成功完成以下卓越事蹟：
                    </div>

                    <ul class="cert-highlights">
                        <li><strong>SDGs 卓越面向：</strong>${report.bestSDG.title}。${report.bestSDG.desc.split('。')[0]}。</li>
                        <li><strong>ESG 核心績效：</strong>${report.bestESG.label}。${report.bestESG.desc.split('。')[0]}。</li>
                        <li><strong>終局電網成果：</strong>成功運作共計 ${report.cleanBuilt} 座綠能發電廠，累積產出電力高達 ${totalPower} kW。</li>
                    </ul>

                    <div class="cert-honor">
                        榮獲教育學習頭銜：<span class="cert-honor-title">${report.title}</span>
                    </div>

                    <div class="cert-footer">
                        <div class="cert-date">簽發日期：${certDate}</div>
                        <div class="cert-seal-wrap">
                            <div class="cert-seal">綠能評鑑<br>小組印</div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Populate preview container
        const previewContainer = document.getElementById('cert-view-container');
        if (previewContainer) {
            previewContainer.innerHTML = certHtml;
        }

        // Populate printing container
        const printArea = document.getElementById('certificate-print-area');
        if (printArea) {
            printArea.innerHTML = certHtml;
        }
    }
};
