const LOBBY_SYSTEM = window.LOBBY_SYSTEM = {
    containerId: 'lobby-container',
    options: {
        title: '16-bit 台灣綠電生存戰',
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
            </div>
        `;

        parentElement.appendChild(container);
        
        if (!document.getElementById('lobby-styles')) {
            const link = document.createElement('link');
            link.id = 'lobby-styles';
            link.rel = 'stylesheet';
            link.href = 'src/lobby/lobby.css?v=5';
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
    }
};
