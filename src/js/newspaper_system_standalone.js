(function () {
    if (window.NEWS_SYSTEM) return;

    const NEWSPAPER_ROOT = 'assets/newspaper/';

    const ARTICLES = {
        energy_storage_powers_prosperity: {
            image: `${NEWSPAPER_ROOT}energy_storage_powers_prosperity.png`,
            title: '儲能帶動繁榮',
            body: '村落透過儲能與售電獲利，居民收入與地方經濟同步成長。'
        },
        bumper_harvest_brings_joy: {
            image: `${NEWSPAPER_ROOT}bumper_harvest_brings_joy.png`,
            title: '豐收帶來喜悅',
            body: '風調雨順與地方合作讓農村迎來豐收，也提升社區整體信心。'
        },
        waste_incinerator_sparks_outrage: {
            image: `${NEWSPAPER_ROOT}waste_incinerator_sparks_outrage.png`,
            title: '焚化設施引發眾怒',
            body: '污染、異味與健康疑慮讓居民不滿升高，地方反彈迅速擴散。'
        },
        green_power_restores_hope: {
            image: `${NEWSPAPER_ROOT}green_power_restores_hope.png`,
            title: '綠電重建希望',
            body: '災後搶修與臨時供電系統到位，讓受災村落逐步恢復日常生活。'
        },
        clean_energy_benefits_community: {
            image: `${NEWSPAPER_ROOT}clean_energy_benefits_community.png`,
            title: '綠能回饋社區',
            body: '清潔能源與地方回饋方案帶來更好的生活品質與社區支持。'
        },
        renewable_future_announcement: {
            image: `${NEWSPAPER_ROOT}renewable_future_announcement.png`,
            title: '再生能源計畫宣布',
            body: '新一波太陽能與風電計畫公開，地方對未來充滿期待與討論。'
        },
        green_power_brings_prosperity: {
            image: `${NEWSPAPER_ROOT}green_power_brings_prosperity.png`,
            title: '綠電推動繁榮',
            body: '建設、就業與公共投資同步成長，地方逐步看見綠能紅利。'
        },
        battery_facility_health_concerns: {
            image: `${NEWSPAPER_ROOT}battery_facility_health_concerns.png`,
            title: '儲能設施健康疑慮',
            body: '噪音、熱感與不適通報升高，居民要求進一步檢測與說明。'
        },
        energy_storage_boosts_village_income: {
            image: `${NEWSPAPER_ROOT}energy_storage_boosts_village_income.png`,
            title: '儲能提升村落收入',
            body: '社區儲能與屋頂光電讓居民開始分享售電收益，地方財政轉佳。'
        },
        green_power_project_under_fire: {
            image: `${NEWSPAPER_ROOT}green_power_project_under_fire.png`,
            title: '綠電計畫遭受抨擊',
            body: '地方反對聲浪升高，開發案在景觀、噪音與信任上面臨考驗。'
        },
        storage_facility_hum_and_health_concerns: {
            image: `${NEWSPAPER_ROOT}storage_facility_hum_and_health_concerns.png`,
            title: '低頻嗡鳴與健康爭議',
            body: '儲能基地周邊的嗡鳴聲引發居民討論，專家與官方介入調查。'
        },
        typhoon_devastates_village: {
            image: `${NEWSPAPER_ROOT}typhoon_devastates_village.png`,
            title: '颱風重創村落',
            body: '豪雨、強風與淹水衝擊聚落與基礎設施，救援與修復全面展開。'
        },
        cat_rescue: {
            image: `${NEWSPAPER_ROOT}cat_rescue.png`,
            title: '綠電公司員工愛心救貓',
            body: '本月風平浪靜，綠能公司員工在巡檢設備途中，順利救下受困高處的流浪貓，居民大讚溫馨。'
        }
    };

    const state = {
        active: false,
        queue: [],
        showing: false,
        originalAlert: null,
        originalResolveTurn: null,
        originalSetWeatherOverlay: null,
        lastWeather: null,
        lastTurnCount: null,
        lastArticleKey: null,
        pollTimer: null
    };

    function ensureStyles() {
        if (document.getElementById('news-system-style')) return;
        const style = document.createElement('style');
        style.id = 'news-system-style';
        style.textContent = `
            #news-overlay {
                position: fixed;
                inset: 0;
                background: rgba(0,0,0,0.75);
                z-index: 6000;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 2vw;
                box-sizing: border-box;
            }
            #news-modal {
                width: min(95vw, 52rem);
                height: 85vh;
                background: #f5f1e8;
                border: 0.35rem solid #111;
                box-shadow: 0 1rem 3rem rgba(0,0,0,0.45);
                color: #111;
                font-family: "Noto Serif TC", Georgia, serif;
                overflow-y: auto;
                padding: 2.5rem;
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                align-items: center;
            }
            #news-image {
                width: 100%;
                max-width: 100%;
                height: auto;
                object-fit: contain;
                background: #f5f1e8;
                border: 0.25rem solid #111;
                display: block;
                margin-bottom: 1.5rem;
            }
            #news-modal-text-content {
                width: 100%;
                border-top: 0.2rem dashed #111;
                padding-top: 1.5rem;
                display: flex;
                flex-direction: column;
                gap: 1rem;
            }
            #news-kicker {
                font-size: 1.1rem;
                letter-spacing: 0.08em;
                font-weight: 700;
                color: #444;
                border-bottom: 1px solid #111;
                padding-bottom: 0.25rem;
                width: fit-content;
            }
            #news-title {
                font-size: clamp(1.6rem, 2.4vw, 2.6rem);
                line-height: 1.1;
                font-weight: 800;
                margin: 0;
            }
            #news-meta {
                font-size: 0.9rem;
                color: #555;
            }
            #news-body {
                font-size: 1.1rem;
                line-height: 1.7;
                color: #222;
                white-space: pre-wrap;
            }
            .news-btn {
                border: 0.2rem solid #111;
                background: #fff8d6;
                color: #111;
                font-weight: 700;
                padding: 0.55rem 1.2rem;
                cursor: pointer;
            }
            .news-btn:hover { background: #ffe16b; }
            .news-close-btn-top-left {
                position: fixed;
                top: 2rem;
                left: 2rem;
                background: #ff3333;
                color: #fff;
                border: 0.25rem solid #111;
                font-size: 1.1rem;
                font-weight: bold;
                padding: 0.6rem 1.2rem;
                cursor: pointer;
                z-index: 7000;
                box-shadow: 0 0.5rem 1.5rem rgba(0,0,0,0.5);
                font-family: "Noto Serif TC", sans-serif;
                display: flex;
                align-items: center;
                gap: 0.5rem;
                border-radius: 4px;
                transition: all 0.2s;
            }
            .news-close-btn-top-left:hover {
                background: #ff6666;
                transform: scale(1.05);
            }
            @media (max-width: 900px) {
                #news-modal {
                    padding: 1.2rem;
                }
                .news-close-btn-top-left {
                    position: absolute;
                    top: 1rem;
                    left: 1rem;
                    font-size: 0.9rem;
                    padding: 0.4rem 0.8rem;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function ensureOverlay() {
        if (document.getElementById('news-overlay')) return;
        const overlay = document.createElement('div');
        overlay.id = 'news-overlay';
        overlay.innerHTML = `
            <button class="news-close-btn-top-left" id="news-top-close-btn">❌ 關閉報導</button>
            <div id="news-modal">
                <img id="news-image" alt="newspaper report">
                <div id="news-modal-text-content">
                    <div id="news-kicker">特別報導 · 綠電日報</div>
                    <h2 id="news-title">系統報導</h2>
                    <div id="news-meta"></div>
                    <div id="news-body"></div>
                    <div id="news-actions" style="margin-top: 1.5rem; text-align: right;">
                        <button class="news-btn" id="news-close-btn">關閉報導</button>
                    </div>
                </div>
            </div>
        `;
        overlay.addEventListener('click', (event) => {
            if (event.target.id === 'news-overlay') hide();
        });
        document.body.appendChild(overlay);
        document.getElementById('news-close-btn').addEventListener('click', hide);
        document.getElementById('news-top-close-btn').addEventListener('click', hide);
    }

    function getGameMeta() {
        const STATE = window.STATE || {};
        return {
            turnCount: STATE.turnCount ?? 0,
            year: STATE.year ?? 1,
            month: STATE.month ?? 1,
            week: STATE.week ?? 1,
            weather: STATE.weather ?? 'sun',
            player: STATE.players?.[STATE.currentPlayerIndex] || null
        };
    }

    function weatherLabel(weather) {
        const map = {
            sun: '晴朗',
            cloudy: '多雲',
            rain: '降雨',
            heavy_rain: '豪雨',
            typhoon: '颱風',
            storm: '暴風雨',
            monsoon_ne: '東北季風',
            monsoon_sw: '西南季風'
        };
        return map[weather] || weather || '一般';
    }

    function buildMetaText(extra) {
        const meta = getGameMeta();
        const bits = [
            `第 ${meta.turnCount} 回合`,
            `第 ${meta.year} 年 ${meta.month} 月 / 第 ${meta.week} 週`,
            `天氣：${weatherLabel(meta.weather)}`
        ];
        if (meta.player?.company?.name) bits.push(`主角：${meta.player.company.name}`);
        if (extra) bits.push(extra);
        return bits.join('　·　');
    }

    function inferArticleKey(message) {
        const text = String(message || '').toLowerCase();
        if (/颱風|typhoon|淹水|暴風/.test(message)) return 'typhoon_devastates_village';
        if (/地震|quake|搶修|restore|重建/.test(message)) return 'green_power_restores_hope';
        if (/焚化|incinerator|污染|異味|臭味|outrage/.test(message)) return 'waste_incinerator_sparks_outrage';
        if (/低頻|嗡鳴|hum|battery facility|health concerns/.test(text)) return 'storage_facility_hum_and_health_concerns';
        if (/儲能|storage|battery/.test(text) && /收益|收入|prosper|revenue|income/.test(text)) return 'energy_storage_boosts_village_income';
        if (/儲能|storage|battery/.test(text)) return 'energy_storage_powers_prosperity';
        if (/抗議|protest|反對|under fire|hearing/.test(text)) return 'green_power_project_under_fire';
        if (/公告|宣布|announcement|solar farm|wind project/.test(text)) return 'renewable_future_announcement';
        if (/社區|community|回饋|benefit/.test(text)) return 'clean_energy_benefits_community';
        if (/繁榮|prosperity|clean energy, stronger community/.test(text)) return 'green_power_brings_prosperity';
        if (/豐收|harvest/.test(text)) return 'bumper_harvest_brings_joy';
        return 'green_power_brings_prosperity';
    }

    function queueArticle(key, override = {}) {
        const base = ARTICLES[key] || ARTICLES.green_power_brings_prosperity;
        state.queue.push({
            key,
            title: override.title || base.title,
            body: override.body || base.body,
            image: override.image || base.image,
            meta: override.meta || buildMetaText(),
            kicker: override.kicker || '特別報導 · 綠電日報'
        });
        maybeShowNext();
    }

    function maybeShowNext() {
        if (!state.active || state.showing || state.queue.length === 0) return;
        const article = state.queue.shift();
        state.lastArticleKey = article.key;
        show(article);
    }

    function show(article) {
        ensureStyles();
        ensureOverlay();
        const overlay = document.getElementById('news-overlay');
        document.getElementById('news-kicker').innerText = article.kicker;
        document.getElementById('news-title').innerText = article.title;
        document.getElementById('news-meta').innerText = article.meta;
        document.getElementById('news-body').innerText = article.body;
        const image = document.getElementById('news-image');
        image.onerror = () => {
            image.style.display = 'none';
        };
        image.style.display = 'block';
        image.src = article.image;
        overlay.style.display = 'flex';
        state.showing = true;
    }

    function hide() {
        const overlay = document.getElementById('news-overlay');
        if (overlay) overlay.style.display = 'none';
        state.showing = false;

        const hasNext = state.queue.length > 0;
        if (!hasNext) {
            if (typeof window.NEWS_SYSTEM.onClose === 'function') {
                const cb = window.NEWS_SYSTEM.onClose;
                window.NEWS_SYSTEM.onClose = null;
                cb();
            }
        }

        setTimeout(maybeShowNext, 50);
    }

    function publishFromMessage(message, extra = {}) {
        const key = inferArticleKey(message);
        queueArticle(key, {
            body: String(message || extra.body || ''),
            meta: buildMetaText(extra.meta)
        });
    }

    function start() {
        ensureStyles();
        ensureOverlay();
        state.active = true;
        // Integrated monthly reporting mode doesn't need global alert hooks
    }

    function stop() {
        state.active = false;
        state.queue = [];
        hide();
    }

    function publish(articleKeyOrMessage, body) {
        if (ARTICLES[articleKeyOrMessage]) {
            queueArticle(articleKeyOrMessage, body || {});
        } else {
            publishFromMessage(articleKeyOrMessage, { body });
        }
    }

    function showMonthlyReport() {
        const events = window.STATE.monthlyEvents || [];
        // Clear for next month
        window.STATE.monthlyEvents = [];

        // Strategy detection
        let maxSolarPlayer = null;
        let maxSolarCount = -1;
        let maxWindPlayer = null;
        let maxWindCount = -1;
        let maxDarkPlayer = null;
        let maxDarkPoints = -1;
        let maxMoneyPlayer = null;
        let maxMoneyVal = -1;

        window.STATE.players.forEach(p => {
            const solarCount = (p.buildings || []).filter(b => b.type === 'solar_horiz' || b.type === 'solar_vert').length;
            const windCount = (p.buildings || []).filter(b => b.type === 'wind_onshore' || b.type === 'wind_offshore').length;

            if (solarCount > maxSolarCount) {
                maxSolarCount = solarCount;
                maxSolarPlayer = p;
            }
            if (windCount > maxWindCount) {
                maxWindCount = windCount;
                maxWindPlayer = p;
            }
            if ((p.darknessPoints || 0) > maxDarkPoints) {
                maxDarkPoints = p.darknessPoints || 0;
                maxDarkPlayer = p;
            }
            if (p.money > maxMoneyVal) {
                maxMoneyVal = p.money;
                maxMoneyPlayer = p;
            }
        });

        let key = 'cat_rescue';
        let title = '綠能公司巡檢愛心救貓 溫馨傳遍地方';
        let body = '本月風平浪靜，無任何重大糾紛或天災。綠電大廠工程團隊在巡檢設備途中，順利救下一隻受困於高壓電線桿上的流浪貓。村民大讚溫馨，表示這展現了企業社會責任的溫暖一面。';

        if (events.length > 0) {
            // Check priorities
            const hasTyphoon = events.some(e => e.id === 'evt_typhoon');
            const hasQuake = events.some(e => e.id === 'evt_quake');
            const hasIncinerator = events.some(e => e.id === 'incinerator') || events.some(e => e.id === 'atk_fire') || events.some(e => e.id === 'pen_env');
            const hasProtest = events.some(e => ['atk_protest', 'atk_protest_new', 'atk_gang', 'atk_riot', 'pen_boycott', 'evt_nimby'].includes(e.id));
            const hasRumorAtk = events.some(e => e.id === 'atk_rumor');
            const hasRumorNew = events.some(e => e.id === 'atk_rumor_new' || e.id === 'pen_antitrust');
            const hasSmart = events.some(e => ['buff_smart', 'buff_energy_saving'].includes(e.id));
            const hasSubstation = events.some(e => e.id === 'substation');
            const hasPR = events.some(e => ['pr_local_jobs', 'pr_school_fund', 'pr_medical_subsidy', 'pr_tower_safety', 'pr_free_appliance', 'pr_offshore_fishery', 'pr_solar_farm', 'pr_community_meeting', 'pr_greening', 'evt_care'].includes(e.id));
            const hasNewGeneration = events.some(e => ['wind_onshore', 'wind_offshore', 'solar_horiz', 'solar_vert'].includes(e.id));
            const hasBuff = events.some(e => ['buff_green', 'buff_infra', 'buff_heavy', 'buff_underground'].includes(e.id)) || events.some(e => ['pole', 'tower'].includes(e.id));
            const hasBumper = events.some(e => ['evt_sun', 'evt_wind', 'evt_hero', 'evt_carbon'].includes(e.id));

            if (hasTyphoon) {
                key = 'typhoon_devastates_village';
                title = '天災突襲：強颱夾豪雨重創中南部地區';
                body = '本月強烈颱風夾帶驚人雨量橫掃中南部，造成電網大範圍受損與發電設施停擺。各家綠能大廠正全力搶修設備以恢復供電。';
            } else if (hasQuake) {
                key = 'green_power_restores_hope';
                title = '震災重創基礎設施 綠電搶修重建希望';
                body = '強烈地震突襲，導致多個變電所與總部結構受損。各大公司工程團隊已連夜出動進行維護，力求在最短時間內恢復正常電網運作。';
            } else if (hasIncinerator) {
                // Find if a player built an incinerator or got hit by atk_fire
                const incBuildEvent = events.find(e => e.id === 'incinerator');
                const fireEvent = events.find(e => e.id === 'atk_fire');
                const pName = incBuildEvent ? incBuildEvent.playerName : (fireEvent ? fireEvent.playerName : (maxSolarPlayer ? maxSolarPlayer.company.name : '綠能大廠'));

                key = 'waste_incinerator_sparks_outrage';
                title = `綠能爭議：垃圾焚化系統引發地方高度反彈`;
                body = `本月因【${pName}】興建垃圾焚化系統，在地方引發軒然大波。周邊村民抗議潛在空氣污染與環境危害，部分激進人士甚至發動人為攻擊與縱火破壞，信譽面臨嚴峻挑戰。`;
            } else if (hasProtest) {
                key = 'green_power_project_under_fire';
                title = '地方抗爭：反對綠電計畫聲浪高漲';
                body = '本月因地方居民發動大規模環保抗爭、土地爭議或工程抵制，多處工地施工進度嚴重受阻，開發案在噪音與景觀上面臨考驗。';
            } else if (hasRumorNew || hasRumorAtk) {
                key = 'storage_facility_hum_and_health_concerns';
                title = '輿論危機：嗡鳴聲與健康疑慮';
                body = '本月因對手散播流言，引發周邊居民對儲能設施低頻嗡鳴與電磁波健康危害的質疑，地方信任度大跌，企業急需召開公聽會澄清。';
            } else if (hasSmart) {
                key = 'energy_storage_boosts_village_income';
                title = '科技升級：儲能提升村落收入';
                body = '社區成功引進微電網智慧儲能與屋頂光電，居民透過售電共享能源轉型收益，大幅提升社區總體信心與地方財政。';
            } else if (hasSubstation) {
                key = 'energy_storage_powers_prosperity';
                title = '智慧變電基礎設施完工 帶動地方繁榮';
                body = '本月智慧型變電所順利併網發電，不僅大幅提升輸電品質與電網韌性，亦帶動周邊城鄉的用電與發電繁榮。';
            } else if (hasPR) {
                key = 'clean_energy_benefits_community';
                title = '地方回饋：綠能深入社區共享利多';
                body = '本月各大綠電公司召開多場社區說明會並推動社區綠化與就業回饋，透過誠意溝通成功獲得多數村民的支持。';
            } else if (hasNewGeneration) {
                key = 'renewable_future_announcement';
                title = '再生能源擴建計畫宣布 開發大步推動';
                body = '新一波大型陸域風力、海上風能與太陽光電興建計畫正式啟動。隨著重機具進場，綠電產能預計將在未來大幅攀升。';
            } else if (hasBuff) {
                key = 'green_power_brings_prosperity';
                title = '產業利多：綠能開發穩步前行';
                body = '本月各家公司積極申請政府節能補助與基礎建設基金，重機具大舉進場，綠能產業未來前景一片看好。';
            } else if (hasBumper) {
                key = 'bumper_harvest_brings_joy';
                title = '豐收帶來喜悅';
                body = '風調雨順與地方合作讓農村迎來豐收，也提升社區整體信心。';
            } else {
                key = 'green_power_brings_prosperity';
                title = '產業利多：綠能開發穩步前行';
                body = '本月各家公司積極申請政府節能補助與基礎建設基金，重機具大舉進場，綠能產業未來前景一片看好。';
            }
        }

        // Add details of what happened in the body
        let detailText = "\n\n【本月紀事】";
        if (events.length > 0) {
            events.forEach(e => {
                if (e.type === 'card') {
                    const card = window.ACTION_CARDS.find(c => c.id === e.id);
                    if (card) {
                        detailText += `\n- 【${e.playerName}】打出了【${card.name}】卡牌。`;
                    }
                } else if (e.type === 'build') {
                    let msg = e.id === 'substation' ? '變電所' :
                              e.id === 'pole' ? '電線桿' :
                              e.id === 'tower' ? '高壓電塔' :
                              e.id === 'wind_onshore' ? '陸域風電' :
                              e.id === 'wind_offshore' ? '離岸風電' :
                              e.id === 'incinerator' ? '垃圾焚化系統' :
                              e.id === 'solar_horiz' ? '光電系統(橫向)' :
                              e.id === 'solar_vert' ? '光電系統(直向)' : e.id;
                    detailText += `\n- 【${e.playerName}】開始興建了【${msg}】。`;
                } else if (e.type === 'disaster') {
                    const evt = window.EVENT_CARDS.find(c => c.id === e.id);
                    if (evt) {
                        detailText += `\n- 系統抽出了【${evt.name}】每週事件。`;
                    }
                }
            });
        } else {
            detailText += "\n- 本月無重大事件發生，一切平安。";
        }
        body += detailText;

        // Publish
        queueArticle(key, {
            title: title,
            body: body,
            kicker: '月度結算報告 · 綠能日報',
            meta: buildMetaText('月度特別報導')
        });
    }

    window.NEWS_SYSTEM = {
        start,
        stop,
        hide,
        publish,
        publishFromMessage,
        inferArticleKey,
        articles: ARTICLES,
        state,
        showMonthlyReport
    };

    window.startNewspaperSystem = start;

    // Automatically start the newspaper system when the page loads
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
