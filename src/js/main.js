window.addEventListener('DOMContentLoaded', () => {
    console.log("Initializing Power Grid 16-bit...");
    
    window.RENDERER.init();
    window.EVENTS.init();
    
    let configsStr = sessionStorage.getItem('powerGridConfigs');
    let settingsStr = sessionStorage.getItem('powerGridSettings');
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
    
    // Trigger AI if first player is AI
    window.checkAITurn();

    console.log("Main game phase started.");
};

window.checkAITurn = function() {
    if (window.STATE.phase !== 'playing') return;
    const player = window.STATE.players[window.STATE.currentPlayerIndex];
    if (!player.isAI) return;

    setTimeout(() => {
        console.log(`AI [${player.company.name}] is starting turn...`);
        
        // 1. HQ Setup Phase: If AI has no HQ and is not building one, build HQ
        if (!player.hq && !window.STATE.constructions.some(c => c.playerId === player.id && c.type === 'hq')) {
            const availableVillages = window.STATE.villages.filter(v => 
                !window.STATE.players.some(otherP => otherP.hq && otherP.hq.c === v.c && otherP.hq.r === v.r)
            );
            if (availableVillages.length > 0) {
                const choice = availableVillages[Math.floor(Math.random() * availableVillages.length)];
                // Place HQ at empty spot near the village (e.g. choice.c, choice.r - 2)
                let hqC = choice.c;
                let hqR = choice.r - 2;
                if (hqR < 0) hqR = choice.r + choice.h;
                
                window.EVENTS.handleFreeformSetupClick(hqC, hqR, null);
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
                        const village = window.STATE.villages[Math.floor(Math.random() * window.STATE.villages.length)];
                        targetId = village.id;
                    } else if (card.type === 'atk') {
                        const targets = window.STATE.players.filter(p => p.index !== player.index);
                        if (targets.length > 0) {
                            const targetP = targets[Math.floor(Math.random() * targets.length)];
                            targetId = targetP.index;
                        }
                    }
                    
                    const success = window.ENGINE.playCard(player, card.uid, targetId);
                    if (success) playedActions++;
                }
            }
        }

        // 4. AI Construction: If turnCount >= 1, build facilities occasionally
        if (window.STATE.turnCount >= 1 && player.money >= 1000) {
            let choices = [];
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
            
            choices.push({ type: 'wind_offshore', w: 2, h: 2, cost: 4000, isSea: true });
            choices.push({ type: 'incinerator', w: 2, h: 2, cost: 3500, isSea: false });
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
                        if (option.type === 'wind_offshore') chosenAnim = 'offshore_foreign_team';
                        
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
      }, 2000);
  };
