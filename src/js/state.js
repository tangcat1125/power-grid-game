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
    constructions: [],
    transmissionProjects: [],
    
    villages: [
        { id: 0, name: '北村(貓貓)', pop: 300, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 17, r: 0, w: 2, h: 2, color: 'rgba(0, 255, 0, 0.7)' },
        { id: 1, name: '牡蠣村(海邊)', pop: 400, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 4, r: 20, w: 2, h: 2, color: 'rgba(50, 50, 255, 0.7)' },
        { id: 2, name: '中央村(大大)', pop: 2500, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 20, r: 9, w: 2, h: 2, color: 'rgba(255, 255, 0, 0.7)' },
        { id: 3, name: '山羊村(山邊)', pop: 800, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 31, r: 15, w: 2, h: 2, color: 'rgba(173, 216, 230, 0.7)' },
        { id: 4, name: '南村(南方)', pop: 500, sec: 80, happiness: 50, greenSupport: 50, influences: [0,0,0,0,0,0], c: 23, r: 22, w: 2, h: 2, color: 'rgba(216, 191, 216, 0.7)' }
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
            disastersSurvived: 0
        }
    }));
};
