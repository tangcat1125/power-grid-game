// Developed by 唐宇新 (Tang Yu-hsin) x GitHub Codex x Google DeepMind Antigravity
window.addEventListener('DOMContentLoaded', () => {
    console.log("🎮 台灣綠能生存戰 | Joint-Developed by 唐宇新 (Tang Yu-hsin) × Codex × Google Antigravity");
    console.log("Initializing Power Grid 16-bit...");

    window.RENDERER.init();
    window.EVENTS.init();

    let configsStr = null;
    let settingsStr = null;

    // 1. Try URL parameters first (most reliable for local file:// protocol)
    try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('configs')) {
            configsStr = urlParams.get('configs');
            settingsStr = urlParams.get('settings');
        }
    } catch (e) {
        console.warn("Reading URL parameters failed:", e);
    }

    // 2. Try sessionStorage fallback
    if (!configsStr) {
        try {
            configsStr = sessionStorage.getItem('powerGridConfigs');
            settingsStr = sessionStorage.getItem('powerGridSettings');
        } catch (e) {
            console.warn("sessionStorage access failed:", e);
        }
    }

    if (configsStr) {
        let configs = JSON.parse(configsStr);
        let settings = settingsStr ? JSON.parse(settingsStr) : {maxYears: 3, bankruptcyEnabled: true};
        window.startGameSequence(configs, settings);
    } else {
        // Fallback or dev mode
        window.startGameSequence([{isAI: false, companyId: 'red'}, {isAI: true, companyId: 'blue'}], {maxYears: 3, bankruptcyEnabled: true});
    }
});

window.startGameSequence = function(configs, settings) {
    console.log("Starting game with configs:", configs, "settings:", settings);

    // Save settings to STATE
    window.STATE.settings = settings || {maxYears: 3, bankruptcyEnabled: true};
    window.STATE.year = 1;

    // Toggle cards logic is handled in events.js

    // Auto-play BGM
    const bgm = document.getElementById('bgm');
    if (bgm) bgm.play().catch(e => console.log("Auto-play prevented by browser policy", e));

    // Initialize weather overlay
    if (window.RENDERER && window.STATE.weather) {
        window.RENDERER.setWeatherOverlay(window.STATE.weather);
    }

    window.initPlayers(configs);

    // Enter Playing Phase immediately
    window.STATE.phase = 'playing';
    window.STATE.currentPlayerIndex = 0;

    const titleEl = document.querySelector('.hud-title');
    if (titleEl) {
        titleEl.innerText = "回合階段";
    }

    // Deal cards to all players
    window.STATE.players.forEach(p => {
        p.deck = window.generatePlayerDeck();
        window.ENGINE.drawCards(p);
    });

    window.RENDERER.updateHUD(window.STATE.players[0]);
    window.RENDERER.renderHand(window.STATE.players[0]);

    // Play initial turn alert sound for human player 0
    if (!window.STATE.players[0].isAI && window.AUDIO_SYNTH) {
        window.AUDIO_SYNTH.playDongDong();
    }

    // Trigger AI if first player is AI
    window.checkAITurn();

    console.log("Main game phase started.");
};

window.checkAITurn = function() {
    if (window.STATE.phase !== 'playing') return;
    const player = window.STATE.players[window.STATE.currentPlayerIndex];
    if (!player.isAI) return;

    const delay = 2000 / (window.STATE.speedFactor || 1);
    setTimeout(() => {
        console.log(`AI [${player.company.name}] is starting turn...`);

        // 1. HQ Setup Phase: If AI has no HQ and is not building one, build HQ
        if (!player.hq && !window.STATE.constructions.some(c => c.playerId === player.id && c.type === 'hq')) {
            const availableVillages = window.STATE.villages.filter(v => {
                if (window.STATE.players.length < 4) {
                    return !window.isVillageOccupiedByHQ(v.id, player.id);
                }
                return true;
            });
            if (availableVillages.length > 0) {
                const choice = availableVillages[Math.floor(Math.random() * availableVillages.length)];

                // Try to find a valid coordinate near the chosen village for the 2x2 HQ
                let placed = false;
                const spots = [
                    { c: choice.c, r: choice.r - 2 }, // Top
                    { c: choice.c, r: choice.r + choice.h }, // Bottom
                    { c: choice.c - 2, r: choice.r }, // Left
                    { c: choice.c + choice.w, r: choice.r } // Right
                ];
                for (let spot of spots) {
                    if (spot.c >= 0 && spot.c + 1 < window.MAP.cols && spot.r >= 0 && spot.r + 1 < window.MAP.rows) {
                        if (window.MAP.isAreaLand(spot.c, spot.r, 2, 2) && !window.TRANSMISSION.isAreaOccupied(spot.c, spot.r, 2, 2)) {
                            window.EVENTS.handleFreeformSetupClick(spot.c, spot.r, null);
                            placed = true;
                            break;
                        }
                    }
                }
                if (!placed) {
                    // Fallback to original logic if no clean spot found
                    let hqC = choice.c;
                    let hqR = choice.r - 2;
                    if (hqR < 0) hqR = choice.r + choice.h;
                    window.EVENTS.handleFreeformSetupClick(hqC, hqR, null);
                }
            }
            window.EVENTS.endTurn();
            return;
        }

        if (!player.hq) {
            // HQ is under construction, just end turn
            window.EVENTS.endTurn();
            return;
        }

        // 2. Health Check & Repair: If HQ or facility health < 70% and money >= 500
        if ((player.hqHealth < 70 || player.facilityHealth < 70) && player.money >= 500) {
            player.money -= 500;
            player.hqHealth = 100;
            player.facilityHealth = 100;
            if (!player.stats) player.stats = {};
            player.stats.repairCount = (player.stats.repairCount || 0) + 1;
            console.log(`AI [${player.company.name}] performed repair.`);

            // Spawn repair animation at HQ
            window.RENDERER.playMoveAnimation(player.hq.c - 1, player.hq.r, player.hq.c, player.hq.r, 'crew_yellow_line_repair');
        }

        // 3. Play Cards
        let playedActions = 0;
        let playedDefs = 0;

        // Scan hand and play cards
        for (let i = player.hand.length - 1; i >= 0; i--) {
            const card = player.hand[i];
            if (card.type === 'def') {
                if (playedDefs < 2) {
                    const success = window.ENGINE.playCard(player, card.uid, null);
                    if (success) playedDefs++;
                }
            } else {
                if (playedActions < 3) {
                    let targetId = null;
                    if (card.type === 'pr') {
                        let targetV = null;
                        if (card.id === 'pr_offshore_fishery') {
                            targetV = window.STATE.villages.find(v => v.id === 1); // Oyster Village
                        } else if (card.id === 'pr_solar_farm') {
                            targetV = window.STATE.villages.find(v => v.id === 4); // South Village
                        } else if (card.id === 'pr_medical_subsidy') {
                            targetV = window.STATE.villages.find(v => v.id === 3); // Mountain Village (high age)
                        } else if (card.id === 'pr_tower_safety') {
                            // Find a village where AI has built infrastructure (substation or tower)
                            let bestVillage = null;
                            for (let v of window.STATE.villages) {
                                const vCenterX = v.c + v.w / 2;
                                const vCenterY = v.r + v.h / 2;
                                const pBuildings = player.buildings || [];
                                for (let b of pBuildings) {
                                    if (b.type === 'substation' || b.type === 'tower') {
                                        let bW = b.w || 2;
                                        let bH = b.h || 2;
                                        const bCenterX = b.c + bW / 2;
                                        const bCenterY = b.r + bH / 2;
                                        const dist = Math.abs(bCenterX - vCenterX) + Math.abs(bCenterY - vCenterY);
                                        if (dist <= 8) {
                                            bestVillage = v;
                                            break;
                                        }
                                    }
                                }
                                if (bestVillage) break;
                            }
                            targetV = bestVillage;
                        }
                        if (!targetV) {
                            targetV = window.STATE.villages[Math.floor(Math.random() * window.STATE.villages.length)];
                        }
                        targetId = targetV.id;
                    } else if (card.type === 'atk') {
                        const targets = window.STATE.players.filter(p => p.index !== player.index);
                        if (targets.length > 0) {
                            // Sort by money descending to target the richest/strongest player
                            targets.sort((a, b) => (b.money || 0) - (a.money || 0));
                            targetId = targets[0].index;
                        }
                    }

                    const success = window.ENGINE.playCard(player, card.uid, targetId);
                    if (success) playedActions++;
                }
            }
        }

        // 3.5 AI Shop Purchase: If AI has less than 2 defense cards in hand + active slots, has >= 5000G, and has a 40% chance to buy a defense card:
        const aiDefsCount = player.hand.filter(c => c.type === 'def').length + player.activeCards.filter(c => c.card.type === 'def').length;
        if (aiDefsCount < 2 && player.money >= 5000 && Math.random() < 0.4) {
            const defCards = window.ACTION_CARDS.filter(c => c.type === 'def');
            const toBuy = defCards[Math.floor(Math.random() * defCards.length)];
            const cost = window.getCardCost(toBuy);
            if (player.money >= cost) {
                const success = window.ENGINE.buyCard(player, toBuy.id);
                if (success) {
                    console.log(`AI [${player.company.name}] bought ${toBuy.name} from the card shop.`);
                }
            }
        }

        // 4. AI Construction: If turnCount >= 1, build facilities occasionally
        if (window.STATE.turnCount >= 1 && player.money >= 1000) {
            let activeLandConsts = (window.STATE.constructions || []).filter(c => c.companyId === player.company.id && c.type !== 'wind_offshore').length;
            let availableLandCrews = (1 + (player.localCrews || 0)) - activeLandConsts;

            // AI hiring logic if no crews are available and has budget
            if (availableLandCrews <= 0 && (player.localCrews || 0) < 2 && player.money >= 1500) {
                player.money -= 500;
                player.localCrews = (player.localCrews || 0) + 1;
                availableLandCrews++;
                console.log(`AI [${player.company.name}] hired a local crew. Total: ${player.localCrews}`);
            }

            let choices = [];

            // Only add land choices if land crews are available
            if (availableLandCrews > 0) {
                choices.push({ type: 'pole', w: 1, h: 1, cost: 200, isSea: false });
                choices.push({ type: 'substation', w: 2, h: 2, cost: 1000, isSea: false });
                choices.push({ type: 'solar_horiz', w: 2, h: 1, cost: 1500, isSea: false });
                choices.push({ type: 'solar_vert', w: 1, h: 2, cost: 1500, isSea: false });
                choices.push({ type: 'wind_onshore', w: 2, h: 2, cost: 2000, isSea: false });

                const builtTowers = (player.buildings || []).filter(b => b.type === 'tower').length;
                const constTowers = (window.STATE.constructions || []).filter(c => c.playerId === player.id && c.type === 'tower').length;
                if (builtTowers + constTowers < 2) {
                    choices.push({ type: 'tower', w: 2, h: 2, cost: 1200, isSea: false });
                }

                choices.push({ type: 'incinerator', w: 2, h: 2, cost: 3500, isSea: false });
            }

            // Offshore wind requires foreign crew, cost is 4000G + 1000G = 5000G
            choices.push({ type: 'wind_offshore', w: 2, h: 2, cost: 5000, isSea: true });
            choices = choices.filter(opt => player.money >= opt.cost);

            if (choices.length > 0) {
                choices.sort(() => Math.random() - 0.5);
                for (let option of choices) {
                    let foundSpot = null;
                    for (let dc = -4; dc <= 4 && !foundSpot; dc++) {
                        for (let dr = -4; dr <= 4 && !foundSpot; dr++) {
                            let checkC = player.hq.c + dc;
                            let checkR = player.hq.r + dr;

                            if (checkC < 0 || checkC + option.w > window.MAP.cols || checkR < 0 || checkR + option.h > window.MAP.rows) continue;

                            const isSeaSpot = window.MAP.isAreaSea(checkC, checkR, option.w, option.h);
                            const isLandSpot = window.MAP.isAreaLand(checkC, checkR, option.w, option.h);

                            if (option.isSea) {
                                if (!isSeaSpot) continue;
                            } else {
                                if (!isLandSpot) continue;
                            }

                            let occupied = window.TRANSMISSION.isAreaOccupied(checkC, checkR, option.w, option.h);
                            if (!occupied) {
                                foundSpot = { c: checkC, r: checkR };
                            }
                        }
                    }

                    if (foundSpot) {
                        player.money -= option.cost;
                        let chosenAnim = 'crew_yellow_substation_work';
                        if (option.type === 'pole') chosenAnim = 'crew_yellow_line_repair';
                        if (option.type === 'wind_offshore') {
                            chosenAnim = 'offshore_foreign_team';
                            player.foreignCrews = (player.foreignCrews || 0) + 1;
                        }

                        window.STATE.constructions.push({
                            id: 'const_' + Math.random().toString(36).substr(2, 9),
                            type: option.type,
                            animType: chosenAnim,
                            playerId: player.id,
                            companyId: player.company.id,
                            c: foundSpot.c,
                            r: foundSpot.r,
                            w: option.w,
                            h: option.h,
                            turnsLeft: 2,
                            hideForAnim: false
                        });

                        console.log(`AI [${player.company.name}] built ${option.type} at (${foundSpot.c}, ${foundSpot.r})`);
                        break;
                    }
                }
            }
        }

          // Update renderer
          window.RENDERER.updateHUD(player);
          window.RENDERER.renderHand(player);
          window.RENDERER.renderConstructions();

          // 5. End Turn
          window.EVENTS.endTurn();
      }, delay);
  };
