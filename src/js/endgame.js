const ENDGAME = window.ENDGAME = {
    checkWinCondition: function() {
        const settings = window.STATE.settings || {maxYears: 3, bankruptcyEnabled: true};
        
        // Duration condition
        if (window.STATE.year > settings.maxYears) { 
            return true;
        }
        
        // Bankruptcy condition
        if (settings.bankruptcyEnabled) {
            let bankruptPlayers = window.STATE.players.filter(p => p.money <= 0);
            if (bankruptPlayers.length > 0) {
                // Determine if all human players are bankrupt
                let humanPlayers = window.STATE.players.filter(p => !p.isAI);
                let allHumansBankrupt = humanPlayers.every(hp => hp.money <= 0);
                if (allHumansBankrupt) return true;
                
                // If a human is bankrupt but not all, maybe just eliminate them? 
                // Since this is a simple game, any bankruptcy could end the game, or only if humans are bankrupt.
                // The prompt was "公司倒閉", so let's end the game if ANY player goes bankrupt, or we can just say the game ends if ANY human goes bankrupt.
                if (bankruptPlayers.some(p => !p.isAI)) {
                    return true;
                }
            }
        }
        
        // Default power condition
        let anyWinner = window.STATE.players.find(p => p.power >= 50000);
        if (anyWinner) return true;

        return false;
    },

    analyzePlayer: function(player) {
        let title = "穩健經營者";
        let maxStat = 0;
        let pStats = player.stats;

        if (pStats.buildingsBuilt > maxStat) {
            maxStat = pStats.buildingsBuilt;
            title = "建設狂人";
        }
        if (pStats.prPlayed > maxStat) {
            maxStat = pStats.prPlayed;
            title = "公關大師";
        }
        if (pStats.atkPlayed > maxStat) {
            maxStat = pStats.atkPlayed;
            title = "市場惡霸";
        }

        return `【${title}】: 建造了 ${pStats.buildingsBuilt} 座設施，發動了 ${pStats.prPlayed} 次公關，成功挺過 ${pStats.disastersSurvived} 次天災。`;
    },

    triggerEndgame: function() {
        window.STATE.isGameOver = true;
        let winner = window.STATE.players.reduce((prev, current) => {
            return (prev.power > current.power) ? prev : current;
        });

        let analysis = this.analyzePlayer(winner);
        
        window.RENDERER.showEndgame(winner, analysis);
    }
};
