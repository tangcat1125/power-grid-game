const ENGINE = window.ENGINE = {
    inciteVillageForAttack: function(targetPlayer) {
        let targetVillage = null;
        if (targetPlayer && targetPlayer.buildings && targetPlayer.buildings.length > 0) {
            // Pick a random building from target player
            const randomB = targetPlayer.buildings[Math.floor(Math.random() * targetPlayer.buildings.length)];
            // Find the closest village to this building
            let minDistance = Infinity;
            window.STATE.villages.forEach(v => {
                const dist = Math.abs((v.c + v.w/2) - (randomB.c + (randomB.w||2)/2)) + Math.abs((v.r + v.h/2) - (randomB.r + (randomB.h||2)/2));
                if (dist < minDistance) {
                    minDistance = dist;
                    targetVillage = v;
                }
            });
        }
        if (!targetVillage) {
            // Fallback to random village
            targetVillage = window.STATE.villages[Math.floor(Math.random() * window.STATE.villages.length)];
        }
        if (targetVillage) {
            targetVillage.incited = true;
            console.log(`Village ${targetVillage.name} is incited by attack card.`);
        }
    },

    updateIncitementStates: function() {
        window.STATE.villages.forEach(v => {
            // Auto-incite if support is extremely low (below 30)
            if (v.greenSupport < 30) {
                v.incited = true;
            }
            // Reset incited state if support is restored to 70 or above
            if (v.greenSupport >= 70) {
                v.incited = false;
            }
        });
        if (window.RENDERER && typeof window.RENDERER.renderVillages === 'function') {
            window.RENDERER.renderVillages();
        }
    },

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
    getDarknessCost: function(cardId) {
        if (cardId === 'atk_rumor' || cardId === 'atk_rumor_new') return 1;
        if (cardId === 'atk_protest' || cardId === 'atk_protest_new') return 2;
        if (cardId === 'atk_gang') return 3;
        if (cardId === 'atk_fire' || cardId === 'atk_riot') return 4;
        if (cardId.startsWith('atk_') || cardId.startsWith('pen_')) return 3;
        return 0; // Not a black card
    },

    buyCard: function(player, cardId) {
        const cardProto = window.ACTION_CARDS.find(c => c.id === cardId);
        if (!cardProto) return false;

        const cost = window.getCardCost(cardProto);

        if (player.money < cost) {
            alert("資金不足，無法購買該卡片！");
            return false;
        }

        player.money -= cost;
        const newCard = { ...cardProto, uid: Math.random().toString(36).substr(2, 9) };
        player.hand.push(newCard);

        console.log(`Player ${player.company.name} bought card ${cardProto.name} for ${cost}G.`);

        if (!window.STATE.monthlyEvents) window.STATE.monthlyEvents = [];
        window.STATE.monthlyEvents.push({ type: 'buy_card', id: cardId, playerName: player.company.name });

        return true;
    },

    drawCards: function(player) {
        if (player.darknessPoints === undefined) {
            player.darknessPoints = 1;
        }

        while (player.hand.length < 5) {
            if (player.deck.length === 0) {
                // If deck is empty, shuffle discard into deck
                if (player.discard && player.discard.length > 0) {
                    player.deck = [...player.discard];
                    player.discard = [];
                    // shuffle
                    for (let i = player.deck.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [player.deck[i], player.deck[j]] = [player.deck[j], player.deck[i]];
                    }
                    console.log(`Player ${player.company.name}'s deck empty. Reshuffled discard pile.`);
                } else {
                    break; // No cards left anywhere
                }
            }

            let card = player.deck.pop();
            if (!card) break;

            // Check darkness cost if it is a black card
            if (card.type === 'atk' || card.id.startsWith('atk_') || card.id.startsWith('pen_')) {
                const cost = this.getDarknessCost(card.id);
                if ((player.darknessPoints || 1) < cost) {
                    // Discard and draw replacement
                    player.discard.push(card);
                    console.log(`Player ${player.company.name} drew ${card.name} but has insufficient darkness points (${player.darknessPoints} < ${cost}). Discarded.`);
                    continue;
                }
            }
            player.hand.push(card);
        }
    },

    playCard: function(player, cardUid, targetId) {
        const cardIndex = player.hand.findIndex(c => c.uid === cardUid);
        if (cardIndex === -1) return false;

        const card = player.hand[cardIndex];

        // Check darkness cost if it is a black card
        if (card.type === 'atk' || card.id.startsWith('atk_') || card.id.startsWith('pen_')) {
            const cost = this.getDarknessCost(card.id);
            if ((player.darknessPoints || 1) < cost) {
                alert(`【${player.company.name}】黑暗點數不足，無法發動【${card.name}】！`);
                return false;
            }
            // Accumulate 1 darkness point instead of deducting!
            player.darknessPoints = Math.min(10, (player.darknessPoints || 1) + 1);
        }

        player.hand.splice(cardIndex, 1);
        player.activeCards.push({ card, targetId });

        if (card.type === 'pr') player.stats.prPlayed++;
        if (card.type === 'atk') player.stats.atkPlayed++;
        if (card.type === 'def') player.stats.defPlayed++;
        if (card.type === 'buff') player.stats.buffPlayed++;

        if (!window.STATE.monthlyEvents) window.STATE.monthlyEvents = [];
        window.STATE.monthlyEvents.push({ type: 'card', id: card.id, playerName: player.company.name });

        return true;
    },

    resolveTurn: function(player) {
        player.activeCards.forEach(action => {
            const card = action.card;
            if (card.type === 'buff') {
                if (card.id === 'buff_green') player.money += 2000;
                if (card.id === 'buff_infra') player.money += 3000;
                if (card.id === 'buff_energy_saving') {
                    player.money += 2500;
                    console.log(`Player ${player.company.name} applied for energy saving buildings subsidy and received 2500G.`);
                }
                if (card.id === 'buff_underground') {
                    player.underground = true;
                    console.log(`Player ${player.company.name} activated underground cabling.`);
                }
                if (card.id === 'buff_smart') {
                    player.smartGrid = true;
                    console.log(`Player ${player.company.name} activated smart grid.`);
                }
                if (card.id === 'buff_heavy') {
                    window.STATE.constructions.forEach(c => {
                        if (c.companyId === player.company.id) {
                            c.turnsLeft = Math.max(0, c.turnsLeft - 1);
                        }
                    });
                    console.log(`Player ${player.company.name} accelerated engineering projects.`);
                }
            } else if (card.type === 'def') {
                if (card.id === 'def_repair') {
                    player.hqHealth = Math.min(100, player.hqHealth + 30);
                    player.facilityHealth = Math.min(100, player.facilityHealth + 30);
                    console.log(`Player ${player.company.name} repaired HQ and facilities by 30% using def_repair.`);
                }
            } else if (card.type === 'pr') {
                const village = window.STATE.villages.find(v => v.id === action.targetId);
                if (village) {
                    let boost = 5;
                    if (card.id === 'pr_local_jobs') {
                        boost = 6;
                    } else if (card.id === 'pr_school_fund') {
                        boost = 9;
                    } else if (card.id === 'pr_community_meeting') {
                        boost = 8;
                    } else if (card.id === 'pr_greening') {
                        boost = 10;
                    } else if (card.id === 'pr_medical_subsidy') {
                        // Goat Mountain Village (id: 3) is a high-age village
                        if (village.id === 3) {
                            boost = 11;
                        } else {
                            boost = 5;
                        }
                    } else if (card.id === 'pr_free_appliance') {
                        player.money = Math.max(0, player.money - 1000);
                        boost = 12;
                    } else if (card.id === 'pr_tower_safety') {
                        // Check if player has built substation or tower near target village (distance <= 8)
                        let hasInfrastructureNear = false;
                        const vCenterX = village.c + village.w / 2;
                        const vCenterY = village.r + village.h / 2;
                        const pBuildings = player.buildings || [];
                        for (let b of pBuildings) {
                            if (b.type === 'substation' || b.type === 'tower') {
                                let bW = b.w || 2;
                                let bH = b.h || 2;
                                const bCenterX = b.c + bW / 2;
                                const bCenterY = b.r + bH / 2;
                                const dist = Math.abs(bCenterX - vCenterX) + Math.abs(bCenterY - vCenterY);
                                if (dist <= 8) {
                                    hasInfrastructureNear = true;
                                    break;
                                }
                            }
                        }
                        boost = hasInfrastructureNear ? 10 : 4;
                    } else if (card.id === 'pr_offshore_fishery') {
                        // Oyster Village (id: 1)
                        if (village.id === 1) {
                            boost = 12;
                        } else {
                            boost = 5;
                        }
                    } else if (card.id === 'pr_solar_farm') {
                        // South Village (id: 4)
                        if (village.id === 4) {
                            boost = 10;
                        } else {
                            boost = 5;
                        }
                    }
                    village.greenSupport = Math.min(100, village.greenSupport + boost);
                    village.influences[player.index] = Math.min(100, (village.influences[player.index] || 0) + boost);
                }
            } else if (card.type === 'atk') {
                const targetP = window.STATE.players[action.targetId];

                // 1. Attacker's expenditure increases (launch cost of 800G)
                player.money = Math.max(0, player.money - 800);

                // 2. Attacker self-trust penalty (dirty tactics reduce trust by 8 points in all villages)
                window.STATE.villages.forEach(v => {
                    v.influences[player.index] = Math.max(0, v.influences[player.index] - 8);
                    v.greenSupport = Math.max(0, v.greenSupport - 2);
                });

                if (targetP) {
                    const validDefIds = window.ATTACK_DEFENSE_MAP[card.id] || [];
                    const defIdx = targetP.activeCards.findIndex(a => a.card.type === 'def' && validDefIds.includes(a.card.id));

                    if (defIdx !== -1) {
                        const defCard = targetP.activeCards.splice(defIdx, 1)[0].card;
                        targetP.discard.push(defCard);

                        alert(`【${player.company.name}】對【${targetP.company.name}】發動【${card.name}】（花費 800G，我方村落支持度下降 8%），但被對手發動【${defCard.name}】成功抵銷！`);
                    } else {
                        // Incite village if it's a rumor, protest, or riot attack card
                        if (card.id === 'atk_rumor' || card.id === 'atk_rumor_new' || card.id === 'atk_protest' || card.id === 'atk_protest_new' || card.id === 'atk_riot') {
                            this.inciteVillageForAttack(targetP);
                        }

                        // Play attack animation on targeted player's HQ
                        window.RENDERER.spawnAttackEffect(card.id, targetP);

                        // 3. Target's money or construction penalties
                        let penaltyDetail = "";
                        if (card.id === 'atk_protest') {
                            targetP.money = Math.max(0, targetP.money - 1000);
                            penaltyDetail = "資金損失 1000G";
                        } else if (card.id === 'atk_protest_new') {
                            targetP.money = Math.max(0, targetP.money - 1200);
                            let paused = false;
                            if (window.STATE.constructions) {
                                window.STATE.constructions.forEach(c => {
                                    if (c.playerId === targetP.id) {
                                        c.turnsLeft++;
                                        paused = true;
                                    }
                                });
                            }
                            penaltyDetail = "資金損失 1200G" + (paused ? "，且在建工程全部延宕一回合" : "，因無在建工程，未造成工程延宕");
                        } else if (card.id === 'atk_gang') {
                            targetP.money = Math.max(0, targetP.money - 1500);
                            penaltyDetail = "資金損失 1500G";
                        } else if (card.id === 'atk_fire') {
                            targetP.money = Math.max(0, targetP.money - 1800);
                            targetP.hqHealth = Math.max(0, targetP.hqHealth - 15);
                            penaltyDetail = "縱火毀壞，資金損失 1800G 且總部受損 15%";

                            // Choose a random building of the target player and mark it damaged
                            if (targetP.buildings && targetP.buildings.length > 0) {
                                const undamaged = targetP.buildings.filter(b => !b.damaged);
                                const chosen = undamaged.length > 0
                                    ? undamaged[Math.floor(Math.random() * undamaged.length)]
                                    : targetP.buildings[Math.floor(Math.random() * targetP.buildings.length)];
                                if (chosen) {
                                    chosen.damaged = true;
                                    let name = chosen.type === 'hq' ? '總公司' :
                                              (chosen.type === 'substation' ? '變電所' :
                                               chosen.type === 'pole' ? '電線桿' :
                                               chosen.type === 'tower' ? '高壓電塔' :
                                               chosen.type === 'wind_onshore' ? '陸域風電' :
                                               chosen.type === 'wind_offshore' ? '離岸風電' :
                                               chosen.type === 'incinerator' ? '垃圾焚化系統' : '發電設備');
                                    penaltyDetail += `，且隨機設備【${name}】被燒毀毀損，發電傳輸中斷！`;
                                }
                            }
                        } else if (card.id === 'pen_env') {
                            targetP.money = Math.max(0, targetP.money - 1200);
                            penaltyDetail = "資金遭罰款 1200G";
                        } else if (card.id === 'pen_boycott') {
                            // Interrupt latest construction
                            let pConsts = window.STATE.constructions.filter(c => c.playerId === targetP.id && c.type !== 'hq');
                            if (pConsts.length > 0) {
                                let latest = pConsts[pConsts.length - 1];
                                window.STATE.constructions = window.STATE.constructions.filter(c => c.id !== latest.id);
                                penaltyDetail = `最新在建工程【${latest.type}】被強制拆除中斷`;
                            } else {
                                penaltyDetail = "因無在建工程，未造成實質工程中斷";
                            }
                        } else if (card.id === 'atk_rumor') {
                            penaltyDetail = "流言肆虐，切斷村落支持度";
                        } else if (card.id === 'atk_rumor_new') {
                            penaltyDetail = "惡意流言蜚語中傷，切斷支持度並降低村落信任度";
                        } else if (card.id === 'atk_riot') {
                            let pConsts = window.STATE.constructions.filter(c => c.companyId === targetP.company.id && c.type !== 'hq');
                            if (pConsts.length > 0) {
                                let latest = pConsts[pConsts.length - 1];
                                window.STATE.constructions = window.STATE.constructions.filter(c => c.id !== latest.id);
                                penaltyDetail = `暴動破壞！最新工程【${latest.type}】被強制中斷並拆除`;
                            } else {
                                targetP.hqHealth = Math.max(0, targetP.hqHealth - 20);
                                penaltyDetail = "無在建工程，暴動直接衝擊總部，總部耐久度降低 20%";
                            }
                        } else if (card.id === 'pen_antitrust') {
                            targetP.money = Math.max(0, targetP.money - 1500);
                            window.STATE.villages.forEach(v => {
                                v.influences[targetP.index] = Math.max(0, v.influences[targetP.index] - 10);
                            });
                            penaltyDetail = "面臨反壟斷調查，遭公平會罰款 1500G，且在所有村落的影響力下降 10%";
                        }

                        // 4. Target player's village trust decreases rapidly
                        const incineratorCount = (targetP.buildings || []).filter(b => b.type === 'incinerator').length;
                        let influenceLoss = 15;
                        let supportLoss = 3;
                        let extraMsg = "";
                        if (incineratorCount > 0) {
                            influenceLoss = 15 + incineratorCount * 10;
                            supportLoss = 3 + incineratorCount * 2;
                            extraMsg = `\n⚠️ 由於【${targetP.company.name}】建有爭議性的綠能垃圾焚化系統，地方輿論反彈更為劇烈，信譽減損加劇！`;
                        }

                        window.STATE.villages.forEach(v => {
                            v.influences[targetP.index] = Math.max(0, v.influences[targetP.index] - influenceLoss);
                            v.greenSupport = Math.max(0, v.greenSupport - supportLoss);
                        });

                        alert(`【${player.company.name}】對【${targetP.company.name}】發動【${card.name}】（花費 800G，我方村落支持度下降 8%）！\n【${targetP.company.name}】防禦失敗：${penaltyDetail}，且在所有村落的支持度與信任度大跌 ${influenceLoss}%！${extraMsg}`);
                    }
                }
            }
        });

        // Only discard non-defense cards from activeCards at the end of the turn.
        // Keep defense cards in activeCards so they persist and protect the player during other players' turns.
        const nonDefs = player.activeCards.filter(a => a.card.type !== 'def');
        player.discard.push(...nonDefs.map(a => a.card));
        player.activeCards = player.activeCards.filter(a => a.card.type === 'def');

        // Decrement construction turns for this player
        if (window.STATE.constructions) {
            window.STATE.constructions = window.STATE.constructions.filter(c => {
                if (c.playerId === player.id) {
                    c.turnsLeft--;
                    if (c.turnsLeft <= 0) {
                        // Finished!
                        if (!player.buildings) player.buildings = [];
                        player.buildings.push({ c: c.c, r: c.r, type: c.type, w: c.w, h: c.h });
                        if (c.type === 'hq') {
                            player.hq = { c: c.c, r: c.r }; // keep a direct ref
                        } else {
                            if (!player.stats) player.stats = {};
                            player.stats.buildingsBuilt = (player.stats.buildingsBuilt || 0) + 1;
                            if (c.type === 'solar_horiz' || c.type === 'solar_vert') {
                                player.stats.solarBuilt = (player.stats.solarBuilt || 0) + 1;
                            } else if (c.type === 'wind_onshore') {
                                player.stats.windOnshoreBuilt = (player.stats.windOnshoreBuilt || 0) + 1;
                            } else if (c.type === 'wind_offshore') {
                                player.stats.windOffshoreBuilt = (player.stats.windOffshoreBuilt || 0) + 1;
                            } else if (c.type === 'incinerator') {
                                player.stats.incineratorBuilt = (player.stats.incineratorBuilt || 0) + 1;
                            }
                        }
                        if (c.type === 'wind_offshore') {
                            player.foreignCrews = Math.max(0, (player.foreignCrews || 0) - 1);
                        }
                        return false; // remove from constructions array
                    }
                }
                return true;
            });
            window.RENDERER.renderConstructions();
            window.RENDERER.renderHQs();
        }

        // Decrement maintenance turns for this player's buildings
        if (player.buildings) {
            player.buildings.forEach(b => {
                if (b.underMaintenance) {
                    b.underMaintenance--;
                    if (b.underMaintenance <= 0) {
                        b.damaged = false;
                        delete b.underMaintenance;
                        let msg = b.type === 'hq' ? '總公司' :
                                  (b.type === 'substation' ? '變電所' :
                                   b.type === 'pole' ? '電線桿' :
                                   b.type === 'tower' ? '高壓電塔' :
                                   b.type === 'wind_onshore' ? '陸域風電' :
                                   b.type === 'wind_offshore' ? '離岸風電' :
                                   b.type === 'incinerator' ? '垃圾焚化系統' : '發電設備');
                        alert(`【${player.company.name}】的【${msg}】已巡檢維護完畢，恢復正常運作與電力傳輸！`);
                    }
                }
            });
            window.RENDERER.renderHQs();
        }

        this.updateIncitementStates();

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

        // Choose weather pool based on current season
        let weathers = ['sun', 'cloudy', 'rain'];
        const season = window.STATE.season || 'spring';
        if (season === 'spring') {
            weathers = ['sun', 'sun', 'cloudy', 'cloudy', 'rain', 'rain', 'heavy_rain'];
        } else if (season === 'summer') {
            weathers = ['sun', 'sun', 'sun', 'monsoon_sw', 'monsoon_sw', 'heavy_rain', 'storm'];
        } else if (season === 'autumn') {
            weathers = ['sun', 'cloudy', 'monsoon_ne', 'monsoon_ne', 'monsoon_ne', 'rain', 'storm'];
        } else if (season === 'winter') {
            weathers = ['cloudy', 'cloudy', 'monsoon_ne', 'monsoon_ne', 'monsoon_ne', 'monsoon_ne', 'rain'];
        }

        const simulateDay = () => {
            if (window.STATE.isGameOver) return;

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
                this.finishWeeklySimulation();
            } else {
                const delay = 1000 / (window.STATE.speedFactor || 1);
                window.STATE.simTimeout = setTimeout(simulateDay, delay);
            }
        };

        const delay = 1000 / (window.STATE.speedFactor || 1);
        window.STATE.simTimeout = setTimeout(simulateDay, delay);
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

            const hasRepair = p.activeCards && p.activeCards.some(a => a.card.id === 'def_repair');
            let damageFactor = hasRepair ? 0.5 : 1.0;

            // Health wear-and-tear
            if (window.STATE.weather === 'heavy_rain') {
                p.facilityHealth = Math.max(0, p.facilityHealth - Math.round(3 * damageFactor));
            } else if (window.STATE.weather === 'storm') {
                if (!p.underground) {
                    p.facilityHealth = Math.max(0, p.facilityHealth - Math.round(30 * damageFactor));
                }
            }
            p.hqHealth = Math.max(0, p.hqHealth - Math.round(2 * damageFactor));

            // Consume the def_repair card if used (only if weather is not sun, otherwise keep it)
            if (hasRepair && window.STATE.weather !== 'sun') {
                const defIdx = p.activeCards.findIndex(a => a.card.id === 'def_repair');
                p.discard.push(p.activeCards.splice(defIdx, 1)[0].card);
                console.log(`Player ${p.company.name} consumed def_repair to mitigate weather damage.`);
            }
        });

        // Proximity-based trust/influence updates
        window.STATE.villages.forEach(v => {
            const vCenterX = v.c + v.w / 2;
            const vCenterY = v.r + v.h / 2;

            window.STATE.players.forEach(p => {
                let minDistance = Infinity;
                const buildings = p.buildings || [];

                buildings.forEach(b => {
                    let bW = b.w || (b.type === 'pole' ? 1 : (b.type === 'solar_horiz' ? 2 : (b.type === 'solar_vert' ? 1 : 2)));
                    let bH = b.h || (b.type === 'pole' ? 1 : (b.type === 'solar_horiz' ? 1 : (b.type === 'solar_vert' ? 2 : 2)));
                    const bCenterX = b.c + bW / 2;
                    const bCenterY = b.r + bH / 2;

                    const dist = Math.abs(bCenterX - vCenterX) + Math.abs(bCenterY - vCenterY);
                    if (dist < minDistance) {
                        minDistance = dist;
                    }
                });

                if (minDistance !== Infinity) {
                    let boost = 0;
                    if (minDistance <= 4) {
                        boost = 5;
                    } else if (minDistance <= 8) {
                        boost = 3;
                    } else if (minDistance <= 12) {
                        boost = 1;
                    }

                    if (boost > 0) {
                        if (!v.influences) v.influences = [0,0,0,0,0,0];
                        v.influences[p.index] = Math.min(100, (v.influences[p.index] || 0) + boost);
                    }
                }
            });
        });

        // Penalty from darkness points on village trust (influence)
        window.STATE.players.forEach(p => {
            if (!p.hq) return;
            if (p.darknessPoints > 0) {
                const penalty = Math.round(p.darknessPoints * 0.5);
                if (penalty > 0) {
                    window.STATE.villages.forEach(v => {
                        if (v.influences) {
                            v.influences[p.index] = Math.max(0, (v.influences[p.index] || 0) - penalty);
                        }
                    });
                }
            }
        });

        // Event Card drawing
        let eventCard = null;
        let attempts = 0;
        while (!eventCard && attempts < 100) {
            if (!window.STATE.eventDeck || window.STATE.eventDeck.length === 0) {
                window.STATE.eventDeck = window.generateEventDeck();
            }

            let idx = window.STATE.eventDeck.length - 1;
            while (idx >= 0) {
                const card = window.STATE.eventDeck[idx];
                const month = window.STATE.month;
                const isContradict = (card.id === 'evt_sun' && (window.STATE.weather === 'heavy_rain' || window.STATE.weather === 'storm')) ||
                                     (card.id === 'evt_typhoon' && window.STATE.weather === 'sun') ||
                                     (card.id === 'evt_typhoon' && (month < 5 || month > 9 || month === 1));
                if (isContradict) {
                    idx--;
                } else {
                    eventCard = window.STATE.eventDeck.splice(idx, 1)[0];
                    break;
                }
            }

            if (!eventCard) {
                window.STATE.eventDeck = [];
            }
            attempts++;
        }

        if (!eventCard) {
            eventCard = { id: 'evt_wind', name: '強烈風場', type: 'weather', effect: 'all_money_up', value: 1000, img: 'cards/random/event_strong_wind.png', desc: '所有玩家獲得1000G' };
        }

        const activePlayers = window.STATE.players.filter(p => p.hq);
        const drawingPlayer = activePlayers.length > 0 ? activePlayers[Math.floor(Math.random() * activePlayers.length)] : window.STATE.players[0];

        this.executeEventCard(eventCard, drawingPlayer);

        // Advance time
        window.STATE.week++;
        let isNewMonth = false;
        if (window.STATE.week > 4) {
            window.STATE.week = 1;
            window.STATE.month++;
            isNewMonth = true;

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

        const continueTurn = () => {
            this.preparePlayerTurn();
        };

        if (isNewMonth && window.NEWS_SYSTEM && typeof window.NEWS_SYSTEM.showMonthlyReport === 'function') {
            window.NEWS_SYSTEM.onClose = continueTurn;
            window.NEWS_SYSTEM.showMonthlyReport();
        } else {
            continueTurn();
        }
    },

    executeEventCard: function(card, drawingPlayer) {
        if (!card) return;

        if (!window.STATE.monthlyEvents) window.STATE.monthlyEvents = [];
        window.STATE.monthlyEvents.push({ type: 'disaster', id: card.id });

        if (!drawingPlayer) {
            const activePlayers = window.STATE.players.filter(p => p.hq);
            drawingPlayer = activePlayers.length > 0 ? activePlayers[Math.floor(Math.random() * activePlayers.length)] : window.STATE.players[0];
        }

        console.log("Event drawn:", card, "by player:", drawingPlayer.company.name);
        alert(`【每週事件】 由【${drawingPlayer.company.name}】抽中並翻開：\n🛡️ ${card.name}\n效果：${card.desc}`);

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

        // Apply effect and handle player-specific disaster defenses
        window.STATE.players.forEach(p => {
            if (!p.hq) return;

            let defended = false;

            if (card.id === 'evt_typhoon' || card.id === 'evt_quake') {
                if (!p.stats) p.stats = {};
                p.stats.disastersSurvived = (p.stats.disastersSurvived || 0) + 1;

                // Natural disasters can be defended by ANY defense card in their active slots
                const defIdx = p.activeCards ? p.activeCards.findIndex(a => a.card.type === 'def') : -1;
                if (defIdx !== -1) {
                    const defCard = p.activeCards.splice(defIdx, 1)[0].card;
                    p.discard.push(defCard);
                    defended = true;
                    p.stats.weatherAdapts = (p.stats.weatherAdapts || 0) + 1;
                    alert(`【${p.company.name}】公開牌夾中的防禦卡【${defCard.name}】發揮防護，自動抵免了天災【${card.name}】！`);
                }
            }

            if (defended) return; // Skip damage if defended

            if (card.id === 'evt_wind' || card.id === 'evt_sun' || card.id === 'evt_hero' || card.id === 'evt_carbon') {
                // PR card boosts: evt_hero and evt_carbon check for active PR cards
                let multiplier = 1;
                if (card.id === 'evt_hero' || card.id === 'evt_carbon') {
                    if (p.activeCards && p.activeCards.some(a => a.card.id === 'pr_campaign')) {
                        multiplier = 1.5;
                    }
                }
                p.money += Math.round(card.value * multiplier);
            } else if (card.id === 'evt_typhoon') {
                if (!p.underground) {
                    p.facilityHealth = Math.max(0, p.facilityHealth - 30);
                    p.money = Math.max(0, p.money + card.value); // card.value is negative (-1000)
                } else {
                    p.money = Math.max(0, p.money - 300); // reduced penalty under underground cabling
                    if (!p.stats) p.stats = {};
                    p.stats.weatherAdapts = (p.stats.weatherAdapts || 0) + 1;
                    alert(`【${p.company.name}】的地下化電纜發揮了防護作用，免受設施折損，僅受微幅營運減損。`);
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
                // Check if any player has def_boycott or def_youth active to defend this village
                let defended = false;
                let defenderName = "";
                let defCardName = "";

                for (let p of window.STATE.players) {
                    if (!p.hq) continue;
                    const defIdx = p.activeCards ? p.activeCards.findIndex(a => a.card.id === 'def_boycott' || a.card.id === 'def_youth') : -1;
                    if (defIdx !== -1) {
                        const defCard = p.activeCards.splice(defIdx, 1)[0].card;
                        p.discard.push(defCard);
                        defended = true;
                        defenderName = p.company.name;
                        defCardName = defCard.name;
                        break; // One defense is enough to clear NIMBY for the village
                    }
                }

                if (defended) {
                    alert(`鄰避效應原本要在【${randomV.name}】發酵，但被【${defenderName}】發動【${defCardName}】成功平息澄清，未造成任何支持度下降！`);
                } else {
                    randomV.greenSupport = Math.max(0, randomV.greenSupport - 30);
                    randomV.incited = true;
                    alert(`由於鄰避效應，【${randomV.name}】的綠電支持度大跌 30%！`);
                }
            }
        } else if (card.id === 'evt_care') {
            const randomV = window.STATE.villages[Math.floor(Math.random() * window.STATE.villages.length)];
            if (randomV) {
                randomV.greenSupport = Math.min(100, randomV.greenSupport + 20);
                alert(`由於長照關懷，${randomV.name}的支持度上升了20%！`);
            }
        }

        this.updateIncitementStates();
    },

    preparePlayerTurn: function() {
        const player = window.STATE.players[window.STATE.currentPlayerIndex];

        // Ensure darkness points are initialized
        if (player.darknessPoints === undefined) {
            player.darknessPoints = 1;
        }

        if (player.darknessPoints === 10) {
            // Apply trust penalty: -15% influence, -5% support in all villages
            window.STATE.villages.forEach(v => {
                if (v.influences) {
                    v.influences[player.index] = Math.max(0, (v.influences[player.index] || 0) - 15);
                }
                v.greenSupport = Math.max(0, v.greenSupport - 5);
            });
            alert(`⚠️【${player.company.name}】的黑暗點數已達到上限 10 點！\n由於過多骯髒手段的風聲流傳，所有村落對該公司的影響力大跌 15%，且綠電支持度大跌 5%！`);
            this.updateIncitementStates();
        }

        // Draw cards for the new player
        this.drawCards(player);

        // Update UI
        window.RENDERER.updateHUD(player);
        window.RENDERER.renderHand(player);

        // Play turn alert sound for human players
        if (!player.isAI && window.AUDIO_SYNTH) {
            window.AUDIO_SYNTH.playDongDong();
        }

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
