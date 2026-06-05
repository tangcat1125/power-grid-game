const ENGINE = window.ENGINE = {
    resolveAnnualGrowth: function() {
        // Assume this is called when month wraps around
        window.STATE.villages.forEach(v => {
            if (v.happiness > 60) {
                // Growth
                v.pop = Math.floor(v.pop * 1.05);
                v.w = Math.min(10, v.w + 1); // Expand up to 10x10
                v.h = Math.min(10, v.h + 1);
            } else if (v.happiness < 40) {
                // Decline
                v.pop = Math.floor(v.pop * 0.95);
                v.w = Math.max(1, v.w - 1); // Shrink down to 1x1
                v.h = Math.max(1, v.h - 1);
            }
        });
        // Re-render villages to show new sizes
        window.RENDERER.renderVillages();
        // Also re-apply HQ borders if they exist
        window.STATE.players.forEach(p => {
            if (p.hq) {
                const hqVillage = window.STATE.villages.find(v => v.c === p.hq.c && v.r === p.hq.r);
                if (hqVillage) {
                    const marker = document.querySelector(`.village-marker[data-vid="${hqVillage.id}"]`);
                    if (marker) {
                        marker.style.borderColor = p.company.color;
                        marker.style.borderWidth = '0.4vw';
                    }
                }
            }
        });
        console.log("Annual growth resolved.");
    },
    drawCards: function(player) {
        while (player.hand.length < 5 && player.deck.length > 0) {
            player.hand.push(player.deck.pop());
        }
    },

    playCard: function(player, cardUid, targetId) {
        const cardIndex = player.hand.findIndex(c => c.uid === cardUid);
        if (cardIndex === -1) return false;

        const card = player.hand.splice(cardIndex, 1)[0];
        player.activeCards.push({ card, targetId });
        
        if (card.type === 'pr') player.stats.prPlayed++;
        if (card.type === 'atk') player.stats.atkPlayed++;
        if (card.type === 'def') player.stats.defPlayed++;
        if (card.type === 'buff') player.stats.buffPlayed++;

        return true;
    },

    resolveTurn: function(player) {
        player.activeCards.forEach(action => {
            const card = action.card;
            if (card.type === 'buff') {
                if (card.id === 'buff_green') player.money += 2000;
                if (card.id === 'buff_infra') player.money += 3000;
            } else if (card.type === 'pr') {
                const village = window.STATE.villages.find(v => v.id === action.targetId);
                if (village) {
                    village.support = Math.min(100, village.support + 10);
                    village.influences[player.index] += 10;
                }
            } else if (card.type === 'atk') {
                const targetP = window.STATE.players[action.targetId];
                if (targetP) {
                    const hasDef = targetP.activeCards.some(a => a.card.type === 'def');
                    if (hasDef) {
                        const defIdx = targetP.activeCards.findIndex(a => a.card.type === 'def');
                        targetP.discard.push(targetP.activeCards.splice(defIdx, 1)[0].card);
                    } else {
                        // Play attack animation on targeted player's HQ
                        window.RENDERER.spawnAttackEffect(card.id, targetP);
                        
                        if (card.id === 'atk_protest') {
                            targetP.money = Math.max(0, targetP.money - 1000);
                        } else if (card.id === 'atk_gang') {
                            targetP.money = Math.max(0, targetP.money - 1500);
                        } else if (card.id === 'pen_env') {
                            targetP.money = Math.max(0, targetP.money - 1200);
                        }
                    }
                }
            }
        });

        player.discard.push(...player.activeCards.map(a => a.card));
        player.activeCards = [];
        
        // Decrement construction turns for this player
        if (window.STATE.constructions) {
            window.STATE.constructions = window.STATE.constructions.filter(c => {
                if (c.playerId === player.id) {
                    c.turnsLeft--;
                    if (c.turnsLeft <= 0) {
                        // Finished!
                        if (!player.buildings) player.buildings = [];
                        player.buildings.push({ c: c.c, r: c.r, type: c.type });
                        if (c.type === 'hq') {
                            player.hq = { c: c.c, r: c.r }; // keep a direct ref
                        }
                        return false; // remove from constructions array
                    }
                }
                return true;
            });
            window.RENDERER.renderConstructions();
            window.RENDERER.renderHQs();
        }

        if (window.ENDGAME && window.ENDGAME.checkWinCondition()) {
            window.ENDGAME.triggerEndgame();
            return;
        }

        this.nextPlayer();
    },

    nextPlayer: function() {
        window.STATE.currentPlayerIndex++;
        if (window.STATE.currentPlayerIndex >= window.STATE.players.length) {
            // Enter Simulation Phase
            this.runWeeklySimulation();
        } else {
            this.preparePlayerTurn();
        }
    },

    runWeeklySimulation: function() {
        window.STATE.phase = 'simulation';
        window.STATE.dayOfWeek = 1; // 1 to 7
        
        if (!window.STATE.weatherDaysLeft) window.STATE.weatherDaysLeft = 0;
        
        // Show simulation UI prompt
        const simPrompt = document.getElementById('sim-prompt');
        if (simPrompt) simPrompt.style.display = 'block';

        const weathers = ['sun', 'heavy_rain', 'storm']; // Removed monsoon_ne/sw as requested

        let simInterval = setInterval(() => {
            // Update weather logic
            if (window.STATE.weatherDaysLeft <= 0) {
                // Change weather
                window.STATE.weather = weathers[Math.floor(Math.random() * weathers.length)];
                window.RENDERER.setWeatherOverlay(window.STATE.weather);
                window.STATE.weatherDaysLeft = 3 + Math.floor(Math.random() * 3); // 3 to 5 days
            }
            window.STATE.weatherDaysLeft--;

            // Update UI Day
            window.RENDERER.updateHUD(null); // Update HUD to show current day

            // Advance Day
            window.STATE.dayOfWeek++;
            
            if (window.STATE.dayOfWeek > 7) {
                clearInterval(simInterval);
                this.finishWeeklySimulation();
            }
        }, 1000); // 1 second per day
    },

    finishWeeklySimulation: function() {
        window.STATE.phase = 'playing';
        window.STATE.dayOfWeek = 1;
        window.STATE.currentPlayerIndex = 0;
        window.STATE.turnCount++;
        
        // Hide simulation UI prompt
        const simPrompt = document.getElementById('sim-prompt');
        if (simPrompt) simPrompt.style.display = 'none';
        
        // Weekly damage check based on weather
        window.STATE.players.forEach(p => {
            if (!p.hq) return;
            
            // Health wear-and-tear
            if (window.STATE.weather === 'heavy_rain') {
                p.facilityHealth = Math.max(0, p.facilityHealth - 3);
            } else if (window.STATE.weather === 'storm') {
                if (!p.underground) {
                    p.facilityHealth = Math.max(0, p.facilityHealth - 30);
                }
            }
            p.hqHealth = Math.max(0, p.hqHealth - 2);
        });

        // Event Card drawing
        if (!window.STATE.eventDeck || window.STATE.eventDeck.length === 0) {
            window.STATE.eventDeck = window.generateEventDeck();
        }
        
        let eventCardIndex = window.STATE.eventDeck.length - 1;
        while (eventCardIndex >= 0) {
            const card = window.STATE.eventDeck[eventCardIndex];
            // Check weather contradiction:
            // 1. 'evt_sun' (日照充足) can't happen in heavy rain or storm
            // 2. 'evt_typhoon' (颱風來襲) can't happen in sun
            const isContradict = (card.id === 'evt_sun' && (window.STATE.weather === 'heavy_rain' || window.STATE.weather === 'storm')) ||
                                 (card.id === 'evt_typhoon' && window.STATE.weather === 'sun');
            if (isContradict) {
                eventCardIndex--;
            } else {
                break;
            }
        }

        let eventCard;
        if (eventCardIndex >= 0) {
            eventCard = window.STATE.eventDeck.splice(eventCardIndex, 1)[0];
        } else {
            // Re-draw or fall back if all cards contradict
            window.STATE.eventDeck = window.generateEventDeck();
            eventCard = window.STATE.eventDeck.pop();
        }
        this.executeEventCard(eventCard);

        // Advance time
        window.STATE.week++;
        if (window.STATE.week > 4) {
            window.STATE.week = 1;
            window.STATE.month++;
            
            // Monthly financial settlement for all players
            window.STATE.players.forEach(p => {
                if (!p.hq) return;
                
                const finance = window.RENDERER.calculateFinance(p);
                p.money = Math.max(0, p.money + finance.net);
                p.lastNetProfit = finance.net;
            });

            // Annual Check
            if (window.STATE.month > 12) {
                window.STATE.month = 1;
                window.STATE.year++;
                this.resolveAnnualGrowth();
            }
        }
        
        if (window.STATE.month >= 3 && window.STATE.month <= 5) window.STATE.season = 'spring';
        else if (window.STATE.month >= 6 && window.STATE.month <= 8) window.STATE.season = 'summer';
        else if (window.STATE.month >= 9 && window.STATE.month <= 11) window.STATE.season = 'autumn';
        else window.STATE.season = 'winter';

        if (window.ENDGAME && window.ENDGAME.checkWinCondition()) {
            window.ENDGAME.triggerEndgame();
            return;
        }

        this.preparePlayerTurn();
    },

    executeEventCard: function(card) {
        if (!card) return;
        
        console.log("Event drawn:", card);
        alert(`【每週事件】 🛡️ ${card.name}\n效果：${card.desc}`);

        // Trigger visual effect for disaster cards
        if (card.id === 'evt_quake') {
            const container = document.getElementById('game-container');
            if (container) {
                container.style.animation = 'none';
                container.offsetHeight; // trigger reflow
                container.style.animation = 'shakeScreen 0.8s ease-in-out';
                setTimeout(() => { container.style.animation = ''; }, 800);
            }
        }

        // Apply effect
        window.STATE.players.forEach(p => {
            if (!p.hq) return;

            // Defensive cards check
            const hasDef = p.activeCards && p.activeCards.some(a => a.card.type === 'def');
            if (hasDef && (card.type === 'trap' || card.id === 'evt_typhoon' || card.id === 'evt_quake')) {
                // Defended! Discard defense card
                const defIdx = p.activeCards.findIndex(a => a.card.type === 'def');
                p.discard.push(p.activeCards.splice(defIdx, 1)[0].card);
                console.log(`Player ${p.company.name} defended against event ${card.name}`);
                return;
            }

            if (card.id === 'evt_wind' || card.id === 'evt_sun' || card.id === 'evt_hero' || card.id === 'evt_carbon') {
                p.money += card.value;
            } else if (card.id === 'evt_typhoon') {
                if (!p.underground) {
                    p.facilityHealth = Math.max(0, p.facilityHealth - 30);
                    p.money = Math.max(0, p.money + card.value); // card.value is negative (-1000)
                }
            } else if (card.id === 'evt_quake') {
                p.hqHealth = Math.max(0, p.hqHealth - 20);
                p.facilityHealth = Math.max(0, p.facilityHealth - 25);
                p.money = Math.max(0, p.money + card.value); // card.value is negative (-1500)
            }
        });

        if (card.id === 'evt_nimby') {
            const randomV = window.STATE.villages[Math.floor(Math.random() * window.STATE.villages.length)];
            if (randomV) {
                randomV.greenSupport = Math.max(0, randomV.greenSupport - 30);
                alert(`由於鄰避效應，${randomV.name}的支持度下降了30%！`);
            }
        } else if (card.id === 'evt_care') {
            const randomV = window.STATE.villages[Math.floor(Math.random() * window.STATE.villages.length)];
            if (randomV) {
                randomV.greenSupport = Math.min(100, randomV.greenSupport + 20);
                alert(`由於長照關懷，${randomV.name}的支持度上升了20%！`);
            }
        }
    },

    preparePlayerTurn: function() {
        const player = window.STATE.players[window.STATE.currentPlayerIndex];
        
        // Draw cards for the new player
        this.drawCards(player);
        
        // Update UI
        window.RENDERER.updateHUD(player);
        window.RENDERER.renderHand(player);

        // Keep card panel closed by default when turn starts
        const overlay = document.getElementById('card-dashboard-overlay');
        const bt = document.getElementById('btn-toggle-cards');
        if (overlay && bt) {
            overlay.classList.remove('show');
            bt.innerText = '📁 卡牌資料夾';
        }

        if (player.isAI) {
            window.checkAITurn();
        }
    },

    resolveEventCard: function() {
    }
};
