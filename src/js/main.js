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
        if (window.STATE.turnCount >= 1 && player.money >= 2500) {
            // Try to find a free spot near HQ (within 3 grids radius)
            let foundSpot = null;
            for (let dc = -3; dc <= 3 && !foundSpot; dc++) {
                for (let dr = -3; dr <= 3 && !foundSpot; dr++) {
                    let checkC = player.hq.c + dc;
                    let checkR = player.hq.r + dr;
                    
                    if (checkC < 0 || checkC + 1 >= window.MAP.cols || checkR < 0 || checkR + 1 >= window.MAP.rows) continue;
                    
                    let occupied = window.STATE.players.some(p => p.hq && p.hq.c === checkC && p.hq.r === checkR);
                    if (!occupied) occupied = window.STATE.players.some(p => p.buildings && p.buildings.some(b => b.c === checkC && b.r === checkR));
                    if (!occupied) occupied = window.STATE.constructions.some(constObj => constObj.c === checkC && constObj.r === checkR);
                    if (!occupied) {
                        occupied = window.STATE.villages.some(v => {
                            return (checkC >= v.c && checkC < v.c + v.w && checkR >= v.r && checkR < v.r + v.h) ||
                                   (checkC + 1 >= v.c && checkC + 1 < v.c + v.w && checkR + 1 >= v.r && checkR + 1 < v.r + v.h);
                        });
                    }
                    
                    if (!occupied) {
                        foundSpot = { c: checkC, r: checkR };
                    }
                }
            }
            
            if (foundSpot) {
                const isSeaSpot = (foundSpot.c <= 12);
                let buildType = 'solar_horiz';
                let cost = 1500;
                
                if (isSeaSpot) {
                    buildType = 'wind_offshore';
                    cost = 4000;
                } else {
                    if (Math.random() < 0.5) {
                        buildType = 'wind_onshore';
                        cost = 2000;
                    }
                }
                
                if (player.money >= cost) {
                    player.money -= cost;
                    let chosenAnim = (buildType === 'wind_offshore') ? 'offshore_foreign_team' : 'crew_yellow_substation_work';
                    
                    window.STATE.constructions.push({
                        id: 'const_' + Math.random().toString(36).substr(2, 9),
                        type: buildType,
                        animType: chosenAnim,
                        playerId: player.id,
                        companyId: player.company.id,
                        c: foundSpot.c,
                        r: foundSpot.r,
                        w: 2,
                        h: 2,
                        turnsLeft: 2,
                        hideForAnim: false
                      });
                      
                      console.log(`AI [${player.company.name}] built ${buildType} at (${foundSpot.c}, ${foundSpot.r})`);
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
