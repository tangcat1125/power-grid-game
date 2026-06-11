const ACTION_CARDS = window.ACTION_CARDS = [
    { id: 'pr_local_jobs', name: '在地就業', type: 'pr', img: 'cards/persuasion/pr_local_jobs.png', desc: '增加當地支持度', count: 6 },
    { id: 'pr_school_fund', name: '建教合作', type: 'pr', img: 'cards/persuasion/pr_school_fund.png', desc: '大幅增加支持度，但耗時', count: 4},
    { id: 'pr_medical_subsidy', name: '醫療補貼', type: 'pr', img: 'cards/persuasion/pr_medical_subsidy.png', desc: '增加高齡村落支持度', count: 4},
    { id: 'pr_tower_safety', name: '電塔安全說帖', type: 'pr', img: 'cards/persuasion/pr_tower_safety.png', desc: '消除疑慮，獲得支持度', count: 3},
    { id: 'pr_free_appliance', name: '免費節能家電', type: 'pr', img: 'cards/persuasion/pr_free_appliance.png', desc: '快速提升支持度，花費1000G', count: 4 },
    { id: 'pr_offshore_fishery', name: '漁業補償說帖', type: 'pr', img: 'cards/persuasion/pr_offshore_fishery.png', desc: '提升海邊村落支持度（牡蠣村加成大幅提高）', count: 3},
    { id: 'pr_solar_farm', name: '農電共生說帖', type: 'pr', img: 'cards/persuasion/pr_solar_farm.png', desc: '提升農耕村落支持度（南村加成大幅提高）', count: 3},
    { id: 'pr_community_meeting', name: '社區說明會', type: 'pr', img: 'cards/persuasion/community_meeting.png', desc: '召開社區座談，增加村落支持度 8%', count: 5 },
    { id: 'pr_greening', name: '社區綠化工程', type: 'pr', img: 'cards/persuasion/greening.png', desc: '進行村落綠化與美化，增加支持度 10%', count: 5 },

    { id: 'atk_rumor', name: '流言散播', type: 'atk', img: 'cards/attack/attack_spread_rumors.png', desc: '切斷對手支持度', count: 4 },
    { id: 'atk_protest', name: '居民抗議', type: 'atk', img: 'cards/attack/attack_local_protest.png', desc: '使對手 1000G，阻礙建設', count: 4 },
    { id: 'atk_gang', name: '黑道威脅', type: 'atk', img: 'cards/attack/attack_gangster.png', desc: '使對手 1500G，暴力阻擋', count: 3 },
    { id: 'pen_env', name: '環保檢舉', type: 'atk', img: 'cards/penalty/penalty_environmental.png', desc: '使對手 1200G 罰款', count: 2 },
    { id: 'pen_boycott', name: '地方抵制', type: 'atk', img: 'cards/penalty/penalty_boycott.png', desc: '中斷對手建設', count: 1 },
    { id: 'atk_riot', name: '煽動工程暴動', type: 'atk', img: 'cards/attack/attack_patrol_riot.png', desc: '破壞對手在建工程，或使其總部受損20%', count: 2 },
    { id: 'pen_antitrust', name: '壟斷檢舉', type: 'atk', img: 'cards/penalty/penalty_antitrust.png', desc: '罰款對手1500G且降低各村落信任度10%', count: 2 },
    { id: 'atk_fire', name: '縱火破壞', type: 'atk', img: 'cards/attack/fire.png', desc: '縱火燒毀設施，使對手損失 1800G 或總部受損 15%', count: 2 },
    { id: 'atk_protest_new', name: '環保抗爭', type: 'atk', img: 'cards/attack/protest.png', desc: '發動大規模環保抗議，使對手損失 1200G 且暫停一回合工程', count: 2 },
    { id: 'atk_rumor_new', name: '流言蜚語', type: 'atk', img: 'cards/attack/rumor.png', desc: '散播惡意流言，切斷支持度並降低村落信任度', count: 2 },

    { id: 'def_police', name: '警方支援', type: 'def', img: 'cards/defense/defense_police_support.png', desc: '抵銷一次抗議攻擊', count: 5 },
    { id: 'def_patrol', name: '巡守隊協防', type: 'def', img: 'cards/defense/defense_patrol_alliance.png', desc: '抵銷一次攻擊，治安上升', count: 4 },
    { id: 'def_fire', name: '消防演練', type: 'def', img: 'cards/defense/defense_firefighter.png', desc: '保護設施免受人為破壞', count: 4 },
    { id: 'def_law', name: '法務清淤', type: 'def', img: 'cards/defense/defense_cleaning_company.png', desc: '抵銷流言與環保檢舉', count: 2},
    { id: 'def_boycott', name: '抵制卡', type: 'def', img: 'cards/defense/defense_boycott.png', desc: '澄清聲明，抵制輿論流言', count: 5 },
    { id: 'def_repair', name: '電網維護修繕', type: 'def', img: 'cards/defense/defense_repair_roof.png', desc: '主動使用恢復30%耐久，或在防禦槽防範天災', count: 4 },
    { id: 'def_youth', name: '青年巡檢隊', type: 'def', img: 'cards/defense/defense_youth_team.png', desc: '防範流言或抗議攻擊', count: 3},
    { id: 'def_clean_fleet', name: '綠能環保車隊', type: 'def', img: 'cards/defense/clean_fleet.png', desc: '抵銷一次環保檢舉或地方抵制', count: 4 },
    { id: 'def_digital', name: '數位家庭防護', type: 'def', img: 'cards/defense/digital_home_protection.png', desc: '抵銷一次流言蜚語或黑道威脅', count: 3},

    { id: 'buff_green', name: '綠能補助', type: 'buff', img: 'cards/subsidy/subsidy_green_energy.png', desc: '立即獲得 2000G 補助款', count: 6 },
    { id: 'buff_smart', name: '智慧電網', type: 'buff', img: 'cards/subsidy/subsidy_smart_grid.png', desc: '每回合額外電力收益', count: 5 },
    { id: 'buff_heavy', name: '重機具進場', type: 'buff', img: 'cards/workshop/workshop_heavy_machinery.png', desc: '加速工程進度一回合', count: 4 },
    { id: 'buff_infra', name: '基礎建設基金', type: 'buff', img: 'cards/subsidy/subsidy_infrastructure.png', desc: '立即獲得 3000G', count: 3 },
    { id: 'buff_underground', name: '電纜地下化工程', type: 'buff', img: 'cards/workshop/workshop_underground.png', desc: '使電網免受颱風/豪雨的耐久度減損', count: 4 },
    { id: 'buff_energy_saving', name: '節能建築補助', type: 'buff', img: 'cards/subsidy/energy_saving_buildings.png', desc: '申請節能建築政策資金，獲得 2500G 補助', count: 4 }
];

const ATTACK_DEFENSE_MAP = window.ATTACK_DEFENSE_MAP = {
    'atk_rumor': ['def_boycott', 'def_youth', 'def_digital'],
    'atk_rumor_new': ['def_boycott', 'def_youth', 'def_digital'],
    'atk_protest': ['def_patrol', 'def_youth'],
    'atk_protest_new': ['def_patrol', 'def_youth', 'def_boycott'],
    'atk_gang': ['def_police', 'def_fire', 'def_digital'],
    'atk_fire': ['def_fire', 'def_police'],
    'pen_env': ['def_law', 'def_clean_fleet'],
    'pen_boycott': ['def_patrol', 'def_clean_fleet'],
    'atk_riot': ['def_police', 'def_fire', 'def_patrol'],
    'pen_antitrust': ['def_law']
};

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


window.getCardCost = function(cardProto) {
    if (!cardProto) return 3000;
    const count = cardProto.count || 5;
    if (count <= 2) return 6000;
    if (count === 3) return 5000;
    if (count === 4) return 4000;
    return 3000;
};
