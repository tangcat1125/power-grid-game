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
        
        // Actions setup
        const actionBtns = document.querySelectorAll('.hud-action-btn');
        actionBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                if(e.target.innerText === '建設') {
                    // Hide HUD temporarily to build
                    document.getElementById('card-actions').style.display = 'none';
                    alert('【建設模式啟動】\\n現在可以點擊地圖鋪設電塔！');
                } else if(e.target.innerText === '回卡牌區') {
                    document.getElementById('card-actions').style.display = 'flex';
                }
            });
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
                marker.style.width = (2 * cellWidth) + 'vw'; // default 2x2
                marker.style.height = (2 * cellHeight) + 'vw';
                marker.style.backgroundImage = `url('${p.company.logo}')`;
                marker.style.backgroundSize = 'contain';
                marker.style.backgroundPosition = 'center';
                marker.style.backgroundRepeat = 'no-repeat';
                marker.style.border = `0.3vw solid ${p.company.color}`;
                marker.style.borderRadius = '0.5vw';
                marker.style.boxShadow = `0 0 1vw ${p.company.color}`;
                marker.style.zIndex = '90';
                this.mapDiv.appendChild(marker);
            }
            if (p.buildings) {
                p.buildings.forEach(b => {
                    let marker = document.createElement('div');
                    marker.className = 'plant-marker';
                    marker.style.position = 'absolute';
                    marker.style.left = (b.c * cellWidth) + 'vw';
                    marker.style.top = (b.r * cellHeight) + 'vw';
                    marker.style.width = (2 * cellWidth) + 'vw';
                    marker.style.height = (2 * cellHeight) + 'vw';
                    
                    let bgImg = '';
                    if (b.type === 'substation') bgImg = 'substation.png';
                    else if (b.type === 'pole') bgImg = 'power_pole.png';
                    else if (b.type === 'solar_horiz') bgImg = 'solar_horizontal.png';
                    else if (b.type === 'solar_vert') bgImg = 'solar_vertical.png';
                    else if (b.type === 'wind_onshore') bgImg = 'wind_onshore.png';
                    else if (b.type === 'wind_offshore') bgImg = 'wind_offshore.png';
                    else if (b.type === 'hq') return; // rendered separately

                    marker.style.backgroundImage = `url('assets/buildings/${bgImg}')`;
                    marker.style.backgroundSize = 'contain';
                    marker.style.backgroundPosition = 'center';
                    marker.style.backgroundRepeat = 'no-repeat';
                    marker.style.zIndex = '85';
                    marker.style.borderBottom = `0.3vw solid ${p.company.color}`;
                    this.mapDiv.appendChild(marker);
                });
            }
        });
        this.updatePlayerLines();
    },

    updatePlayerLines: function() {
        const svg = document.getElementById('player-lines');
        if (!svg) return;
        svg.innerHTML = '';

        window.STATE.players.forEach(p => {
            if (!p.hq) return;
            
            // Loop through finished buildings
            const activeGens = (p.buildings || []).filter(b => b.type === 'solar_horiz' || b.type === 'solar_vert' || b.type === 'wind_onshore' || b.type === 'wind_offshore' || b.type === 'substation' || b.type === 'pole');
            
            activeGens.forEach(b => {
                let startX = b.c + 1;
                let startY = b.r + 1;
                let endX = p.hq.c + 1;
                let endY = p.hq.r + 1;

                // Orthogonal routing logic
                let midX = (startX + endX) / 2;
                let pathD = `M ${startX} ${startY} L ${midX} ${startY} L ${midX} ${endY} L ${endX} ${endY}`;

                // Create SVG path element for line
                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                path.setAttribute('d', pathD);
                path.setAttribute('stroke', p.company.color);
                path.setAttribute('stroke-width', '0.12');
                path.setAttribute('fill', 'none');
                path.setAttribute('opacity', '0.85');
                path.setAttribute('stroke-linecap', 'round');
                path.setAttribute('stroke-linejoin', 'round');
                svg.appendChild(path);

                // Flow animation for electricity (lightning symbol)
                const animText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                animText.setAttribute('fill', p.company.color);
                animText.setAttribute('font-size', '0.75');
                animText.setAttribute('text-anchor', 'middle');
                animText.setAttribute('dominant-baseline', 'middle');
                animText.setAttribute('class', 'power-burst');
                animText.textContent = '⚡';

                const animMotion = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
                animMotion.setAttribute('dur', '3s');
                animMotion.setAttribute('repeatCount', 'indefinite');
                animMotion.setAttribute('path', pathD);
                animText.appendChild(animMotion);
                svg.appendChild(animText);

                // Add connection to nearest village
                let nearestV = null;
                let minDist = Infinity;
                window.STATE.villages.forEach(v => {
                    let vCenterX = v.c + v.w/2;
                    let vCenterY = v.r + v.h/2;
                    let dist = Math.abs(startX - vCenterX) + Math.abs(startY - vCenterY);
                    if (dist < minDist) {
                        minDist = dist;
                        nearestV = v;
                    }
                });
                if (nearestV) {
                    let vX = nearestV.c + nearestV.w/2;
                    let vY = nearestV.r + nearestV.h/2;
                    let midVX = (startX + vX) / 2;
                    let villagePathD = `M ${startX} ${startY} L ${midVX} ${startY} L ${midVX} ${vY} L ${vX} ${vY}`;

                    const vPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                    vPath.setAttribute('d', villagePathD);
                    vPath.setAttribute('stroke', p.company.color);
                    vPath.setAttribute('stroke-width', '0.08');
                    vPath.setAttribute('stroke-dasharray', '0.1, 0.1');
                    vPath.setAttribute('fill', 'none');
                    vPath.setAttribute('opacity', '0.65');
                    svg.appendChild(vPath);
                }
            });
        });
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
        this.updatePlayerLines();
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
        this.mapDiv.innerHTML = '';
        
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
            if (inf > 0) {
                infHtml += `<div style="color:${p.company.color}">${p.company.name}: ${inf}%</div>`;
            }
        });
        if (infHtml === '') infHtml = '無公司進駐';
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
            'heavy_rain': '豪雨',
            'storm': '颱風'
        };
        const currentWeatherSpan = document.getElementById('current-weather');
        if (currentWeatherSpan) {
            currentWeatherSpan.innerText = weatherMap[window.STATE.weather] || window.STATE.weather;
        }

        // Render all active players status in hud-details
        const hudDetails = document.getElementById('hud-details');
        if (hudDetails) {
            let html = '<table style="width:100%; border-collapse:collapse; font-size:0.8vw; color:#fff; text-align:left; margin-top:0.5vw;">';
            html += '<tr style="border-bottom:1px solid #555; color:#ffcc00;"><th style="padding:0.2vw;">公司</th><th style="padding:0.2vw;">資金</th><th style="padding:0.2vw;">耐久</th><th style="padding:0.2vw;">盈餘</th></tr>';
            
            window.STATE.players.forEach(p => {
                const isCurrent = player && p.index === player.index;
                const borderStyle = isCurrent ? 'border: 2px solid #fff; background:rgba(255,255,255,0.15);' : '';
                
                let avgHealth = Math.round(((p.hqHealth !== undefined ? p.hqHealth : 100) + (p.facilityHealth !== undefined ? p.facilityHealth : 100)) / 2);
                let netProfit = p.lastNetProfit !== undefined ? p.lastNetProfit : -200;
                let netProfitText = netProfit >= 0 ? `+${netProfit}` : `${netProfit}`;
                let netColor = netProfit >= 0 ? '#00ff00' : '#ff4d4d';

                html += `<tr style="${borderStyle} cursor:pointer;" onclick="event.stopPropagation(); window.RENDERER.centerOnHQIndex(${p.index});">
                    <td style="padding:0.3vw; color:${p.company.color}; display:flex; align-items:center; gap:0.2vw; white-space:nowrap;">
                        <img src="${p.company.logo}" style="width:1vw; height:1vw; object-fit:contain;">
                        ${p.company.name}
                    </td>
                    <td style="padding:0.3vw;">${p.money}G</td>
                    <td style="padding:0.3vw; color:${avgHealth > 70 ? '#00ff00' : (avgHealth > 40 ? '#ffcc00' : '#ff3333')}">${avgHealth}%</td>
                    <td style="padding:0.3vw; color:${netColor};">${netProfitText}G</td>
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

        let solarIncome = solarCount * 300;
        let windIncome = windCount * 450;
        let offshoreIncome = offshoreCount * 900;

        let facH = p.facilityHealth !== undefined ? p.facilityHealth : 100;
        let hqH = p.hqHealth !== undefined ? p.hqHealth : 100;

        let generationIncome = Math.round((solarIncome + windIncome + offshoreIncome) * (facH / 100));
        let maintenanceExpense = Math.round(200 + (100 - hqH) * 4 + (p.buildings || []).length * 10);
        let net = generationIncome - maintenanceExpense;

        return {
            solarIncome,
            windIncome,
            offshoreIncome,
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

        const financeDetails = `
            💸 總資產：<span style="color:#ffcc00; font-weight:bold;">${p.money} G</span><br>
            ⚡ 設備發電收益：<span style="color:#00ff00;">+${finance.generationIncome} G</span> (光電:${finance.solarIncome} | 陸風:${finance.windIncome} | 離岸風:${finance.offshoreIncome})<br>
            🔧 營運與維運支出：<span style="color:#ff4d4d;">-${finance.maintenanceExpense} G</span> (基礎開銷與耐久度折損)<br>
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

        // Show/hide repair button based on player turn and health
        const activePlayer = window.STATE.players[window.STATE.currentPlayerIndex];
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

    showEndgame: function(winner, analysis) {
        const modal = document.getElementById('endgame-modal');
        document.getElementById('endgame-winner').innerText = `🏆 最終贏家：${winner.company.name} 🏆`;
        document.getElementById('endgame-analysis').innerText = analysis;
        modal.style.display = 'block';
    }
};
