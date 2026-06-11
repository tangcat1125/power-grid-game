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

        const btnOpenShop = document.getElementById('btn-open-shop');
        if (btnOpenShop) {
            btnOpenShop.addEventListener('click', () => {
                if (window.RENDERER && typeof window.RENDERER.showShop === 'function') {
                    window.RENDERER.showShop();
                }
            });
        }

        document.getElementById('btn-restart').addEventListener('click', () => {
            window.location.href = 'index.html'; 
        });

        // Top Right Controls (Speed Up and Force Game Over)
        const btnSpeedUp = document.getElementById('btn-speed-up');
        if (btnSpeedUp) {
            btnSpeedUp.addEventListener('click', () => {
                let current = window.STATE.speedFactor || 1;
                let next = 1;
                if (current === 1) next = 2;
                else if (current === 2) next = 5;
                else if (current === 5) next = 10;
                else next = 1;
                
                window.STATE.speedFactor = next;
                btnSpeedUp.innerText = `⏩ 加速進行 (${next}x)`;
            });
        }

        const btnForceEnd = document.getElementById('btn-force-end');
        if (btnForceEnd) {
            btnForceEnd.addEventListener('click', () => {
                if (confirm('確定要強制結束遊戲並進入戰報結算評量嗎？')) {
                    if (window.ENDGAME && typeof window.ENDGAME.triggerEndgame === 'function') {
                        window.ENDGAME.triggerEndgame();
                    } else {
                        alert('結束系統未載入！');
                    }
                }
            });
        }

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

        document.getElementById('btn-build-inspect').addEventListener('click', () => {
            if (window.STATE.turnCount < 1) { alert('第一回合（第 0 回合）總公司建造中，目前無法進行設備巡檢！'); return; }
            window.STATE.buildMode = 'inspect';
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
                if (window.AUDIO_SYNTH) window.AUDIO_SYNTH.playDingDing();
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
                        // Play work crew going to village animation (using crew_yellow_pr_team)
                        window.RENDERER.playMoveAnimation(player.hq.c, player.hq.r, clickedVillage.c, clickedVillage.r, 'crew_yellow_pr_team', () => {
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

        if (buildType === 'inspect') {
            if (clickedVillage) {
                alert('請選擇您自己公司的發電設施或總部進行巡檢，不能點選村落！');
                window.EVENTS.exitBuildMode(true);
                return;
            }
            
            const targetBuilding = (player.buildings || []).find(b => {
                let bw = b.w || (b.type === 'pole' ? 1 : (b.type === 'solar_horiz' ? 2 : (b.type === 'solar_vert' ? 1 : 2)));
                let bh = b.h || (b.type === 'pole' ? 1 : (b.type === 'solar_horiz' ? 1 : (b.type === 'solar_vert' ? 2 : 2)));
                if (b.type === 'hq') { bw = 2; bh = 2; }
                return c >= b.c && c < b.c + bw && r >= b.r && r < b.r + bh;
            });

            if (!targetBuilding) {
                alert('請點擊您自己公司的設施或總部進行巡檢！');
                window.EVENTS.exitBuildMode(true);
                return;
            }

            const sourceC = player.hq.c;
            const sourceR = player.hq.r;

            window.RENDERER.playMoveAnimation(sourceC, sourceR, targetBuilding.c, targetBuilding.r, 'yellow_construction_team', () => {
                targetBuilding.underMaintenance = 1;
                let msg = targetBuilding.type === 'hq' ? '總公司' : 
                          (targetBuilding.type === 'substation' ? '變電所' :
                           targetBuilding.type === 'pole' ? '電線桿' :
                           targetBuilding.type === 'tower' ? '高壓電塔' :
                           targetBuilding.type === 'wind_onshore' ? '陸域風電' :
                           targetBuilding.type === 'wind_offshore' ? '離岸風電' :
                           targetBuilding.type === 'incinerator' ? '垃圾焚化系統' : '發電設備');
                
                alert(`已派遣巡檢維護隊前往【${msg}】！進行維護中，預計下回合生效。`);
                window.RENDERER.renderHQs();
                window.TRANSMISSION.updateLines();
            });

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

        // Crew availability check for land facilities
        if (buildType !== 'wind_offshore') {
            const activeLandConsts = window.STATE.constructions.filter(co => co.companyId === player.company.id && co.type !== 'wind_offshore').length;
            const availableLandCrews = (1 + (player.localCrews || 0)) - activeLandConsts;
            if (availableLandCrews <= 0) {
                alert('無可用陸地工班！請先點擊左上公司Logo到經營詳情中聘請本地工班。');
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
        let hireCost = 0;
        if (buildType === 'wind_offshore') {
            hireCost = 1000; // Foreign crew hiring cost
        }

        if (player.money < (cost + hireCost)) {
            if (buildType === 'wind_offshore') {
                alert(`資金不足！興建離岸風電需要 ${cost}G，另需支付外國工班聘雇費 ${hireCost}G，共需 ${cost + hireCost}G，目前僅有 ${player.money}G。`);
            } else {
                alert(`資金不足！興建此設施需要 ${cost}G，但您目前只有 ${player.money}G。`);
            }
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
        player.money -= (cost + hireCost);

        let chosenAnim = 'crew_yellow_substation_work'; // default for solar and wind_onshore
        if (buildType === 'pole') chosenAnim = 'crew_yellow_line_repair';
        if (buildType === 'wind_offshore') {
            chosenAnim = 'offshore_foreign_team';
            player.foreignCrews = (player.foreignCrews || 0) + 1;
        }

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

        if (!window.STATE.monthlyEvents) window.STATE.monthlyEvents = [];
        window.STATE.monthlyEvents.push({ type: 'build', id: buildType, playerName: player.company.name });

        let sourceC = player.hq.c;
        let sourceR = player.hq.r;
        let animName = chosenAnim;
        
        // Exception for offshore wind (comes from south of sea)
        if (buildType === 'wind_offshore') {
            sourceC = 2; // South sea column
            sourceR = 23; // South sea row
            animName = 'offshore_foreign_team';
        }
        
        window.RENDERER.playMoveAnimation(sourceC, sourceR, c, r, animName, () => {
            let constObj = window.STATE.constructions.find(obj => obj.c === c && obj.r === r);
            if (constObj) constObj.hideForAnim = false;
            window.RENDERER.renderConstructions();
        });
        
        if (buildType === 'wind_offshore') {
            alert(`外國工班已從海上南邊出發！已扣除興建成本與聘雇費共 ${cost + hireCost}G。設施將在 2 回合後完工。`);
        } else {
            alert(`工程團隊已出動！已扣除興建成本 ${cost}G。設施將在 2 回合後完工。`);
        }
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
        let nearestVillage = window.getNearestVillage(c, r);
        if (!nearestVillage) {
            alert('無法定位最近的村落！');
            return;
        }

        // Exclusivity Rule: Under 4 players, a village cannot have two companies
        if (window.STATE.players.length < 4 && window.isVillageOccupiedByHQ(nearestVillage.id, player.id)) {
            alert(`在少於 4 人的遊戲中，每個村落只能進駐一家公司！\n【${nearestVillage.name}】已被其他公司進駐，請選擇其他村落附近的空地。`);
            return;
        }

        let dist = Math.abs((c+0.5) - (nearestVillage.c+nearestVillage.w/2)) + Math.abs((r+0.5) - (nearestVillage.r+nearestVillage.h/2));
        // Calculate support (closer = more support, far = diluted)
        // Base support is 30. Distance of 2 grids is max. Every grid further -5.
        let supportGain = Math.max(5, 30 - Math.floor(Math.max(0, dist - 2)) * 5);

        // Add construction site
        const constId = 'const_' + Math.random().toString(36).substr(2, 9);
        window.STATE.constructions.push({
            id: constId,
            type: 'hq',
            animType: 'crew_yellow_substation_work',
            playerId: player.id,
            companyId: player.company.id,
            c: c,
            r: r,
            w: 2,
            h: 2,
            turnsLeft: 1,
            villageId: nearestVillage.id,
            hideForAnim: true
        });

        // Increase support in the nearest village
        nearestVillage.greenSupport = Math.min(100, nearestVillage.greenSupport + supportGain);
        nearestVillage.influences[player.index] += supportGain;

        // Determine starting coordinates (randomly top, bottom, or east mountain border)
        let borderChoice = Math.floor(Math.random() * 3);
        let startC = 0;
        let startR = 0;
        if (borderChoice === 0) {
            // Top border
            startC = Math.floor(Math.random() * window.MAP.cols);
            startR = 0;
        } else if (borderChoice === 1) {
            // Bottom border
            startC = Math.floor(Math.random() * window.MAP.cols);
            startR = window.MAP.rows - 1;
        } else {
            // East border (mountain side)
            startC = window.MAP.cols - 1;
            startR = Math.floor(Math.random() * window.MAP.rows);
        }

        alert(`【${player.company.name}】在距離 ${nearestVillage.name} 不遠處開始建造總部！\n工程隊已從隨機邊界出發！\n預計 1 回合後完工。`);
        
        window.RENDERER.playMoveAnimation(startC, startR, c, r, 'crew_yellow_substation_work', () => {
            let constObj = window.STATE.constructions.find(obj => obj.id === constId);
            if (constObj) constObj.hideForAnim = false;
            window.RENDERER.renderConstructions();
        });
    },

    handleInspectBuilding: function(player, targetBuilding) {
        if (window.STATE.turnCount < 1) { 
            alert('第一回合（第 0 回合）總公司建造中，目前無法進行設備巡檢！'); 
            window.EVENTS.exitBuildMode(true);
            return; 
        }
        const currentPlayer = window.STATE.players[window.STATE.currentPlayerIndex];
        if (player.id !== currentPlayer.id) {
            alert('請選擇您自己公司的發電設施或總部進行巡檢，不能點選其他公司的設備！');
            window.EVENTS.exitBuildMode(true);
            return;
        }

        const sourceC = player.hq.c;
        const sourceR = player.hq.r;

        window.RENDERER.playMoveAnimation(sourceC, sourceR, targetBuilding.c, targetBuilding.r, 'crew_yellow_line_repair', () => {
            targetBuilding.underMaintenance = 1;
            if (!player.stats) player.stats = {};
            player.stats.repairCount = (player.stats.repairCount || 0) + 1;
            let msg = targetBuilding.type === 'hq' ? '總公司' : 
                      (targetBuilding.type === 'substation' ? '變電所' :
                       targetBuilding.type === 'pole' ? '電線桿' :
                       targetBuilding.type === 'tower' ? '高壓電塔' :
                       targetBuilding.type === 'wind_onshore' ? '陸域風電' :
                       targetBuilding.type === 'wind_offshore' ? '離岸風電' :
                       targetBuilding.type === 'incinerator' ? '垃圾焚化系統' : '發電設備');
            
            alert(`已派遣巡檢維護隊前往【${msg}】！進行維護中，預計下回合生效。`);
            window.RENDERER.renderHQs();
            window.TRANSMISSION.updateLines();
        });

        window.EVENTS.exitBuildMode(true);
    }
};
