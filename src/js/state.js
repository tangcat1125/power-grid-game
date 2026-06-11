// Custom Alert Dialog System
if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof navigator !== 'undefined') {
    const isBrowser = typeof window.document !== 'undefined' && typeof window.alert === 'function';
    if (isBrowser) {
        window.customAlertQueue = [];
        window.originalAlert = window.alert;
        window.alert = function(message) {
            window.customAlertQueue.push(message);
            if (!document.getElementById('custom-alert-modal') || document.getElementById('custom-alert-modal').style.display !== 'flex') {
                window.showNextCustomAlert();
            }
        };

        window.showNextCustomAlert = function() {
            if (window.customAlertQueue.length === 0) return;
            const message = window.customAlertQueue[0];

            let modal = document.getElementById('custom-alert-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'custom-alert-modal';
                modal.style.position = 'fixed';
                modal.style.top = '0';
                modal.style.left = '0';
                modal.style.width = '100vw';
                modal.style.height = '100vh';
                modal.style.background = 'rgba(0, 0, 0, 0.75)';
                modal.style.zIndex = '9999';
                modal.style.display = 'none';
                modal.style.justifyContent = 'center';
                modal.style.alignItems = 'center';

                const content = document.createElement('div');
                content.style.background = '#071121';
                content.style.border = '3px solid #f7d84b';
                content.style.borderRadius = '16px';
                content.style.width = '520px';
                content.style.maxWidth = '90vw';
                content.style.padding = '24px';
                content.style.boxShadow = '0 20px 60px rgba(0,0,0,0.6)';
                content.style.textAlign = 'center';
                content.style.color = '#fff7b0';
                content.style.fontFamily = '"Microsoft JhengHei", "Noto Sans TC", sans-serif';

                const titleEl = document.createElement('h3');
                titleEl.id = 'custom-alert-title';
                titleEl.style.marginTop = '0';
                titleEl.style.fontSize = '26px';
                titleEl.style.color = '#f7d84b';
                titleEl.style.borderBottom = '2px solid #f7d84b';
                titleEl.style.paddingBottom = '8px';
                titleEl.style.fontWeight = 'bold';
                titleEl.style.textShadow = '1px 1px 3px rgba(0,0,0,0.5)';

                const messageEl = document.createElement('p');
                messageEl.id = 'custom-alert-message';
                messageEl.style.fontSize = '20px';
                messageEl.style.margin = '24px 0';
                messageEl.style.lineHeight = '1.6';
                messageEl.style.whiteSpace = 'pre-wrap';
                messageEl.style.textAlign = 'left';
                messageEl.style.color = '#d8e3ff';

                const btn = document.createElement('button');
                btn.id = 'custom-alert-btn';
                btn.innerText = '確定';
                btn.style.background = '#f7d84b';
                btn.style.color = '#071121';
                btn.style.border = 'none';
                btn.style.padding = '12px 40px';
                btn.style.fontSize = '20px';
                btn.style.fontWeight = 'bold';
                btn.style.borderRadius = '8px';
                btn.style.cursor = 'pointer';
                btn.style.transition = 'background 0.2s, transform 0.1s';

                btn.onmouseenter = () => btn.style.background = '#ffe566';
                btn.onmouseleave = () => btn.style.background = '#f7d84b';
                btn.onmousedown = () => btn.style.transform = 'scale(0.95)';
                btn.onmouseup = () => btn.style.transform = 'scale(1)';

                btn.addEventListener('click', () => {
                    modal.style.display = 'none';
                    window.customAlertQueue.shift();
                    setTimeout(() => {
                        window.showNextCustomAlert();
                    }, 50);
                });

                content.appendChild(titleEl);
                content.appendChild(messageEl);
                content.appendChild(btn);
                modal.appendChild(content);
                document.body.appendChild(modal);
            }

            const titleEl = document.getElementById('custom-alert-title');
            let title = '系統提示';
            if (message.includes('每週事件') || message.includes('【每週事件】') || message.includes('抽中並翻開')) {
                title = '每週事件';
            } else if (message.includes('建造') || message.includes('興建') || message.includes('工班') || message.includes('工程')) {
                title = '工程建造';
            } else if (message.includes('防禦') || message.includes('抵免') || message.includes('抵銷')) {
                title = '卡牌防禦';
            } else if (message.includes('資金不足') || message.includes('餘額不足')) {
                title = '餘額不足';
            }
            titleEl.innerText = title;

            const messageEl = document.getElementById('custom-alert-message');
            messageEl.innerText = message;

            modal.style.display = 'flex';
        };
    }
}

const STATE = window.STATE = {
    phase: 'setup', // 'setup', 'playing', or 'simulation'
    turnCount: 0,
    month: 1,
    week: 1,
    dayOfWeek: 1,
    weatherDaysLeft: 0,
    season: 'spring',
    currentPlayerIndex: 0,
    isGameOver: false,
    weather: 'sun',
    speedFactor: 1,
    constructions: [],
    transmissionProjects: [],
    monthlyEvents: [],

    villages: [
        { id: 0, name: '北村(貓貓)', pop: 300, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 17, r: 0, w: 2, h: 2, color: 'rgba(0, 255, 0, 0.7)', incited: false },
        { id: 1, name: '牡蠣村(海邊)', pop: 400, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 4, r: 20, w: 2, h: 2, color: 'rgba(50, 50, 255, 0.7)', incited: false },
        { id: 2, name: '中央村(大大)', pop: 2500, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 20, r: 9, w: 2, h: 2, color: 'rgba(255, 255, 0, 0.7)', incited: false },
        { id: 3, name: '山羊村(山邊)', pop: 800, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 31, r: 15, w: 2, h: 2, color: 'rgba(173, 216, 230, 0.7)', incited: false },
        { id: 4, name: '南村(南方)', pop: 500, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 23, r: 22, w: 2, h: 2, color: 'rgba(216, 191, 216, 0.7)', incited: false }
    ],

    companies: [
        { id: 'red', name: '達德紅能', color: '#ff4d4d', logo: 'assets/player_avatars/player1/avatar.png', defaultCrews: 1 },
        { id: 'blue', name: '沃旭藍能', color: '#4d94ff', logo: 'assets/player_avatars/player2/avatar.png', defaultCrews: 1 },
        { id: 'green', name: '海龍綠能', color: '#4dff4d', logo: 'assets/player_avatars/player3/avatar.png', defaultCrews: 1 },
        { id: 'purple', name: '雲豹風電', color: '#d94dff', logo: 'assets/player_avatars/player4/avatar.png', defaultCrews: 1 },
        { id: 'orange', name: '星穗光電', color: '#ffad33', logo: 'assets/player_avatars/player5/avatar.png', defaultCrews: 1 },
        { id: 'yellow', name: '曙光能源', color: '#ffff33', logo: 'assets/player_avatars/player6/avatar.png', defaultCrews: 1 }
    ],

    players: []
};

const MAP = window.MAP = {
    cols: 40,
    rows: 24,
    grid: [],

    isSeaCell: function(c, r) {
        if (r < 0 || r >= 24 || c < 0 || c >= 40) return false;
        let maxSeaCol = 10;
        if (r >= 0 && r <= 14) maxSeaCol = 10;
        else if (r >= 15 && r <= 17) maxSeaCol = 9;
        else if (r === 18) maxSeaCol = 8;
        else if (r === 19) maxSeaCol = 7;
        else if (r === 20 || r === 21) maxSeaCol = 6;
        else if (r === 22) maxSeaCol = 5;
        else if (r === 23) maxSeaCol = 3;

        return c <= maxSeaCol;
    },

    isAreaSea: function(c, r, w, h) {
        for (let dr = 0; dr < h; dr++) {
            for (let dc = 0; dc < w; dc++) {
                if (!this.isSeaCell(c + dc, r + dr)) {
                    return false;
                }
            }
        }
        return true;
    },

    isAreaLand: function(c, r, w, h) {
        for (let dr = 0; dr < h; dr++) {
            for (let dc = 0; dc < w; dc++) {
                if (this.isSeaCell(c + dc, r + dr)) {
                    return false;
                }
            }
        }
        return true;
    }
};

window.initPlayers = function initPlayers(playerConfigs) {
    STATE.players = playerConfigs.map((cfg, index) => ({
        id: cfg.companyId,
        index: index,
        isAI: cfg.isAI,
        company: STATE.companies.find(c => c.id === cfg.companyId) || STATE.companies[0],
        money: 10000,
        power: 0,
        income: 500,
        crews: 1,
        localCrews: 0,
        buildings: [],
        foreignCrews: 0,
        hq: null,
        hqHealth: 100,
        facilityHealth: 100,
        lastNetProfit: -200,
        underground: false,
        darknessPoints: 1,
        facilitiesList: [],
        hand: [],
        deck: [],
        discard: [],
        activeCards: [],
        stats: {
            prPlayed: 0,
            atkPlayed: 0,
            defPlayed: 0,
            buffPlayed: 0,
            buildingsBuilt: 0,
            disastersSurvived: 0,
            repairCount: 0,
            weatherAdapts: 0,
            solarBuilt: 0,
            windOnshoreBuilt: 0,
            windOffshoreBuilt: 0,
            incineratorBuilt: 0
        }
    }));
};

window.getNearestVillage = function(c, r) {
    let nearestVillage = null;
    let minDistance = Infinity;
    window.STATE.villages.forEach(v => {
        let dist = Math.abs((c + 0.5) - (v.c + v.w / 2)) + Math.abs((r + 0.5) - (v.r + v.h / 2));
        if (dist < minDistance) {
            minDistance = dist;
            nearestVillage = v;
        }
    });
    return nearestVillage;
};

window.isVillageOccupiedByHQ = function(villageId, excludePlayerId) {
    // Check built HQs
    for (let p of window.STATE.players) {
        if (p.id === excludePlayerId) continue;
        if (p.hq) {
            const nearestV = window.getNearestVillage(p.hq.c, p.hq.r);
            if (nearestV && nearestV.id === villageId) {
                return true;
            }
        }
    }
    // Check HQs under construction
    if (window.STATE.constructions) {
        for (let constObj of window.STATE.constructions) {
            if (constObj.type === 'hq' && constObj.playerId !== excludePlayerId) {
                const nearestV = window.getNearestVillage(constObj.c, constObj.r);
                if (nearestV && nearestV.id === villageId) {
                    return true;
                }
            }
        }
    }
    return false;
};
