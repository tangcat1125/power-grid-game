const ACTION_CARDS = window.ACTION_CARDS = [
    { id: 'pr_local_jobs', name: '在地就業', type: 'pr', img: 'cards/persuasion/pr_local_jobs.png', desc: '增加當地支持度', count: 4 },
    { id: 'pr_school_fund', name: '建教合作', type: 'pr', img: 'cards/persuasion/pr_school_fund.png', desc: '大幅增加支持度，但耗時', count: 3 },
    { id: 'pr_medical_subsidy', name: '醫療補貼', type: 'pr', img: 'cards/persuasion/pr_medical_subsidy.png', desc: '增加高齡村落支持度', count: 3 },
    { id: 'pr_tower_safety', name: '電塔安全說帖', type: 'pr', img: 'cards/persuasion/pr_tower_safety.png', desc: '消除疑慮，獲得支持度', count: 2 },
    { id: 'pr_free_appliance', name: '免費節能家電', type: 'pr', img: 'cards/persuasion/pr_free_appliance.png', desc: '快速提升支持度，花費1000G', count: 2 },

    { id: 'atk_rumor', name: '流言散播', type: 'atk', img: 'cards/attack/attack_spread_rumors.png', desc: '切斷對手支持度', count: 4 },
    { id: 'atk_protest', name: '居民抗議', type: 'atk', img: 'cards/attack/attack_local_protest.png', desc: '使對手 1000G，阻礙建設', count: 4 },
    { id: 'atk_gang', name: '黑道威脅', type: 'atk', img: 'cards/attack/attack_gangster.png', desc: '使對手 1500G，暴力阻擋', count: 3 },
    { id: 'pen_env', name: '環保檢舉', type: 'atk', img: 'cards/penalty/penalty_environmental.png', desc: '使對手 1200G 罰款', count: 2 },
    { id: 'pen_boycott', name: '地方抵制', type: 'atk', img: 'cards/penalty/penalty_boycott.png', desc: '中斷對手建設', count: 1 },

    { id: 'def_police', name: '警方支援', type: 'def', img: 'cards/defense/defense_police_support.png', desc: '抵銷一次抗議攻擊', count: 3 },
    { id: 'def_patrol', name: '巡守隊協防', type: 'def', img: 'cards/defense/defense_patrol_alliance.png', desc: '抵銷一次攻擊，治安上升', count: 2 },
    { id: 'def_fire', name: '消防演練', type: 'def', img: 'cards/defense/defense_firefighter.png', desc: '保護設施免受人為破壞', count: 2 },
    { id: 'def_law', name: '法務清淤', type: 'def', img: 'cards/defense/defense_cleaning_company.png', desc: '抵銷流言與環保檢舉', count: 1 },
    { id: 'def_boycott', name: '抵制卡', type: 'def', img: 'cards/defense/defense_boycott.png', desc: '澄清聲明，抵制輿論流言', count: 3 },

    { id: 'buff_green', name: '綠能補助', type: 'buff', img: 'cards/subsidy/subsidy_green_energy.png', desc: '立即獲得 2000G 補助款', count: 4 },
    { id: 'buff_smart', name: '智慧電網', type: 'buff', img: 'cards/subsidy/subsidy_smart_grid.png', desc: '每回合額外電力收益', count: 3 },
    { id: 'buff_heavy', name: '重機具進場', type: 'buff', img: 'cards/workshop/workshop_heavy_machinery.png', desc: '加速工程進度一回合', count: 2 },
    { id: 'buff_infra', name: '基礎建設基金', type: 'buff', img: 'cards/subsidy/subsidy_infrastructure.png', desc: '立即獲得 3000G', count: 1 }
];

window.generatePlayerDeck = function generatePlayerDeck() {
    let deck = [];
    ACTION_CARDS.forEach(card => {
        for (let i = 0; i < card.count; i++) {
            deck.push({ ...card, uid: Math.random().toString(36).substr(2, 9) });
        }
    });
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
};

const EVENT_CARDS = window.EVENT_CARDS = [
    { id: 'evt_wind', name: '強烈風場', type: 'weather', effect: 'all_money_up', value: 1000, img: 'cards/random/event_strong_wind.png', desc: '所有玩家獲得1000G', count: 10 },
    { id: 'evt_sun', name: '日照充足', type: 'weather', effect: 'all_money_up', value: 1000, img: 'cards/random/event_record_sunshine.png', desc: '所有玩家獲得1000G', count: 10 },
    { id: 'evt_typhoon', name: '颱風來襲', type: 'weather', effect: 'all_money_down', value: -1000, img: 'cards/random/event_typhoon.png', desc: '隨機損失 1000G，設備受損', count: 7 },
    { id: 'evt_quake', name: '地震災害', type: 'weather', effect: 'all_money_down', value: -1500, img: 'cards/random/event_earthquake.png', desc: '隨機損失 1500G，設備受損', count: 5 },

    { id: 'evt_nimby', name: '鄰避效應', type: 'trap', effect: 'village_support_down', value: -30, img: 'cards/trap/trap_nimby.png', desc: '隨機村落支持度大跌30%', count: 8 },
    { id: 'evt_care', name: '長照關懷', type: 'reward', effect: 'village_support_up', value: 20, img: 'cards/trap/trap_longterm_care.png', desc: '平地村落支持度上升20%', count: 6 },
    { id: 'evt_hero', name: '地方英雄', type: 'reward', effect: 'all_money_up', value: 2000, img: 'cards/reward/reward_village_hero.png', desc: '大幅提升，所有玩家獲得2000G', count: 3 },
    { id: 'evt_carbon', name: '碳權交易', type: 'reward', effect: 'all_money_up', value: 3000, img: 'cards/reward/reward_carbon_credit.png', desc: '超額減碳，所有玩家獲得3000G', count: 3 }
];

window.generateEventDeck = function generateEventDeck() {
    let deck = [];
    EVENT_CARDS.forEach(card => {
        for (let i = 0; i < card.count; i++) {
            deck.push({ ...card, uid: Math.random().toString(36).substr(2, 9) });
        }
    });
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
};
