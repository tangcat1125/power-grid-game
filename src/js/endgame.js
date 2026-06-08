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
                
                // If a human is bankrupt but not all, end game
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

    calculate108Curriculum: function(player) {
        if (!player.stats) player.stats = {};
        
        // 1. 社會理解: avgSupport (40%) + prCount (30%) + avoidedAtk (30%)
        let avgSupport = window.STATE.villages.reduce((sum, v) => sum + (v.greenSupport || 50), 0) / window.STATE.villages.length;
        let prFactor = Math.min(30, (player.stats.prPlayed || 0) * 7.5);
        let atkPenalty = Math.max(0, 30 - (player.stats.atkPlayed || 0) * 4.5);
        let socialScore = Math.min(100, Math.round(avgSupport * 0.4 + prFactor + atkPenalty));

        // 2. 永續決策: cleanBuilt (60%) + incineratorPenalty (40%)
        let cleanBuilt = (player.stats.solarBuilt || 0) + (player.stats.windOnshoreBuilt || 0) + (player.stats.windOffshoreBuilt || 0);
        let cleanFactor = Math.min(60, cleanBuilt * 12);
        let incineratorPenalty = Math.max(0, 40 - (player.stats.incineratorBuilt || 0) * 20);
        let sustainScore = Math.min(100, Math.round(cleanFactor + incineratorPenalty));

        // 3. 風險管理: avgHealth (50%) + repairCount (30%) + adaptCount (20%)
        let avgHealth = ((player.hqHealth || 100) + (player.facilityHealth || 100)) / 2;
        let repairFactor = Math.min(30, (player.stats.repairCount || 0) * 10);
        let adaptFactor = Math.min(20, (player.stats.weatherAdapts || 0) * 10);
        let riskScore = Math.min(100, Math.round(avgHealth * 0.5 + repairFactor + adaptFactor));

        // 4. 資訊應用: money (50%) + netProfit (50%)
        let moneyFactor = Math.min(50, (player.money || 0) / 15000 * 50);
        let profitFactor = Math.min(50, Math.max(0, (player.lastNetProfit || 0) / 1000 * 50));
        let infoScore = Math.min(100, Math.round(moneyFactor + profitFactor));

        // 5. 公共溝通: influencedVillagesCount (60%) + maxInfluence (40%)
        let influencedCount = window.STATE.villages.filter(v => (v.influences && v.influences[player.index] > 10)).length;
        let commFactor = Math.min(60, influencedCount * 12);
        let maxInfluence = window.STATE.villages.reduce((max, v) => Math.max(max, (v.influences && v.influences[player.index]) || 0), 0);
        let influenceFactor = Math.min(40, maxInfluence * 0.4);
        let publicScore = Math.min(100, Math.round(commFactor + influenceFactor));

        return {
            socialScore,
            sustainScore,
            riskScore,
            infoScore,
            publicScore
        };
    },

    calculateSDGs: function(player) {
        if (!player.stats) player.stats = {};
        
        let cleanBuilt = (player.stats.solarBuilt || 0) + (player.stats.windOnshoreBuilt || 0) + (player.stats.windOffshoreBuilt || 0);
        
        let substationCount = 0;
        let poleCount = 0;
        let towerCount = 0;
        let smartGridCount = player.underground ? 1 : 0;
        (player.buildings || []).forEach(b => {
            if (b.type === 'substation') substationCount++;
            if (b.type === 'pole') poleCount++;
            if (b.type === 'tower') towerCount++;
        });

        let avgSupport = window.STATE.villages.reduce((sum, v) => sum + (v.greenSupport || 50), 0) / window.STATE.villages.length;
        let influencedCount = window.STATE.villages.filter(v => (v.influences && v.influences[player.index] > 15)).length;

        let sdgScores = [
            { id: 7, title: 'SDG 7 可負擔的潔淨能源', score: Math.min(100, cleanBuilt * 20), desc: `本局累計興建了 ${cleanBuilt} 座潔淨太陽能與風力發電設施，為區域穩定提供零碳電力。` },
            { id: 9, title: 'SDG 9 產業、創新與基礎建設', score: Math.min(100, (substationCount + poleCount + towerCount) * 12 + smartGridCount * 25), desc: `成功布設 ${substationCount} 座變電所與 ${poleCount + towerCount} 條輸電網，並升級智慧韌性微電網技術。` },
            { id: 11, title: 'SDG 11 永續城鄉與社區', score: Math.min(100, Math.round(avgSupport * 0.8 + influencedCount * 8)), desc: `深耕地方鄰里，獲得多個村落支持，平均綠電民意支持度高達 ${Math.round(avgSupport)}%。` },
            { id: 13, title: 'SDG 13 氣候行動', score: Math.min(100, (player.stats.weatherAdapts || 0) * 30 + (player.stats.disastersSurvived || 0) * 10), desc: `面對颱風、豪雨及地震等極端氣候天災，靈活調整修復與防禦策略，展現極高抗災適應力。` }
        ];

        sdgScores.sort((a, b) => b.score - a.score);
        return sdgScores[0];
    },

    calculateESG: function(player) {
        if (!player.stats) player.stats = {};
        let cleanBuilt = (player.stats.solarBuilt || 0) + (player.stats.windOnshoreBuilt || 0) + (player.stats.windOffshoreBuilt || 0);
        let avgSupport = window.STATE.villages.reduce((sum, v) => sum + (v.greenSupport || 50), 0) / window.STATE.villages.length;

        let esgScores = [
            { label: 'E (環境環境保護)', score: Math.min(100, Math.round(cleanBuilt * 12 + (100 - (player.stats.incineratorBuilt || 0) * 20) * 0.4)), desc: `最大化潔淨能源建設比重，並降低爭議性廢棄物焚化設施的建造。` },
            { label: 'S (社會公眾責任)', score: Math.min(100, Math.round(avgSupport * 0.6 + (player.stats.prPlayed || 0) * 10)), desc: `積極落實社區回饋、召開說明會解決居民反對聲浪，實現社會共存共榮。` },
            { label: 'G (公司治理誠信)', score: Math.min(100, Math.round((player.money || 0) / 15000 * 50 + (player.hqHealth || 100) * 0.5)), desc: `維持正向穩健的月淨盈餘表現，保持充足的公司資金防範極端風險。` }
        ];

        esgScores.sort((a, b) => b.score - a.score);
        return esgScores[0];
    },

    getStudentFeedback: function(player, scores) {
        let feedback = [];

        // 1. Social & Communication Feedback
        if ((player.stats.prPlayed || 0) >= 3 && scores.socialScore >= 70) {
            feedback.push("你非常擅長地方溝通與社會關係建立，多次透過公關說明與民意交流，順利爭取到村民的強力支持。");
        } else if ((player.stats.atkPlayed || 0) >= 3) {
            feedback.push("你偏好使用商戰流言與強硬手段打擊對手，但也導致多處村落對你大跌信任。建議未來在爭奪市佔的同時，多傾聽村民心聲以維持社會責任平衡。");
        } else {
            feedback.push("你在地方共榮上表現平穩，村民的支持維持在合理區間。未來若能更積極投入社區公關卡牌，民意支持度將可進一步提升。");
        }

        // 2. Risk & Resilience Feedback
        if ((player.hqHealth || 100) >= 80 && (player.stats.weatherAdapts || 0) >= 1) {
            feedback.push("你具備卓越的氣候風險管理意識，能及時派遣巡檢維修電網，並利用防禦手段抵免天災，展現極佳的電網靭性。");
        } else if ((player.facilityHealth || 100) < 50) {
            feedback.push("你的發電設施因疏於巡檢或遭受天災摧毀，健康度偏低，嚴重折損了發電與收益效益。請務必落實定期設備巡檢維護。");
        } else {
            feedback.push("你的電網風險管理水平中規中矩。面對颱風暴雨，建議提早申請電纜地下化，能有效避免設施受損。");
        }

        return feedback;
    },

    getCertificateTitle: function(player, scores) {
        let cleanBuilt = (player.stats.solarBuilt || 0) + (player.stats.windOnshoreBuilt || 0) + (player.stats.windOffshoreBuilt || 0);
        let avgSupport = window.STATE.villages.reduce((sum, v) => sum + (v.greenSupport || 50), 0) / window.STATE.villages.length;

        if (avgSupport >= 75 && cleanBuilt >= 5) {
            return "綠能協調大師";
        } else if ((player.stats.weatherAdapts || 0) >= 2 && (player.facilityHealth || 100) >= 80) {
            return "氣候電網守護者";
        } else if ((player.money || 0) >= 15000 && (player.stats.incineratorBuilt || 0) === 0) {
            return "穩健財務分析師";
        } else if ((player.stats.buildingsBuilt || 0) >= 8) {
            return "熱血開發先鋒";
        } else {
            return "綠能永續實習生";
        }
    },

    triggerEndgame: function() {
        window.STATE.isGameOver = true;
        if (window.STATE.simTimeout) {
            clearTimeout(window.STATE.simTimeout);
            window.STATE.simTimeout = null;
        }
        
        // 1. Calculate learning analysis reports for ALL players
        window.STATE.players.forEach(p => {
            const scores = this.calculate108Curriculum(p);
            const bestSDG = this.calculateSDGs(p);
            const bestESG = this.calculateESG(p);
            const feedback = this.getStudentFeedback(p, scores);
            const title = this.getCertificateTitle(p, scores);
            
            p.learningReport = {
                scores,
                bestSDG,
                bestESG,
                feedback,
                title,
                cleanBuilt: (p.stats.solarBuilt || 0) + (p.stats.windOnshoreBuilt || 0) + (p.stats.windOffshoreBuilt || 0)
            };
        });

        // Determine winner
        let winner = window.STATE.players.reduce((prev, current) => {
            return (prev.power > current.power) ? prev : current;
        });

        window.RENDERER.showEndgame(winner);
    }
};
