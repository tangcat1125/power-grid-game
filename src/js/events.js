const EVENTS = window.EVENTS = {
    endTurn: function() {
        const player = window.STATE.players[window.STATE.currentPlayerIndex];
        window.ENGINE.resolveTurn(player);
    },
    exitBuildMode: function(reopenCards) {
        window.STATE.buildMode = null;
        const menu = document.getElementById('build-menu');
        if (menu) menu.style.display = 'none';
        
        // Restore card-actions panel visibility!
        const actions = document.getElementById('card-actions');
        if (actions) actions.style.display = 'flex';
        
        if (reopenCards) {
            const overlay = document.getElementById('card-dashboard-overlay');
            if (overlay) overlay.classList.add('show');
            const bt = document.getElementById('btn-toggle-cards');
            if (bt) bt.innerText = '▼ 隱藏卡牌';
        }
    },
    init: function() {
        document.getElementById('btn-zoom-in').addEventListener('click', () => {
            window.RENDERER.setZoom(0.2);
        });

        document.getElementById('btn-zoom-out').addEventListener('click', () => {
            window.RENDERER.setZoom(-0.2);
        });

        document.getElementById('btn-zoom-reset').addEventListener('click', () => {
            window.RENDERER.resetView();
        });

        const bgm = document.getElementById('bgm');
        const sfx = document.getElementById('sfx-weather');
        const btnAudio = document.getElementById('btn-audio');
        btnAudio.addEventListener('click', () => {
            const isMuted = !bgm.muted;
            bgm.muted = isMuted;
            if (sfx) sfx.muted = isMuted;
            
            if (isMuted) {
                btnAudio.innerText = '🔇';
            } else {
                btnAudio.innerText = '🔊';
                if (bgm.paused) {
                    bgm.play().catch(e => console.log("BGM Play failed:", e));
                }
            }
        });

        const hud = document.getElementById('hud');
        hud.addEventListener('click', (e) => {
            // Avoid toggling if click was inside the player info rows/cells
            if (e.target.closest('tr')) return;
            
            hud.classList.toggle('hud-expanded');
            
            if (window.STATE && window.STATE.players.length > 0) {
                window.RENDERER.centerOnHQ(window.STATE.players[window.STATE.currentPlayerIndex]);
            }
        });

        const avatarImg = document.getElementById('hud-avatar');
        if (avatarImg) {
            avatarImg.style.cursor = 'pointer'; // Ensure pointer cursor is shown on hover
            avatarImg.addEventListener('click', (e) => {
                e.stopPropagation(); // Avoid triggering hud collapse/expand
                if (window.STATE && window.STATE.players.length > 0) {
                    window.RENDERER.showPlayerDetails(window.STATE.currentPlayerIndex);
                }
            });
        }

        const btnToggleCards = document.getElementById('btn-toggle-cards');
        const cardDashboard = document.getElementById('card-dashboard-overlay');
        if (btnToggleCards && cardDashboard) {
            btnToggleCards.addEventListener('click', () => {
                cardDashboard.classList.toggle('show');
                if (cardDashboard.classList.contains('show')) {
                    btnToggleCards.innerText = '▼ 隱藏卡牌';
                } else {
                    btnToggleCards.innerText = '📁 卡牌資料夾';
                }
            });
        }

        document.getElementById('btn-restart').addEventListener('click', () => {
            window.location.href = 'index.html'; 
        });

        document.getElementById('btn-village-close').addEventListener('click', () => {
            window.RENDERER.hideVillagePanel();
        });

        // Build Menu logic
        document.getElementById('btn-build-substation').addEventListener('click', () => {
            if (window.STATE.turnCount < 1) { alert('第一回合（第 0 回合）總公司建造中，不能興建其他營利建物！'); return; }
            window.STATE.buildMode = 'substation';
            document.getElementById('build-menu').style.display = 'none';
            document.getElementById('card-actions').style.display = 'none';
        });

        document.getElementById('btn-build-pole').addEventListener('click', () => {
            if (window.STATE.turnCount < 1) { alert('第一回合（第 0 回合）總公司建造中，不能興建其他營利建物！'); return; }
            window.STATE.buildMode = 'pole';
            document.getElementById('build-menu').style.display = 'none';
            document.getElementById('card-actions').style.display = 'none';
        });

        document.getElementById('btn-build-tower').addEventListener('click', () => {
            if (window.STATE.turnCount < 1) { alert('第一回合（第 0 回合）總公司建造中，不能興建其他營利建物！'); return; }
            const player = window.STATE.players[window.STATE.currentPlayerIndex];
            const builtTowers = (player.buildings || []).filter(b => b.type === 'tower').length;
            const constTowers = (window.STATE.constructions || []).filter(c => c.playerId === player.id && c.type === 'tower').length;
            if (builtTowers + constTowers >= 2) {
                alert('每家公司興建的高壓電塔限額 2 座（包含建造中與已完工）！');
                return;
            }
            window.STATE.buildMode = 'tower';
            document.getElementById('build-menu').style.display = 'none';
            document.getElementById('card-actions').style.display = 'none';
        });

        document.getElementById('btn-build-solar-horiz').addEventListener('click', () => {
            window.STATE.buildMode = 'solar_horiz';
            document.getElementById('build-menu').style.display = 'none';
            document.getElementById('card-actions').style.display = 'none';
        });

        document.getElementById('btn-build-solar-vert').addEventListener('click', () => {
            window.STATE.buildMode = 'solar_vert';
            document.getElementById('build-menu').style.display = 'none';
            document.getElementById('card-actions').style.display = 'none';
        });

        document.getElementById('btn-build-wind-onshore').addEventListener('click', () => {
            window.STATE.buildMode = 'wind_onshore';
            document.getElementById('build-menu').style.display = 'none';
            document.getElementById('card-actions').style.display = 'none';
        });

        document.getElementById('btn-build-wind-offshore').addEventListener('click', () => {
            window.STATE.buildMode = 'wind_offshore';
            document.getElementById('build-menu').style.display = 'none';
            document.getElementById('card-actions').style.display = 'none';
        });

        document.getElementById('btn-build-incinerator').addEventListener('click', () => {
            if (window.STATE.turnCount < 1) { alert('第一回合（第 0 回合）總公司建造中，不能興建其他營利建物！'); return; }
            window.STATE.buildMode = 'incinerator';
            document.getElementById('build-menu').style.display = 'none';
            document.getElementById('card-actions').style.display = 'none';
        });

        document.getElementById('btn-build-cancel').addEventListener('click', () => {
            window.EVENTS.exitBuildMode(true);
        });

        // Delegate build button click since it's dynamically rendered in Card HUD
        document.body.addEventListener('click', (e) => {
            if (window.STATE.phase === 'simulation') return;
            if (e.target.id === 'btn-action-build') {
                document.getElementById('build-menu').style.display = 'flex';
                // Hide card dashboard overlay when opening build menu
                const overlay = document.getElementById('card-dashboard-overlay');
                if (overlay) overlay.classList.remove('show');
                const bt = document.getElementById('btn-toggle-cards');
                if (bt) bt.innerText = '📁 卡牌資料夾';
            } else if (e.target.id === 'btn-action-cards') {
                window.EVENTS.exitBuildMode(true);
            } else if (e.target.id === 'btn-action-endturn') {
                window.EVENTS.exitBuildMode(false);
                const player = window.STATE.players[window.STATE.currentPlayerIndex];
                window.ENGINE.resolveTurn(player);
            }
        });

        // Grid Click (Village interaction / Card play / HQ Setup)
        document.getElementById('map').addEventListener('click', (e) => {
            if (window.STATE.phase === 'simulation') return;
            
            // Ignore clicks if the player was dragging the map to pan
            if (window.RENDERER && window.RENDERER.mapDragged) {
                window.RENDERER.mapDragged = false; // Reset flag
                return;
            }

            const marker = e.target.closest('.village-marker');
            let clickedVillage = null;
            
            if (marker) {
                const vid = parseInt(marker.dataset.vid);
                clickedVillage = window.STATE.villages.find(v => v.id === vid);
            }

            // Calculate grid coordinates for freeform clicking
            let wrapper = document.getElementById('map-wrapper');
            let scale = window.RENDERER ? window.RENDERER.zoomScale : 1;
            let rect = wrapper.getBoundingClientRect();
            
            let clickX = (e.clientX - rect.left) / scale;
            let clickY = (e.clientY - rect.top) / scale;
            
            let vwInPx = window.innerWidth / 100;
            let cellWidthPx = (400 * vwInPx) / window.MAP.cols;
            let cellHeightPx = (240 * vwInPx) / window.MAP.rows;


            let c = Math.floor(clickX / cellWidthPx);
            let r = Math.floor(clickY / cellHeightPx);
            const player = window.STATE.players[window.STATE.currentPlayerIndex];

            if (window.STATE.buildMode) {
                if (player.isAI) return; // AI doesn't use buildMode UI
                this.handleBuildClick(c, r, clickedVillage);
                return;
            }

            // Check if player needs to build HQ
            let isBuildingHQ = window.STATE.constructions.some(constObj => constObj.playerId === player.id && constObj.type === 'hq');
            if (!player.hq && !isBuildingHQ && !clickedVillage) {
                this.handleFreeformSetupClick(c, r, clickedVillage);
                return;
            }

            if (player.isAI) return; // Ignore other human clicks for AI turns


            if (clickedVillage) {
                if (window.STATE.pendingCardPlay && window.STATE.pendingCardPlay.card.type === 'pr') {
                    const pending = window.STATE.pendingCardPlay;
                    const activeActions = player.activeCards.filter(a => a.card.type !== 'def');
                    if (activeActions.length >= 3) {
                        alert("行動卡槽已滿（最多3張）！");
                        window.STATE.pendingCardPlay = null;
                        window.RENDERER.renderHand(player);
                        return;
                    }

                    const success = window.ENGINE.playCard(player, pending.card.uid, clickedVillage.id);
                    if (success) {
                        // Play work crew going to village animation
                        window.RENDERER.playMoveAnimation(player.hq.c, player.hq.r, clickedVillage.c, clickedVillage.r, 'crew_yellow_line_repair', () => {
                            alert(`已在 ${clickedVillage.name} 安排【${pending.card.name}】公關推廣！`);
                        });
                        
                        window.STATE.pendingCardPlay = null;
                        window.RENDERER.renderHand(player);
                        window.RENDERER.updateHUD(player);
                    }
                } else {
                    window.RENDERER.showVillagePanel(clickedVillage);
                }
            }
        });
    },

    selectHandCard: function(uid) {
        const player = window.STATE.players[window.STATE.currentPlayerIndex];
        if (player.isAI) return;

        const card = player.hand.find(c => c.uid === uid);
        if (!card) return;

        // Toggle selection
        if (window.STATE.pendingCardPlay && window.STATE.pendingCardPlay.card.uid === uid) {
            // Cancel staging
            window.STATE.pendingCardPlay = null;
            window.RENDERER.renderHand(player);
            return;
        }

        // Staging logic based on card type
        if (card.type === 'pr') {
            window.STATE.pendingCardPlay = { card, player };
            alert(`已點選【${card.name}】。請點擊地圖上的任意村落，對該村落進行宣導公關！`);
            window.RENDERER.renderHand(player);
        } else if (card.type === 'atk') {
            window.STATE.pendingCardPlay = { card, player };
            this.promptPlayerTarget(card);
        } else {
            // Buff and Def do not need a target, play immediately
            if (card.type === 'def') {
                const activeDefs = player.activeCards.filter(a => a.card.type === 'def');
                if (activeDefs.length >= 2) {
                    alert("防禦卡槽已滿（最多2張）！");
                    return;
                }
            } else {
                const activeActions = player.activeCards.filter(a => a.card.type !== 'def');
                if (activeActions.length >= 3) {
                    alert("行動卡槽已滿（最多3張）！");
                    return;
                }
            }

            const success = window.ENGINE.playCard(player, card.uid, null);
            if (success) {
                window.RENDERER.renderHand(player);
                window.RENDERER.updateHUD(player);
            }
        }
    },

    promptPlayerTarget: function(card) {
        const player = window.STATE.players[window.STATE.currentPlayerIndex];
        
        let overlay = document.createElement('div');
        overlay.id = 'target-selector-overlay';
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100vw';
        overlay.style.height = '100vh';
        overlay.style.background = 'rgba(0,0,0,0.8)';
        overlay.style.zIndex = '3000';
        overlay.style.display = 'flex';
        overlay.style.flexDirection = 'column';
        overlay.style.justifyContent = 'center';
        overlay.style.alignItems = 'center';
        overlay.style.gap = '1.5vw';
        
        let title = document.createElement('h2');
        title.innerText = `請選擇攻擊對象 【${card.name}】`;
        title.style.color = '#ffcc00';
        title.style.fontSize = '2vw';
        overlay.appendChild(title);
        
        window.STATE.players.forEach(p => {
            if (p.index === player.index) return;
            
            let btn = document.createElement('button');
            btn.className = 'hud-action-btn';
            btn.innerText = p.company.name;
            btn.style.background = p.company.color;
            btn.style.color = '#fff';
            btn.style.border = '2px solid #fff';
            btn.style.padding = '1vw 3vw';
            btn.style.fontSize = '1.5vw';
            btn.style.cursor = 'pointer';
            btn.style.borderRadius = '0.5vw';
            btn.onclick = () => {
                const activeActions = player.activeCards.filter(a => a.card.type !== 'def');
                if (activeActions.length >= 3) {
                    alert("行動卡槽已滿（最多3張）！");
                    overlay.remove();
                    window.STATE.pendingCardPlay = null;
                    window.RENDERER.renderHand(player);
                    return;
                }

                const success = window.ENGINE.playCard(player, card.uid, p.index);
                if (success) {
                    overlay.remove();
                    window.STATE.pendingCardPlay = null;
                    window.RENDERER.renderHand(player);
                    window.RENDERER.updateHUD(player);
                }
            };
            overlay.appendChild(btn);
        });
        
        let cancelBtn = document.createElement('button');
        cancelBtn.className = 'hud-action-btn';
        cancelBtn.innerText = '取消';
        cancelBtn.style.background = '#888';
        cancelBtn.style.padding = '0.5vw 2vw';
        cancelBtn.style.fontSize = '1.2vw';
        cancelBtn.onclick = () => {
            overlay.remove();
            window.STATE.pendingCardPlay = null;
            window.RENDERER.renderHand(player);
        };
        overlay.appendChild(cancelBtn);
        
        document.body.appendChild(overlay);
    },

    handleBuildClick: function(c, r, clickedVillage) {
        const player = window.STATE.players[window.STATE.currentPlayerIndex];
        const buildType = window.STATE.buildMode; 
        window.STATE.buildMode = null; 

        if (!player.hq) {
            alert('總公司尚未完工，第一回合（第 0 回合）建造中無法興建營利設施！');
            window.EVENTS.exitBuildMode(true);
            return;
        }

        if (clickedVillage) {
            alert('不能直接蓋在村落上！請選擇旁邊的空地。');
            window.EVENTS.exitBuildMode(true);
            return;
        }

        let w = 2;
        let h = 2;
        if (buildType === 'pole') {
            w = 1;
            h = 1;
        } else if (buildType === 'solar_horiz') {
            w = 2;
            h = 1;
        } else if (buildType === 'solar_vert') {
            w = 1;
            h = 2;
        }

        if (c < 0 || c + w > window.MAP.cols || r < 0 || r + h > window.MAP.rows) {
            alert('超出地圖範圍！');
            window.EVENTS.exitBuildMode(true);
            return;
        }

        // Terrain Check using dynamically mapped coastline
        if (buildType === 'wind_offshore') {
            if (!window.MAP.isAreaSea(c, r, w, h)) {
                alert('離岸風電只能建造在海域（左側藍色水域）！');
                window.EVENTS.exitBuildMode(true);
                return;
            }
        } else {
            if (!window.MAP.isAreaLand(c, r, w, h)) {
                alert('陸地設施（變電所、高壓電塔、電線桿、光電系統、陸域風電、綠能垃圾焚化系統）不能建造在海域！');
                window.EVENTS.exitBuildMode(true);
                return;
            }
        }

        // Cost Check & Deduction
        const BUILD_COSTS = {
            pole: 200,
            tower: 1200,
            substation: 1000,
            solar_horiz: 1500,
            solar_vert: 1500,
            wind_onshore: 2000,
            wind_offshore: 4000,
            incinerator: 3500
        };
        const cost = BUILD_COSTS[buildType] || 0;
        if (player.money < cost) {
            alert(`資金不足！興建此設施需要 ${cost}G，但您目前只有 ${player.money}G。`);
            window.EVENTS.exitBuildMode(true);
            return;
        }

        let occupied = window.TRANSMISSION.isAreaOccupied(c, r, w, h);
        if (occupied) {
            alert('這裡已經有建築物、村落或正在施工中！');
            window.EVENTS.exitBuildMode(true);
            return;
        }
        
        // Deduct money
        player.money -= cost;

        let chosenAnim = 'crew_yellow_substation_work'; // default for solar and wind_onshore
        if (buildType === 'pole') chosenAnim = 'crew_yellow_line_repair';
        if (buildType === 'wind_offshore') chosenAnim = 'offshore_foreign_team';

        window.STATE.constructions.push({
            id: 'const_' + Math.random().toString(36).substr(2, 9),
            type: buildType,
            animType: chosenAnim,
            playerId: player.id,
            companyId: player.company.id,
            c: c,
            r: r,
            w: w,
            h: h,
            turnsLeft: 2,
            hideForAnim: true
        });

        let sourceC = player.hq.c;
        let sourceR = player.hq.r;
        
        // Exception for offshore wind
        if (buildType === 'wind_offshore') {
            sourceC = c;
            sourceR = window.MAP.rows + 2; // from south sea
        }
        
        window.RENDERER.playMoveAnimation(sourceC, sourceR, c, r, 'crew_yellow_go_to_site', () => {
            let constObj = window.STATE.constructions.find(obj => obj.c === c && obj.r === r);
            if (constObj) constObj.hideForAnim = false;
            window.RENDERER.renderConstructions();
        });
        
        alert(`工程團隊已出動！已扣除興建成本 ${cost}G。設施將在 2 回合後完工。`);
        window.RENDERER.updateHUD(player);
        window.EVENTS.exitBuildMode(true);
    },

    handleFreeformSetupClick: function(c, r, clickedVillage) {
        const player = window.STATE.players[window.STATE.currentPlayerIndex];
        if (player.hq || window.STATE.constructions.find(constObj => constObj.playerId === player.id && constObj.type === 'hq')) {
            return;
        }

        // Check if clicking directly on a village
        if (clickedVillage) {
            alert('不能直接蓋在村落上方！請點擊村落旁邊的空地。');
            return;
        }

        if (!window.MAP.isAreaLand(c, r, 2, 2)) {
            alert('總公司不能建造在海域！');
            return;
        }

        // Check if occupied using unified isAreaOccupied
        let occupied = window.TRANSMISSION.isAreaOccupied(c, r, 2, 2);
        if (occupied) {
            alert('這個地點已經有其他建築、村落或正在施工了！');
            return;
        }

        // Find nearest village
        let nearestVillage = null;
        let minDistance = Infinity;
        window.STATE.villages.forEach(v => {
            // center to center roughly
            let dist = Math.abs((c+0.5) - (v.c+v.w/2)) + Math.abs((r+0.5) - (v.r+v.h/2));
            if (dist < minDistance) {
                minDistance = dist;
                nearestVillage = v;
            }
        });

        // Calculate support (closer = more support, far = diluted)
        // Base support is 30. Distance of 2 grids is max. Every grid further -5.
        let supportGain = Math.max(5, 30 - Math.floor(Math.max(0, minDistance - 2)) * 5);

        // Add construction site
        window.STATE.constructions.push({
            id: 'const_' + Math.random().toString(36).substr(2, 9),
            type: 'hq',
            animType: 'yellow_construction_team',
            playerId: player.id,
            companyId: player.company.id,
            c: c,
            r: r,
            w: 2,
            h: 2,
            turnsLeft: 1,
            villageId: nearestVillage.id
        });

        // Increase support in the nearest village
        nearestVillage.greenSupport = Math.min(100, nearestVillage.greenSupport + supportGain);
        nearestVillage.influences[player.index] += supportGain;

        alert(`【${player.company.name}】在距離 ${nearestVillage.name} 不遠處開始建造總部！\n距離衰減後，獲得當地 ${supportGain}% 支持度。\n預計 1 回合後完工。`);
        
        window.RENDERER.renderConstructions();
        // window.advanceSetupPhase(); removed per user request
    }
};
