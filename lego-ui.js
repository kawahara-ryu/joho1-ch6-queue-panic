/**
 * LEGO UI Components (lego-ui.js)
 * 再利用可能な純Vanilla教育UI部品集:
 *  1. LegoPasscodeBox  : Google Classroom 提出用あいことば＋ワンクリックコピー
 *  2. LegoToraModal    : タブ切替式の「📘 虎の巻（公式集）」モーダル
 *  3. LegoMiniExam     : 共通テスト実戦スピード小テスト（即時解説・長文提出なし）
 *  4. LegoReverseOrder : 出力指定から入力を逆算させる「客猫オーダーパズル」
 */

const LegoUI = {
    /**
     * 1. Google Classroom 提出用あいことばBOXをマウント
     */
    mountPasscodeBox(containerId, passcodeText, soundEngine = null) {
        const root = document.getElementById(containerId);
        if (!root) return;
        const valId = `${containerId}-val`;
        const toastId = `${containerId}-toast`;
        root.innerHTML = `
            <div class="lego-passcode-box">
                <div class="lego-passcode-head">📋 Google Classroomの解答に以下の「あいことば」を入力してください。</div>
                <div class="lego-passcode-row">
                    <span class="lego-passcode-val" id="${valId}"></span>
                    <button type="button" class="lego-btn-copy" id="${containerId}-btn">📋 合言葉をコピー</button>
                </div>
                <div class="lego-copy-toast" id="${toastId}"></div>
            </div>
        `;
        const valEl = document.getElementById(valId);
        const btnEl = document.getElementById(`${containerId}-btn`);
        const toastEl = document.getElementById(toastId);
        if (valEl) valEl.textContent = passcodeText;
        if (btnEl) {
            btnEl.addEventListener('click', () => {
                if (soundEngine) soundEngine.playSuccess();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(passcodeText).catch(() => {});
                }
                if (toastEl) {
                    toastEl.textContent = 'コピーしたニャ！Classroomに貼り付けて提出して、早く寝るニャ！';
                }
            });
        }
    },

    /**
     * 2. タブ切替式「📘 虎の巻」モーダル制御オブジェクトを生成
     * tabs = [{ label: '1. 基本', html: '<p>...</p>' }, ...]
     */
    createToraModal({ modalId, title, tabs, soundEngine = null }) {
        let backdrop = document.getElementById(modalId);
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = modalId;
            backdrop.className = 'lego-modal-backdrop';
            document.body.appendChild(backdrop);
        }
        backdrop.innerHTML = `
            <div class="lego-modal-window" role="dialog" aria-modal="true">
                <div class="lego-modal-header">
                    <h3>${title}</h3>
                    <button type="button" class="lego-modal-close" data-close="1">✖</button>
                </div>
                <div class="lego-modal-tabs" id="${modalId}-tabs"></div>
                <div class="lego-modal-body" id="${modalId}-body"></div>
                <div class="lego-modal-footer">
                    <button type="button" class="lego-tab-btn" data-close="1">閉じる</button>
                </div>
            </div>
        `;

        const tabsWrap = document.getElementById(`${modalId}-tabs`);
        const bodyEl = document.getElementById(`${modalId}-body`);

        const selectTab = (idx) => {
            if (soundEngine) soundEngine.playClick();
            if (!tabsWrap || !bodyEl || !tabs[idx]) return;
            tabsWrap.querySelectorAll('.lego-tab-btn').forEach((b, i) => {
                b.classList.toggle('active', i === idx);
            });
            bodyEl.innerHTML = tabs[idx].html;
        };

        if (tabsWrap) {
            tabs.forEach((t, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'lego-tab-btn' + (idx === 0 ? ' active' : '');
                btn.textContent = t.label;
                btn.addEventListener('click', () => selectTab(idx));
                tabsWrap.appendChild(btn);
            });
        }

        const close = () => {
            if (soundEngine) soundEngine.playClick();
            backdrop.classList.remove('active');
        };
        const open = (tabIdx = 0) => {
            selectTab(tabIdx);
            backdrop.classList.add('active');
        };

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop || e.target.dataset.close === '1') close();
        });

        return { open, close, selectTab };
    },

    /**
     * 3. 共通テスト実戦スピード小テスト（即時正誤＋解説＋スタンプ／長文提出なし）
     * questions = [{ title, text, opts: [...], ans: 0, exp: '...' }]
     */
    createMiniExamModal({ modalId, title, questions, soundEngine = null }) {
        let backdrop = document.getElementById(modalId);
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = modalId;
            backdrop.className = 'lego-modal-backdrop';
            document.body.appendChild(backdrop);
        }

        const answers = {};
        const render = () => {
            const bodyEl = document.getElementById(`${modalId}-body`);
            if (!bodyEl) return;
            bodyEl.innerHTML = '';

            if (Object.keys(answers).length === questions.length) {
                const correctCount = questions.filter((q, idx) => answers[idx] === q.ans).length;
                const banner = document.createElement('div');
                banner.className = 'lego-exam-banner';
                banner.innerHTML = `
                    <div style="font-size:1.8rem;">🏆</div>
                    <div style="font-weight:900; color:#F59E0B; font-size:1.05rem;">
                        実戦特訓クリア：${correctCount} / ${questions.length} 問正解！
                    </div>
                    <div style="font-size:0.86rem; margin-top:4px;">
                        ${correctCount === questions.length
                            ? '全問満点ニャ…合格証もらったし今日は定時退勤して寝るニャ…'
                            : '間違えた問題の解説をチェックして、もう1回ラボで実験してみるニャ！'}
                    </div>
                `;
                bodyEl.appendChild(banner);
            }

            questions.forEach((q, qIdx) => {
                const box = document.createElement('div');
                box.className = 'lego-exam-q';
                const chosen = answers[qIdx];
                const answered = chosen !== undefined;
                box.innerHTML = `
                    <div class="lego-exam-q-title">📝 ${q.title}</div>
                    <div class="lego-exam-q-text">${q.text}</div>
                    <div class="lego-exam-opts" data-q="${qIdx}"></div>
                    <div class="lego-exam-exp" style="display:${answered ? 'block' : 'none'};">
                        ${answered ? (chosen === q.ans ? '✅ <strong>正解ニャ！</strong><br>' : '❌ <strong>不正解ニャ！</strong><br>') + q.exp : ''}
                    </div>
                `;
                const optsWrap = box.querySelector('.lego-exam-opts');
                q.opts.forEach((optText, oIdx) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'lego-exam-opt';
                    btn.textContent = `${oIdx + 1}. ${optText}`;
                    if (answered) {
                        btn.disabled = true;
                        if (oIdx === q.ans) btn.classList.add('correct');
                        else if (oIdx === chosen) btn.classList.add('wrong');
                    } else {
                        btn.addEventListener('click', () => {
                            answers[qIdx] = oIdx;
                            if (soundEngine) {
                                if (oIdx === q.ans) soundEngine.playSuccess();
                                else soundEngine.playHarisen();
                            }
                            render();
                        });
                    }
                    optsWrap.appendChild(btn);
                });
                bodyEl.appendChild(box);
            });
        };

        backdrop.innerHTML = `
            <div class="lego-modal-window" role="dialog" aria-modal="true">
                <div class="lego-modal-header">
                    <h3>${title}</h3>
                    <button type="button" class="lego-modal-close" data-close="1">✖</button>
                </div>
                <div class="lego-modal-body" id="${modalId}-body"></div>
                <div class="lego-modal-footer">
                    <button type="button" class="lego-tab-btn" data-close="1">閉じる</button>
                </div>
            </div>
        `;

        const close = () => {
            if (soundEngine) soundEngine.playClick();
            backdrop.classList.remove('active');
        };
        const open = () => {
            if (soundEngine) soundEngine.playClick();
            render();
            backdrop.classList.add('active');
        };
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop || e.target.dataset.close === '1') close();
        });

        return { open, close };
    },

    /**
     * 4. 逆引きオーダーパズル（出力指定から入力を逆算させる汎用コントローラ）
     * orders = [{ prompt: '...', targetLabel: '...', hint: '...', check: () => bool }]
     */
    mountReverseOrder({ containerId, orders, soundEngine = null, onAllClear = null }) {
        const root = document.getElementById(containerId);
        if (!root || !orders || !orders.length) return;
        let idx = 0;
        let cleared = 0;

        const render = (feedback = '', isOk = true) => {
            const cur = orders[idx];
            const finished = cleared >= orders.length;
            root.innerHTML = `
                <div class="lego-order-card">
                    <div class="lego-order-head">
                        <span>🎯 逆引きオーダー！共通テスト実践パズル</span>
                        <span>達成: ${cleared} / ${orders.length}</span>
                    </div>
                    <div style="font-size:0.9rem; margin-bottom:10px;">
                        🐱 <strong>客猫の注文：</strong>${finished ? '全オーダー制覇ニャ！天才シェフ認定ニャ！' : cur.prompt}
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between;">
                        <span style="font-family:var(--lego-font-mono); font-weight:800; color:var(--lego-gold);">
                            ${finished ? '🏆 ALL CLEAR' : '目標：' + cur.targetLabel}
                        </span>
                        ${finished ? '' : '<button type="button" class="lego-btn-copy" id="' + containerId + '-submit">🛎️ この設定で提供するニャ！</button>'}
                    </div>
                    <div class="lego-order-msg ${isOk ? 'ok' : 'ng'}">${feedback}</div>
                </div>
            `;
            const btn = document.getElementById(`${containerId}-submit`);
            if (btn) {
                btn.addEventListener('click', () => {
                    if (cur.check()) {
                        if (soundEngine) soundEngine.playSuccess();
                        cleared++;
                        if (cleared >= orders.length) {
                            render('🎉 全オーダー完全制覇ニャ！逆算思考マスターだニャ！', true);
                            if (onAllClear) onAllClear();
                        } else {
                            idx = (idx + 1) % orders.length;
                            render('🌟 完璧ニャ！次の客猫の注文いくニャ！', true);
                        }
                    } else {
                        if (soundEngine) soundEngine.playHarisen();
                        render(`❌ 条件が違うニャ！ヒント：${cur.hint}`, false);
                    }
                });
            }
        };

        render();
    }
};

window.LegoUI = LegoUI;

