// Developed by 唐宇新 (Tang Yu-hsin) x GitHub Codex x Google DeepMind Antigravity
const LOBBY_SYSTEM = window.LOBBY_SYSTEM = {
    containerId: 'lobby-container',
    options: {
        title: '16-bit 台灣綠能生存戰',
        bgImage: 'assets/backgrounds/start-screen.png',
        maxPlayers: 6,
        companies: [
            { id: 'red', name: '達德紅能' },
            { id: 'blue', name: '沃旭藍能' },
            { id: 'green', name: '海龍綠能' },
            { id: 'purple', name: '雲豹風電' },
            { id: 'orange', name: '星穗光電' },
            { id: 'yellow', name: '曙光能源' }
        ],
        onStart: function(configs) { console.log(configs); }
    },

    create: function(parentElement, customOptions) {
        console.log("🎮 台灣綠能生存戰 | Joint-Developed by 唐宇新 (Tang Yu-hsin) × Codex × Google DeepMind Antigravity");
        if (customOptions) {
            Object.assign(this.options, customOptions);
        }

        const container = document.createElement('div');
        container.id = this.containerId;
        container.style.backgroundImage = `url('${this.options.bgImage}')`;

        container.innerHTML = `
            <h1 class="game-title">${this.options.title}</h1>
            <div class="lobby-panel">
                <div class="lobby-header">
                    <label>玩家人數：</label>
                    <select id="player-count-select" style="margin-right: 2vw;">
                        ${Array.from({length: this.options.maxPlayers - 1}, (_, i) => i + 2).map(n => `<option value="${n}">${n} 人</option>`).join('')}
                    </select>

                    <label>遊戲年限：</label>
                    <select id="game-years-select" style="margin-right: 2vw;">
                        <option value="3">3 年</option>
                        <option value="5" selected>5 年</option>
                        <option value="10">10 年</option>
                    </select>

                    <label title="若資金歸零則宣告破產淘汰">倒閉條件：</label>
                    <input type="checkbox" id="game-bankruptcy-check" checked>
                </div>
                <div id="player-rows-container"></div>
                <button id="btn-start-game">開始遊戲</button>
                <button id="btn-open-credits">📜 致謝與開發團隊 (Credits)</button>
            </div>
        `;

        parentElement.appendChild(container);

        if (!document.getElementById('lobby-styles')) {
            const link = document.createElement('link');
            link.id = 'lobby-styles';
            link.rel = 'stylesheet';
            link.href = 'src/lobby/lobby.css?v=6';
            document.head.appendChild(link);
        }

        this.bindEvents();
        this.renderPlayerRows(2);
    },

    bindEvents: function() {
        const select = document.getElementById('player-count-select');
        select.addEventListener('change', (e) => {
            this.renderPlayerRows(parseInt(e.target.value));
        });

        const btnStart = document.getElementById('btn-start-game');
        btnStart.addEventListener('click', () => {
            this.startGame();
        });

        const btnCredits = document.getElementById('btn-open-credits');
        if (btnCredits) {
            btnCredits.addEventListener('click', () => {
                this.showCreditsModal();
            });
        }
    },

    renderPlayerRows: function(count) {
        const container = document.getElementById('player-rows-container');
        container.innerHTML = '';

        for (let i = 1; i <= count; i++) {
            const row = document.createElement('div');
            row.className = 'player-row';

            const label = document.createElement('span');
            label.innerText = `玩家 ${i} :`;
            row.appendChild(label);

            const typeSelect = document.createElement('select');
            typeSelect.className = 'select-type';
            typeSelect.innerHTML = `
                <option value="human">人類 (Human)</option>
                <option value="ai">電腦 (AI)</option>
            `;
            if (i > 1) typeSelect.value = 'ai';
            row.appendChild(typeSelect);

            const compSelect = document.createElement('select');
            compSelect.className = 'select-company';
            let optionsHTML = '';
            this.options.companies.forEach((comp, idx) => {
                optionsHTML += `<option value="${comp.id}" ${idx === (i-1) % this.options.companies.length ? 'selected' : ''}>${comp.name}</option>`;
            });
            compSelect.innerHTML = optionsHTML;
            row.appendChild(compSelect);

            container.appendChild(row);
        }
    },

    startGame: function() {
        const rows = document.querySelectorAll('.player-row');
        const configs = [];
        const usedCompanies = new Set();

        const settings = {
            maxYears: parseInt(document.getElementById('game-years-select').value),
            bankruptcyEnabled: document.getElementById('game-bankruptcy-check').checked
        };

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const typeVal = row.querySelector('.select-type').value;
            const compVal = row.querySelector('.select-company').value;

            if (usedCompanies.has(compVal)) {
                alert(`錯誤：有兩位以上的玩家選擇了相同公司！`);
                return;
            }
            usedCompanies.add(compVal);

            configs.push({
                isAI: typeVal === 'ai',
                companyId: compVal
            });
        }

        const screen = document.getElementById(this.containerId);
        screen.style.opacity = '0';
        setTimeout(() => {
            screen.remove();
            if (typeof this.options.onStart === 'function') {
                this.options.onStart(configs, settings);
            }
        }, 1000);
    },

    showCreditsModal: function() {
        const overlay = document.createElement('div');
        overlay.id = 'credits-overlay';

        overlay.innerHTML = `
            <div class="credits-modal">
                <h2 class="credits-title">🏆 《台灣綠能生存戰》開發團隊與致謝名單</h2>
                <div class="credits-subtitle">三方共同開發：唐宇新 (Tang Yu-hsin) × GitHub Codex × Google Antigravity</div>

                <div class="credits-section-title">💖 臉書訂閱支持者名單 (Facebook VIP Supporters)</div>
                <div class="supporters-grid">
                    <div class="supporter-item">1. 潘慧君</div>
                    <div class="supporter-item">2. 林慶泓</div>
                    <div class="supporter-item">3. Bobo Chen</div>
                    <div class="supporter-item">4. Tsai Kurt</div>
                    <div class="supporter-item">5. Chungwei Hsieh</div>
                    <div class="supporter-item">6. 許士彥</div>
                    <div class="supporter-item">7. 林以泓</div>
                    <div class="supporter-item">8. 黃安志</div>
                    <div class="supporter-item">9. 孔祥宇</div>
                    <div class="supporter-item">10. 陳民峰</div>
                    <div class="supporter-item">11. 陳小葉</div>
                    <div class="supporter-item">12. 蔡昌樺</div>
                    <div class="supporter-item">13. 陳慶源</div>
                    <div class="supporter-item">14. 傅欽杰</div>
                    <div class="supporter-item">15. Ian Chen</div>
                </div>

                <div class="credits-section-title">📝 感謝詞 (Acknowledgements)</div>
                <div class="thankyou-box">
                    <div class="thankyou-lang">
                        <div class="thankyou-lang-title">繁體中文 (Traditional Chinese)</div>
                        <div>感謝所有在開發歷程中給予我們支持的臉書訂閱者！這款遊戲是由唐宇新、Codex 與 Google Antigravity 團隊攜手打造的 16-bit 台灣綠能生存戰。沒有你們的熱情與回饋，就沒有這款寓教於樂的綠能模擬遊戲。讓我們一起為永續台灣與綠能教育努力！</div>
                    </div>
                    <div class="thankyou-lang" style="margin-top: 1vw;">
                        <div class="thankyou-lang-title">English</div>
                        <div>We would like to express our deepest gratitude to all our Facebook subscribers for your unwavering support throughout the development journey! This game, "16-bit Taiwan Green Energy Survival," was joint-developed by Tang Yu-hsin, Codex, and the Google Antigravity team. Without your enthusiasm and feedback, this educational green energy simulation game would not have been possible. Let's work together for a sustainable Taiwan and green energy education!</div>
                    </div>
                    <div class="thankyou-lang" style="margin-top: 1vw;">
                        <div class="thankyou-lang-title">日本語 (Japanese)</div>
                        <div>開発プロセスを支えてくださったすべてのFacebookサブスクライバーの皆様に、心より感謝申し上げます！このゲーム『16-bit 台湾グリーンエネルギー生存戦』は、唐宇新、Codex、そしてGoogle Antigravityチームの共同開発によって誕生しました。皆様の情熱とフィードバックがなければ、この教育的なエネルギーシミュレーションゲームの完成はあり得ませんでした。持続可能な台湾とグリーンエネルギー教育のために、共に歩んでいきましょう！</div>
                    </div>
                </div>

                <button class="credits-close-btn" id="btn-close-credits">關閉 (Close)</button>
            </div>
        `;

        document.body.appendChild(overlay);

        const closeBtn = overlay.querySelector('#btn-close-credits');
        closeBtn.addEventListener('click', () => {
            overlay.remove();
        });

        // Also close on overlay background click
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.remove();
            }
        });
    }
};
