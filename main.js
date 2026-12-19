/* ============================================================================
   ねこコンビニ 行列パニック (main.js)
   情報I 第6章：乱数・累積確率・待ち行列・ガントチャート・並列vsフォーク実計算・定期試験ドリル・昇進試験
   ============================================================================ */

(() => {
    'use strict';

    const $id = (id) => document.getElementById(id);
    const setText = (id, text) => { const el = $id(id); if (el) el.textContent = text; };
    const setHtml = (id, html) => { const el = $id(id); if (el) el.innerHTML = html; };

    function showFeedback(id, html, isOk) {
        const el = $id(id);
        if (!el) return;
        el.innerHTML = html;
        el.className = `feedback-box show ${isOk ? 'ok' : 'ng'}`;
    }

    function hideFeedback(id) {
        const el = $id(id);
        if (!el) return;
        el.className = 'feedback-box';
        el.innerHTML = '';
    }

    /* ===== 選択肢シャッフル ＆ 昇進試験・均等分散バランス配置 ===== */
    function shuffleArray(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function buildBalancedSlots(count, optionCount = 4) {
        const slots = [];
        const fullSets = Math.floor(count / optionCount);
        const rem = count % optionCount;
        for (let s = 0; s < fullSets; s++) {
            for (let k = 0; k < optionCount; k++) slots.push(k);
        }
        if (rem > 0) {
            const extra = shuffleArray(Array.from({ length: optionCount }, (_, k) => k)).slice(0, rem);
            slots.push(...extra);
        }
        return shuffleArray(slots);
    }

    function buildBalancedExamOptions(q, targetSlot) {
        const correctText = q.opts[q.ans];
        const distractors = shuffleArray(q.opts.filter((_, idx) => idx !== q.ans));
        const ordered = distractors.slice();
        ordered.splice(targetSlot, 0, correctText);
        return { ordered, ansIdx: targetSlot };
    }

    /* ===== Web Audio エンジン（BGM初期OFF / SE初期ON / オリジナルポップシンセ） ===== */
    class MartAudio {
        constructor() {
            this.ctx = null;
            this.bgmEnabled = false; // デフォルトOFF厳守
            this.seEnabled = true;
            this.bgmTimer = null;
            this.step = 0;
        }

        ensureCtx() {
            if (!this.ctx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (Ctx) this.ctx = new Ctx();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        }

        tone(freq, dur = 0.11, type = 'triangle', gainVal = 0.13, delay = 0) {
            if (!this.seEnabled) return;
            const ctx = this.ensureCtx();
            if (!ctx) return;
            try {
                const t = ctx.currentTime + delay;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(gainVal, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + dur);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + dur);
            } catch (e) {}
        }

        bgmNote(freq, dur, type, gainVal) {
            if (!this.bgmEnabled) return;
            const ctx = this.ensureCtx();
            if (!ctx) return;
            try {
                const t = ctx.currentTime;
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(gainVal, t);
                g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + dur);
            } catch (e) {}
        }

        toggleBgm(btn) {
            this.bgmEnabled = !this.bgmEnabled;
            if (btn) {
                btn.textContent = this.bgmEnabled ? '🎵 BGM: ON' : '🎵 BGM: OFF';
                btn.classList.toggle('is-on', this.bgmEnabled);
                btn.setAttribute('aria-pressed', String(this.bgmEnabled));
            }
            if (this.bgmEnabled) {
                this.ensureCtx();
                this.startBgmLoop();
            } else {
                this.stopBgmLoop();
            }
        }

        toggleSe(btn) {
            this.seEnabled = !this.seEnabled;
            if (btn) {
                btn.textContent = this.seEnabled ? '🔊 SE: ON' : '🔇 SE: OFF';
                btn.classList.toggle('is-on', this.seEnabled);
                btn.setAttribute('aria-pressed', String(this.seEnabled));
            }
            if (this.seEnabled) this.playScan();
        }

        startBgmLoop() {
            this.stopBgmLoop();
            // 商店街コンビニ風の軽快オリジナル・ポップループ（C -> Am -> F -> G）
            const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 0,
                            440.00, 523.25, 659.25, 523.25, 587.33, 493.88, 392.00, 0];
            const bass = [261.63, 261.63, 220.00, 220.00, 174.61, 174.61, 196.00, 196.00];
            this.bgmTimer = setInterval(() => {
                if (!this.bgmEnabled) return;
                const m = melody[this.step % melody.length];
                if (m > 0) this.bgmNote(m, 0.22, 'sine', 0.045);
                if (this.step % 2 === 0) {
                    const b = bass[Math.floor(this.step / 2) % bass.length];
                    this.bgmNote(b, 0.34, 'triangle', 0.055);
                }
                this.step++;
            }, 260);
        }

        stopBgmLoop() {
            if (this.bgmTimer) {
                clearInterval(this.bgmTimer);
                this.bgmTimer = null;
            }
        }

        playClick() { this.tone(640, 0.05, 'triangle', 0.12); }
        playScan() { this.tone(1680, 0.07, 'sine', 0.12); } // レジピッ音
        playChime() {
            // オリジナル入店チャイム（明るい4和音アルペジオ）
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.11, i * 0.08));
        }
        playSuccess() {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.13, 'triangle', 0.15, i * 0.06));
        }
        playWrong() {
            this.tone(210, 0.15, 'sawtooth', 0.15, 0);
            this.tone(160, 0.22, 'sawtooth', 0.15, 0.12);
        }
        playFanfare() {
            [
                { f: 523.25, t: 0.00, d: 0.13 },
                { f: 659.25, t: 0.12, d: 0.13 },
                { f: 783.99, t: 0.24, d: 0.13 },
                { f: 1046.5, t: 0.38, d: 0.42 }
            ].forEach(n => this.tone(n.f, n.d, 'triangle', 0.17, n.t));
        }
    }

    const audio = new MartAudio();

    /* ===== アプリ全体状態 ＆ CRTアーケードスコアHUD ===== */
    const state = {
        currentScreen: 'title',
        unlocked: { phase1: true, phase2: false, phase3: false, phase4: true, phase5: false },
        completed: { phase1: false, phase2: false, phase3: false, phase4: false, phase5: false },
        p1Intervals: [15, 30, 50],
        lastSdSummary: '並列より大幅に縮小',
        examPerfect: false,
        score: 0
    };

    function addCrtScore(pts, statusLabel = null) {
        state.score = Math.max(0, state.score + pts);
        const sStr = String(state.score).padStart(6, '0');
        setText('crt-score-val', sStr);
        setText('clear-crt-score', sStr);
        if (state.score > 10000) setText('crt-hiscore-val', sStr);
        if (statusLabel) {
            const stEl = $id('crt-status-val');
            if (stEl) {
                stEl.textContent = statusLabel;
                stEl.classList.toggle('panic', statusLabel.includes('PANIC') || statusLabel.includes('ALERT'));
            }
        }
        const doneCount = Object.values(state.completed).filter(Boolean).length;
        const fill = $id('crt-defense-fill');
        if (fill) fill.style.width = `${Math.max(15, Math.min(100, (doneCount / 5) * 100))}%`;
    }

    function updateStepper() {
        document.querySelectorAll('#phase-stepper .step-pill').forEach(pill => {
            const key = pill.dataset.step;
            pill.disabled = !state.unlocked[key];
            pill.classList.toggle('active', state.currentScreen === key);
            pill.classList.toggle('done', !!state.completed[key] && state.currentScreen !== key);
        });
    }

    function showScreen(name) {
        state.currentScreen = name;
        document.querySelectorAll('.screen').forEach(sec => {
            sec.classList.toggle('active', sec.id === `screen-${name}`);
        });
        updateStepper();
        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (name === 'phase2') {
            buildPhase2Data();
            drawPhase2Charts();
        }
        if (name === 'phase3' && p3.lastResult) {
            drawPhase3Histogram(p3.lastResult);
        }
    }

    /* ===== 虎の巻モーダル（LegoUI活用） ===== */
    const TORA_TABS = [
        {
            label: '🎲 モデル化・乱数',
            html: `
                <div class="tora-card">
                    <h4>確定的モデル vs 確率的モデル</h4>
                    <ul>
                        <li><strong>確定的モデル</strong>：数式で結果が1通りに決まる（例：等速直線運動、固定倍率の増加）。同じ条件なら何度やっても同じ結果。</li>
                        <li><strong>確率的モデル</strong>：サイコロや<strong>乱数</strong>を使う（例：コンビニの来店間隔、渋滞、モンテカルロ法）。同じ条件でも毎回結果が揺らぐため、複数回試行して傾向を見る。</li>
                    </ul>
                </div>
                <div class="tora-card">
                    <h4>累積確率表 ＆ 一様乱数の範囲変換</h4>
                    <p>0以上1未満の一様乱数 <code>R</code> を累積確率の「以上〜未満」区間に当てはめると、偏りのある到着間隔を再現できる。</p>
                    <p>また <code>a</code> 以上 <code>b</code> 未満の整数を等確率で作る式は <span class="tora-formula">floor((b - a) × R + a)</span>（<code>floor(x)</code> は<strong>小数点以下を切り捨てる関数</strong>。例：60以上110未満なら <code>floor(50 × R + 60)</code>）。四捨五入にすると両端の出現確率が半分になってしまうため、必ず切り捨てを使う！</p>
                </div>
            `
        },
        {
            label: '📈 待ち行列・ガント',
            html: `
                <div class="tora-card">
                    <h4>レジ1台シミュレーションの3公式（教科書p.186）</h4>
                    <ul>
                        <li><strong>到着時刻</strong> = <span class="tora-formula">前客の到着時刻 + 到着間隔</span>（客1は 0秒）</li>
                        <li><strong>サービス開始時刻</strong> = <span class="tora-formula">max(自分の到着時刻, 前客の終了時刻)</span></li>
                        <li><strong>待ち時間</strong> = <span class="tora-formula">サービス開始時刻 - 到着時刻</span>（0なら「あき」、0より大きければ「待ち」）</li>
                    </ul>
                </div>
                <div class="tora-card">
                    <h4>ガントチャートと待ち行列の長さ</h4>
                    <p>横軸＝時間、縦軸＝客で「待ち棒」と「処理棒」を描く図を<strong>ガントチャート</strong>という。ある時刻で縦に見て<strong>「待ち棒」が何本重なっているか</strong>が、その瞬間の<strong>待ち行列の長さ（人数）</strong>になる！</p>
                </div>
            `
        },
        {
            label: '⚖️ 並列 vs フォーク',
            html: `
                <div class="tora-card">
                    <h4>2025プレ共通テスト模試 第2問Bの核心！</h4>
                    <ul>
                        <li>レジへの移動時間を無視すると、<strong>並列並び（個別列）とフォーク並び（1列）で「平均所要時間」はほぼ同じ</strong>になる。</li>
                        <li>しかし<strong>フォーク並びは所要時間の「ばらつき（分散・最大待ち時間）」が小さく</strong>、後から来た人に抜かされる不公平感が起きにくい！</li>
                    </ul>
                </div>
                <div class="tora-card">
                    <h4>モデル改良の罠（移動時間 +5秒）</h4>
                    <p>「先頭の客がレジまで移動するのに5秒かかる」をモデルに追加するとき、最終の<strong>所要時間列だけに+5</strong>すると次の客への遅れの波及が計算されない！<strong>開始時刻（または処理時間・終了時刻）に+5</strong>して再計算するのが正解。</p>
                </div>
            `
        },
        {
            label: '💡 最適化・妥当性',
            html: `
                <div class="tora-card">
                    <h4>コストと効果のトレードオフ（限界効用）</h4>
                    <p>レジを増やすほど待ち時間は減るが、1台→2台の削減効果に比べ、2台→3台の削減幅は小さくなり人件費ばかり増える（<strong>限界効用逓減</strong>）。コストと満足度のバランスから最適解を選ぶ。</p>
                </div>
            `
        }
    ];

    let toraModal = null;
    if (window.LegoUI) {
        toraModal = window.LegoUI.createToraModal({
            modalId: 'mart-tora-modal',
            title: '📘 ねこコンビニ店長の虎の巻（第6章 モデル化とシミュレーション）',
            tabs: TORA_TABS
        });
    }

    /* ========================================================================
       フェーズ①：乱数スロット ＆ 累積確率表（＋一様乱数の範囲変換）
       ======================================================================== */
    const P1_RANGES = [
        { minInt: 0,   maxInt: 50,   val: 5,  rowId: 'p1-row-0' },
        { minInt: 50,  maxInt: 260,  val: 15, rowId: 'p1-row-1' },
        { minInt: 260, maxInt: 640,  val: 30, rowId: 'p1-row-2' },
        { minInt: 640, maxInt: 1000, val: 50, rowId: 'p1-row-3' }
    ];

    const p1 = {
        count: 0,
        targetCount: 3,
        curRandInt: -1,
        rolling: false,
        intervals: [],
        convertDone: false
    };

    function clearP1Highlights() {
        P1_RANGES.forEach(r => {
            const tr = $id(r.rowId);
            if (tr) tr.classList.remove('row-hint');
        });
    }

    function getP1CorrectInterval(rInt) {
        for (const r of P1_RANGES) {
            if (rInt >= r.minInt && rInt < r.maxInt) return r.val;
        }
        return 50;
    }

    function initPhase1() {
        const rollBtn = $id('btn-p1-roll');
        const choiceBtns = document.querySelectorAll('#p1-choice-grid .choice-btn');

        if (rollBtn) {
            rollBtn.addEventListener('click', () => {
                if (p1.rolling || p1.count >= p1.targetCount) return;
                p1.rolling = true;
                rollBtn.disabled = true;
                rollBtn.classList.remove('pulse-cta');
                clearP1Highlights();
                hideFeedback('p1-feedbackA');
                choiceBtns.forEach(b => {
                    b.disabled = true;
                    b.classList.remove('correct', 'wrong');
                });

                let ticks = 0;
                const timer = setInterval(() => {
                    const tmp = Math.floor(Math.random() * 1000);
                    setText('p1-slot-led', `R = ${(tmp / 1000).toFixed(3)}`);
                    audio.playClick();
                    ticks++;
                    if (ticks >= 8) {
                        clearInterval(timer);
                        // 0〜999の整数基準で表示値と判定値を100%一致させる
                        p1.curRandInt = Math.floor(Math.random() * 1000);
                        const disp = (p1.curRandInt / 1000).toFixed(3);
                        setText('p1-slot-led', `R = ${disp}`);
                        setText('p1-rand-label', disp);
                        p1.rolling = false;
                        audio.playScan();
                        choiceBtns.forEach(b => { b.disabled = false; });
                    }
                }, 45);
            });
        }

        choiceBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (p1.curRandInt < 0 || btn.disabled) return;
                const chosen = parseInt(btn.dataset.val, 10);
                const correct = getP1CorrectInterval(p1.curRandInt);
                const disp = (p1.curRandInt / 1000).toFixed(3);

                if (chosen === correct) {
                    audio.playSuccess();
                    addCrtScore(300, 'RNG OK');
                    btn.classList.add('correct');
                    choiceBtns.forEach(b => { b.disabled = true; });
                    clearP1Highlights();
                    const rowInfo = P1_RANGES.find(r => r.val === correct);
                    if (rowInfo && $id(rowInfo.rowId)) $id(rowInfo.rowId).classList.add('row-hint');

                    p1.count++;
                    p1.intervals.push(correct);
                    p1.curRandInt = -1;

                    setText('p1-done-count', String(p1.count));
                    setText('p1-sub-badge', `STEP 1/2：累積確率（${p1.count}/${p1.targetCount}人）`);
                    renderP1Chips();

                    if (p1.count < p1.targetCount) {
                        showFeedback('p1-feedbackA', `✅ <strong>正解！</strong> <code>R = ${disp}</code> → 到着間隔 <strong>${correct}秒</strong>！次の ${p1.count + 1} 人目を回そう！`, true);
                        setText('p1-cust-num', String(p1.count + 1));
                        if (rollBtn) {
                            rollBtn.disabled = false;
                            rollBtn.classList.add('pulse-cta');
                        }
                    } else {
                        state.p1Intervals = [...p1.intervals];
                        showFeedback('p1-feedbackA', `🎉 <strong>3人分の到着間隔データが完成！</strong> 続いて共通テスト頻出の「一様乱数の範囲変換」をチェックしよう！`, true);
                        startPhase1StepB();
                    }
                } else {
                    audio.playWrong();
                    btn.classList.add('wrong');
                    btn.disabled = true;
                    const rowInfo = P1_RANGES.find(r => r.val === correct);
                    if (rowInfo && $id(rowInfo.rowId)) $id(rowInfo.rowId).classList.add('row-hint');
                    showFeedback('p1-feedbackA', `❌ おっと！右の表の黄色く光った行（<code>${disp}</code> が収まる「以上〜未満」の範囲）を見て選び直そう！`, false);
                }
            });
        });
    }

    function renderP1Chips() {
        const wrap = $id('p1-chips');
        if (!wrap) return;
        if (!p1.intervals.length) {
            wrap.innerHTML = '<span style="font-size:0.78rem; color:var(--muted);">まだありません</span>';
            return;
        }
        wrap.innerHTML = p1.intervals.map((v, i) => `<span class="data-chip">客${i + 2}: ${v}秒</span>`).join('');
    }

    function startPhase1StepB() {
        setText('p1-sub-badge', 'STEP 2/2：乱数範囲変換（2025模試型）');
        const stepB = $id('p1-stepB-area');
        if (stepB) stepB.style.display = 'block';
        setHtml('p1-line', 'お見事だニャ！仕上げに、0〜1未満の乱数を「60〜110秒未満の整数」へ変換する計算（模試頻出！）を1問だけ確認するニャ！');

        const optsWrap = $id('p1-convert-opts');
        if (!optsWrap) return;
        optsWrap.innerHTML = '';

        const opts = shuffleArray([
            { text: '70秒（50 × 0.40 + 50）', ok: false },
            { text: '80秒（50 × 0.40 + 60）', ok: true },
            { text: '84秒（60 × 0.40 + 60）', ok: false },
            { text: '100秒（100 × 0.40 + 60）', ok: false }
        ]);

        opts.forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (p1.convertDone) return;
                if (o.ok) {
                    p1.convertDone = true;
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsWrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('p1-feedbackB', '✅ <strong>大正解！</strong> <code>50 × 0.40 + 60 = 20 + 60 = 80</code>！範囲の幅（<code>110 - 60 = 50</code>）を掛けて最小値 <code>60</code> を足すのが鉄則だニャ！', true);
                    state.completed.phase1 = true;
                    state.unlocked.phase2 = true;
                    addCrtScore(500, 'WAVE1 CLR');
                    updateStepper();
                    const nr = $id('p1-next-row');
                    if (nr) nr.style.display = 'flex';
                } else {
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('p1-feedbackB', '❌ 落ち着いて計算しよう！<code>50 × 0.40 = 20</code> に <code>60</code> を足すといくつ？', false);
                }
            });
            optsWrap.appendChild(b);
        });
    }

    /* ========================================================================
       フェーズ②：レジ1台シミュレーション（表＋ガントチャート＋待ち人数グラフ）
       ======================================================================== */
    const p2 = {
        rows: [],
        shownCount: 0,
        timer: null,
        quizDone: false
    };

    function buildPhase2Data() {
        // 客1は0秒到着。客2〜4はフェーズ1の生成間隔、客5〜8は混雑シナリオ（客5がボクバナナ120秒！）
        const intervals = [0, state.p1Intervals[0] || 15, state.p1Intervals[1] || 30, state.p1Intervals[2] || 15, 10, 15, 15, 20];
        const rows = [];
        let prevArr = 0;
        let prevEnd = 0;
        for (let i = 0; i < intervals.length; i++) {
            const isBanana = (i === 4); // 5人目にボクバナナ大家族乱入！
            const interval = intervals[i];
            const arrival = i === 0 ? 0 : prevArr + interval;
            const start = Math.max(arrival, prevEnd);
            const service = isBanana ? 120 : 30;
            const end = start + service;
            const wait = start - arrival;
            const status = wait > 0 ? '待ち' : 'あき';
            rows.push({
                id: i + 1,
                name: isBanana ? `客5(🍌大家族)` : (i === 5 ? `客6(😼ボス)` : (i === 6 ? `客7(🐧ペンギン)` : `客${i + 1}`)),
                isBanana,
                interval: i === 0 ? '-' : `${interval}秒`,
                arrival,
                status,
                start,
                service,
                end,
                wait
            });
            prevArr = arrival;
            prevEnd = end;
        }
        p2.rows = rows;
    }

    function renderPhase2State() {
        const visible = p2.rows.slice(0, p2.shownCount);
        const tbody = $id('p2-table-body');
        if (tbody) {
            if (!visible.length) {
                tbody.innerHTML = '<tr><td colspan="8" style="color:var(--muted);">シミュレーションを実行すると1人ずつ記録されます</td></tr>';
            } else {
                tbody.innerHTML = visible.map(r => `
                    <tr class="${r.isBanana ? 'row-banana' : ''}">
                        <td><strong>${r.name}</strong></td>
                        <td>${r.interval}</td>
                        <td>${r.arrival}秒</td>
                        <td style="font-weight:900; color:${r.status === '待ち' ? 'var(--crimson)' : 'var(--lime)'};">${r.status}</td>
                        <td>${r.start}秒</td>
                        <td>${r.service}秒</td>
                        <td>${r.end}秒</td>
                        <td style="font-weight:900; color:${r.wait > 0 ? 'var(--crimson)' : 'var(--teal)'};">${r.wait}秒</td>
                    </tr>
                `).join('');
            }
        }

        // 店内カウンター行列＆怒りメーター
        const totalWait = visible.reduce((acc, r) => acc + r.wait, 0);
        const angerPct = Math.min(100, Math.round((totalWait / 260) * 100));
        const fill = $id('p2-anger-fill');
        if (fill) fill.style.width = `${angerPct}%`;
        setText('p2-anger-label', angerPct >= 80 ? '🚨 大渋滞パニック！' : (angerPct >= 35 ? '😿 イライラ増加中' : '😸 平和'));
        if (visible.length > 0) {
            addCrtScore(0, angerPct >= 80 ? 'PANIC!!' : (angerPct >= 35 ? 'ALERT!' : 'DEFENDING'));
        }

        const stage = $id('p2-queue-stage');
        if (stage) {
            if (!visible.length) {
                stage.innerHTML = '<div class="register-box">📟 レジ①<br>処理30秒</div><span style="font-size:0.82rem; font-weight:700; color:var(--muted);">ボタンを押して開店しよう！</span>';
            } else {
                const last = visible[visible.length - 1];
                const curTime = last.arrival;
                // 現在の到着時刻時点で処理中 or 待ち列にいる客を表示
                const activeNow = visible.filter(r => r.end > curTime);
                const cards = activeNow.map(r => {
                    const cls = r.isBanana ? 'banana' : (r.wait >= 40 ? 'angry' : '');
                    const icon = r.isBanana ? '🍌' : (r.wait >= 40 ? '😾' : (r.wait > 0 ? '😿' : '😺'));
                    return `<div class="queue-cust ${cls}">${icon} 客${r.id}<br>待ち${r.wait}秒</div>`;
                }).join('');
                stage.innerHTML = `<div class="register-box">📟 レジ①<br>時刻 ${curTime}秒</div>${cards || '<span style="font-size:0.82rem; font-weight:800; color:var(--lime);">✨ 待ちゼロ！</span>'}`;
            }
        }

        // 吹き出し更新
        if (p2.shownCount === 5) {
            const talk = $id('p2-talk');
            if (talk) talk.className = 'talk-strip boss';
            const av = $id('p2-avatar');
            if (av) av.src = './avatar_boss.svg';
            setText('p2-speaker', '🍌 ボクバナナ大家族 乱入＆ドン・シロ激怒');
            setText('p2-line', '「ボク、バナナ！特売おにぎり50個まとめて会計120秒だよ！」 → 後ろの客の待ち時間が一気に爆発した！');
        } else if (p2.shownCount >= p2.rows.length && p2.rows.length > 0) {
            const maxW = Math.max(...p2.rows.map(r => r.wait));
            const talk = $id('p2-talk');
            if (talk) talk.className = 'talk-strip boss';
            const av = $id('p2-avatar');
            if (av) av.src = './avatar_boss.svg';
            setText('p2-speaker', '😼 常連ボス猫 ドン・シロ');
            setText('p2-line', `最大待ち時間 ${maxW}秒、のべ待ち時間 ${totalWait}秒だと！？レジ1台ワンオペの限界だ！下の考察に答えろ！`);
            showPhase2Quiz();
        }

        drawPhase2Charts();
    }

    function drawPhase2Charts() {
        const canvas = $id('canvas-p2-charts');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(0, 0, W, H);

        const visible = p2.rows.slice(0, p2.shownCount);
        const maxT = Math.max(360, p2.rows.length ? Math.ceil(p2.rows[p2.rows.length - 1].end / 60) * 60 : 360);
        const padL = 78, padR = 24;
        const plotW = W - padL - padR;
        const tToX = (t) => padL + (t / maxT) * plotW;

        // 上段：ガントチャート領域 (y: 26 .. 232)
        const gTop = 26, gBot = 232;
        const rowH = (gBot - gTop) / 8;

        ctx.fillStyle = '#182230';
        ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('📊 ガントチャート（■ 待ち時間 ／ ■ レジ処理時間）', padL, 17);

        // 縦時間グリッド（60秒刻み）
        for (let t = 0; t <= maxT; t += 60) {
            const x = tToX(t);
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, gTop);
            ctx.lineTo(x, H - 32);
            ctx.stroke();

            ctx.fillStyle = '#475569';
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${t}s`, x, H - 14);
        }

        // ガント各行
        for (let i = 0; i < 8; i++) {
            const y = gTop + i * rowH;
            ctx.fillStyle = '#334155';
            ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(`客${i + 1}${i === 4 ? '🍌' : ''}`, padL - 8, y + rowH * 0.65);

            ctx.strokeStyle = '#f1f5f9';
            ctx.beginPath();
            ctx.moveTo(padL, y + rowH);
            ctx.lineTo(W - padR, y + rowH);
            ctx.stroke();

            if (i < visible.length) {
                const r = visible[i];
                const barY = y + 4;
                const barH = rowH - 8;
                if (r.wait > 0) {
                    const x1 = tToX(r.arrival);
                    const x2 = tToX(r.start);
                    ctx.fillStyle = '#f97316';
                    ctx.fillRect(x1, barY, Math.max(2, x2 - x1), barH);
                    ctx.strokeStyle = '#182230';
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(x1, barY, Math.max(2, x2 - x1), barH);
                }
                const sx1 = tToX(r.start);
                const sx2 = tToX(r.end);
                ctx.fillStyle = r.isBanana ? '#facc15' : '#22c55e';
                ctx.fillRect(sx1, barY, Math.max(2, sx2 - sx1), barH);
                ctx.strokeStyle = '#182230';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(sx1, barY, Math.max(2, sx2 - sx1), barH);
            }
        }

        // 下段：待ち行列の長さ（人数）時間変化グラフ (y: 266 .. 354)
        const qTop = 268, qBot = 354;
        const maxQ = 4;
        const qToY = (q) => qBot - (Math.min(maxQ, q) / maxQ) * (qBot - qTop);

        ctx.fillStyle = '#182230';
        ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('👥 待ち行列の長さ（同時刻に並んでいる待ち人数：教科書p.33）', padL, 256);

        // Y軸目盛り (0〜4人)
        for (let q = 0; q <= maxQ; q++) {
            const y = qToY(q);
            ctx.strokeStyle = q === 0 ? '#182230' : '#e2e8f0';
            ctx.lineWidth = q === 0 ? 2 : 1;
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(W - padR, y);
            ctx.stroke();

            ctx.fillStyle = '#475569';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`${q}人`, padL - 8, y + 3.5);
        }

        if (visible.length > 0) {
            // イベント時刻ごとに待ち人数を集計して階段グラフを描画
            const pts = new Set([0]);
            visible.forEach(r => { pts.add(r.arrival); pts.add(r.start); pts.add(r.end); });
            const sortedT = Array.from(pts).sort((a, b) => a - b);

            const countWaitingAt = (t) => visible.filter(r => r.arrival <= t && t < r.start).length;

            ctx.beginPath();
            ctx.moveTo(tToX(0), qToY(0));
            let peakQ = 0;
            for (let k = 0; k < sortedT.length; k++) {
                const t = sortedT[k];
                const qNow = countWaitingAt(t);
                peakQ = Math.max(peakQ, qNow);
                const nextT = (k + 1 < sortedT.length) ? sortedT[k + 1] : t;
                ctx.lineTo(tToX(t), qToY(qNow));
                ctx.lineTo(tToX(nextT), qToY(qNow));
            }
            ctx.lineTo(tToX(sortedT[sortedT.length - 1]), qToY(0));
            ctx.closePath();
            ctx.fillStyle = 'rgba(225, 29, 72, 0.25)';
            ctx.fill();

            ctx.beginPath();
            for (let k = 0; k < sortedT.length; k++) {
                const t = sortedT[k];
                const qNow = countWaitingAt(t);
                const nextT = (k + 1 < sortedT.length) ? sortedT[k + 1] : t;
                if (k === 0) ctx.moveTo(tToX(t), qToY(qNow));
                else ctx.lineTo(tToX(t), qToY(qNow));
                ctx.lineTo(tToX(nextT), qToY(qNow));
            }
            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 2.8;
            ctx.stroke();

            ctx.fillStyle = '#e11d48';
            ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(`最大待ち人数：${peakQ}人`, W - padR - 4, 256);
        }

        // 左縦軸
        ctx.strokeStyle = '#182230';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padL, gTop);
        ctx.lineTo(padL, gBot);
        ctx.moveTo(padL, qTop);
        ctx.lineTo(padL, qBot);
        ctx.stroke();
    }

    function showPhase2Quiz() {
        const area = $id('p2-quiz-area');
        const optsEl = $id('p2-quiz-opts');
        if (!area || !optsEl) return;
        area.style.display = 'block';
        if (optsEl.children.length > 0) return;

        const opts = shuffleArray([
            { text: '後ろの客の待ち時間が雪だるま式に累積し、待ち行列の長さ（人数）も一気に伸びる', ok: true },
            { text: 'ボクバナナ大家族の会計が終われば、後ろの客の待ち時間は最初から0秒になる', ok: false },
            { text: 'レジ1台のままでも、客の到着時刻が自動で後ろにずれるため行列はできない', ok: false }
        ]);

        opts.forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (p2.quizDone) return;
                if (o.ok) {
                    p2.quizDone = true;
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('p2-feedback', '✅ <strong>大正解！</strong> 到着間隔より処理時間が長いボトルネックが発生すると、後続の客の開始時刻が次々と後ろ倒しになり、ガントチャートのオレンジ帯と待ち人数グラフが一気に膨らみます！', true);
                    state.completed.phase2 = true;
                    state.unlocked.phase3 = true;
                    addCrtScore(800, 'WAVE2 CLR');
                    updateStepper();
                    const nr = $id('p2-next-row');
                    if (nr) nr.style.display = 'flex';
                } else {
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('p2-feedback', '❌ ガントチャートのオレンジ色の棒（待ち時間）と下の待ち人数グラフをよく見てみよう！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    function stopP2Timer() {
        if (p2.timer) {
            clearInterval(p2.timer);
            p2.timer = null;
        }
    }

    function initPhase2() {
        buildPhase2Data();

        const autoBtn = $id('btn-p2-auto');
        if (autoBtn) {
            autoBtn.addEventListener('click', () => {
                stopP2Timer();
                if (p2.shownCount >= p2.rows.length) p2.shownCount = 0;
                audio.playChime();
                autoBtn.classList.remove('pulse-cta');
                p2.timer = setInterval(() => {
                    if (p2.shownCount < p2.rows.length) {
                        p2.shownCount++;
                        audio.playScan();
                        renderPhase2State();
                    } else {
                        stopP2Timer();
                    }
                }, 480);
            });
        }

        const stepBtn = $id('btn-p2-step');
        if (stepBtn) {
            stepBtn.addEventListener('click', () => {
                stopP2Timer();
                if (p2.shownCount < p2.rows.length) {
                    p2.shownCount++;
                    audio.playScan();
                    renderPhase2State();
                }
            });
        }

        const instBtn = $id('btn-p2-instant');
        if (instBtn) {
            instBtn.addEventListener('click', () => {
                stopP2Timer();
                p2.shownCount = p2.rows.length;
                audio.playSuccess();
                renderPhase2State();
            });
        }

        const resetBtn = $id('btn-p2-reset');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                stopP2Timer();
                p2.shownCount = 0;
                const talk = $id('p2-talk');
                if (talk) talk.className = 'talk-strip';
                const av = $id('p2-avatar');
                if (av) av.src = './avatar_clerk.svg';
                setText('p2-speaker', '🏪 バイト店長ねこ');
                setText('p2-line', 'リセットしたニャ！もう一度シミュレーションを動かして確認しよう！');
                audio.playClick();
                renderPhase2State();
            });
        }
    }

    /* ========================================================================
       フェーズ③：本物の100人並列並び vs フォーク並び ＆ 経営最適化ラボ
       ======================================================================== */
    function mulberry32(seed) {
        let a = seed >>> 0;
        return () => {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function generate100Customers(seed) {
        const rand = mulberry32(seed);
        const list = [];
        let arr = 0;
        for (let i = 0; i < 100; i++) {
            // 平均27秒間隔：レジ1台(ρ≈1.6)は大渋滞、レジ2台(ρ≈0.80)で定常安定し分布差がくっきり出る設定
            const gap = i === 0 ? 0 : Math.floor(14 + rand() * 26);
            arr += gap;
            // 16%の確率でボクバナナ系まとめ買い客（85〜140秒）、通常客は20〜42秒（全体平均 約43秒）
            const isHeavy = rand() < 0.16;
            const service = isHeavy ? Math.floor(85 + rand() * 55) : Math.floor(20 + rand() * 22);
            list.push({ id: i + 1, arrival: arr, service });
        }
        return list;
    }

    // 厳密な「並列並び（最も待ち＋処理人数が少ないレジ、同数なら左端のレジ）」シミュレーション
    function simulateParallel(customers, numReg) {
        const regQueues = Array.from({ length: numReg }, () => []); // 各レジの終了時刻配列
        const waits = [];
        const starts = [];

        customers.forEach(c => {
            let bestIdx = 0;
            let bestLen = Infinity;
            for (let r = 0; r < numReg; r++) {
                // 到着時点でまだ終わっていない人数（処理中＋並び中）
                const activeCount = regQueues[r].filter(endT => endT > c.arrival).length;
                if (activeCount < bestLen) {
                    bestLen = activeCount;
                    bestIdx = r;
                }
            }
            const q = regQueues[bestIdx];
            const lastEnd = q.length ? q[q.length - 1] : 0;
            const start = Math.max(c.arrival, lastEnd);
            const end = start + c.service;
            q.push(end);
            waits.push(start - c.arrival);
            starts.push(start);
        });

        return summarizeQueueStats(waits, starts);
    }

    // 厳密な「フォーク並び（1列で待ち、最も早く空くレジへ順に入る＋移動時間moveSec考慮）」
    function simulateFork(customers, numReg, moveSec) {
        const regFree = new Array(numReg).fill(0);
        const waits = [];
        const starts = [];

        customers.forEach(c => {
            let bestIdx = 0;
            for (let r = 1; r < numReg; r++) {
                if (regFree[r] < regFree[bestIdx]) bestIdx = r;
            }
            const waited = regFree[bestIdx] > c.arrival;
            const start = waited ? (regFree[bestIdx] + moveSec) : c.arrival;
            const end = start + c.service;
            regFree[bestIdx] = end;
            waits.push(start - c.arrival);
            starts.push(start);
        });

        return summarizeQueueStats(waits, starts);
    }

    function summarizeQueueStats(waits, starts) {
        const n = waits.length;
        const avg = waits.reduce((a, b) => a + b, 0) / n;
        const max = Math.max(...waits);
        const variance = waits.reduce((acc, w) => acc + (w - avg) * (w - avg), 0) / n;
        const sd = Math.sqrt(variance);
        // 順番追い越し回数：到着は後なのに先にレジ開始されたペア数
        let inversions = 0;
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                if (starts[j] < starts[i]) inversions++;
            }
        }
        return { waits, avg, max, sd, inversions };
    }

    const p3 = {
        numReg: 2,
        moveSec: 0,
        seed: 202606,
        lastResult: null,
        quizIdx: 0,
        done: false
    };

    const P3_QUIZZES = [
        {
            prompt: '🎯 <strong>実験考察 1/3（2025プレ模試 問4型）：</strong>レジ2〜3台（移動0秒）で「並列並び」と「フォーク並び」を比べた結果、ヒストグラムと数値から言える最も重要な特徴は？',
            opts: [
                { text: '平均待ちはほぼ同等だが、フォーク並びのほうがばらつきと追い越しが減る', ok: true },
                { text: 'どの客にとっても、必ずフォーク並びのほうが並列並びより1秒以上早くなる', ok: false },
                { text: '並列並びのほうが所要時間のばらつきが小さく、追い越し回数も0回になる', ok: false }
            ],
            okMsg: '✅ <strong>完璧！</strong> 2025プレ共通テスト模試のど真ん中！「平均は近くても、フォーク並びはばらつき（分散）と不公平感が激減する」のが待ち行列理論の鉄則です！'
        },
        {
            prompt: '🎯 <strong>実験考察 2/3（2025プレ模試 問5型）：</strong>フォーク並びで「先頭からレジまでの移動時間 +5秒」をモデル改良で組み込むとき、シミュレーション表のどこに5秒を足して再計算すべき？',
            opts: [
                { text: '開始時刻（または終了時刻）に+5秒し後続への波及も再計算する', ok: true },
                { text: 'すでに計算し終わった「所要時間（最終列）」だけに一律+5秒を足す', ok: false },
                { text: 'すべての客の「到着時刻」に+5秒を足して移動時間の増加を表現する', ok: false }
            ],
            okMsg: '✅ <strong>鋭い！</strong> 所要時間列だけに+5秒しても、次の客の開始時刻への連鎖的な遅れを再現できません。開始・処理・終了時刻側に組み込むのが正しいモデル改良です！'
        },
        {
            prompt: '🎯 <strong>最終経営判断 3/3：</strong>レジ1台（増設0円・大渋滞でクレーム損失5万円）、レジ2台＋フォーク（増設1万円・安定）、レジ3台（増設2万円・効果の伸び小）。最も合理的な経営判断は？',
            opts: [
                { text: 'レジ1台のままワンオペで耐え忍ぶ（コスト0円だが大渋滞で5万円損失）', ok: false },
                { text: 'レジ2台＋フォーク並び（増設1万円で渋滞と不公平感を一掃する最適解）', ok: true },
                { text: 'レジ3台に増設する（待ちほぼ0だが2台→3台の改善幅が小さく過剰投資）', ok: false }
            ],
            okMsg: '🏆 <strong>最適解達成！</strong> コストと待ち時間削減（限界効用）のバランスから「レジ2台＋フォーク並び」がベスト！次は定期試験の穴埋め計算ドリルへ進もう！'
        }
    ];

    function runPhase3Sim() {
        const customers = generate100Customers(p3.seed);
        const par = simulateParallel(customers, p3.numReg);
        const fork = simulateFork(customers, p3.numReg, p3.moveSec);
        p3.lastResult = { par, fork };

        setText('kpi-par-avg', `${par.avg.toFixed(1)}秒`);
        setText('kpi-par-max', `${par.max.toFixed(0)}秒`);
        setText('kpi-par-sd', `${par.sd.toFixed(1)}秒`);
        setText('kpi-par-inv', `${par.inversions}回`);

        setText('kpi-fork-avg', `${fork.avg.toFixed(1)}秒`);
        setText('kpi-fork-max', `${fork.max.toFixed(0)}秒`);
        setText('kpi-fork-sd', `${fork.sd.toFixed(1)}秒`);
        setText('kpi-fork-inv', `${fork.inversions}回`);

        const cost = (p3.numReg - 1) * 10000;
        const note = p3.numReg === 1
            ? `🚨 レジ1台（増設0円）：平均 ${par.avg.toFixed(1)}秒の大渋滞！1台では並列もフォークも同じ結果になるぞ！`
            : `✨ レジ${p3.numReg}台（増設${cost.toLocaleString()}円 / 移動+${p3.moveSec}秒）：フォーク並びは最大待ち ${par.max}秒→${fork.max}秒、SD ${par.sd.toFixed(1)}→${fork.sd.toFixed(1)}、追い越し ${par.inversions}回→${fork.inversions}回！`;
        setText('p3-cost-note', note);

        if (p3.numReg === 2 && p3.moveSec === 0) {
            state.lastSdSummary = `SD ${par.sd.toFixed(1)}秒 → ${fork.sd.toFixed(1)}秒（追い越し0回）`;
        }

        drawPhase3Histogram(p3.lastResult);

        const qWrap = $id('p3-quiz-wrap');
        if (qWrap && qWrap.style.display === 'none') {
            qWrap.style.display = 'block';
            renderPhase3Quiz();
        }
    }

    function drawPhase3Histogram(res) {
        const canvas = $id('canvas-p3-hist');
        if (!canvas || !res) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const padL = 44, padR = 18, padT = 32, padB = 46;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(0, 0, W, H);

        const binSize = 20;
        const numBins = 8; // 0-20, 20-40, ..., 140+
        const binCount = (arr) => {
            const c = new Array(numBins).fill(0);
            arr.forEach(w => {
                const idx = Math.min(numBins - 1, Math.floor(w / binSize));
                c[idx]++;
            });
            return c;
        };
        const parBins = binCount(res.par.waits);
        const forkBins = binCount(res.fork.waits);
        const maxCount = Math.max(10, ...parBins, ...forkBins);

        // 凡例
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.fillStyle = 'rgba(249, 115, 22, 0.75)';
        ctx.fillRect(padL, 8, 12, 12);
        ctx.fillStyle = '#182230';
        ctx.textAlign = 'left';
        ctx.fillText('並列並び（ばらつき大）', padL + 16, 18);

        ctx.fillStyle = 'rgba(13, 148, 136, 0.8)';
        ctx.fillRect(padL + 165, 8, 12, 12);
        ctx.fillStyle = '#182230';
        ctx.fillText('フォーク並び（まとまる）', padL + 181, 18);

        // グリッド
        const stepY = Math.ceil(maxCount / 4 / 5) * 5 || 5;
        for (let v = 0; v <= maxCount; v += stepY) {
            const y = padT + plotH - (v / maxCount) * plotH;
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(W - padR, y);
            ctx.stroke();

            ctx.fillStyle = '#475569';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'right';
            ctx.fillText(String(v), padL - 6, y + 3.5);
        }

        // 棒描画（並列・フォーク横並び比較）
        const groupW = plotW / numBins;
        const barW = groupW * 0.38;
        for (let i = 0; i < numBins; i++) {
            const gx = padL + i * groupW;
            const hPar = (parBins[i] / maxCount) * plotH;
            const hFork = (forkBins[i] / maxCount) * plotH;

            // 並列（オレンジ）
            ctx.fillStyle = 'rgba(249, 115, 22, 0.75)';
            ctx.fillRect(gx + 4, padT + plotH - hPar, barW, hPar);
            ctx.strokeStyle = '#182230';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(gx + 4, padT + plotH - hPar, barW, hPar);

            // フォーク（ティール）
            ctx.fillStyle = 'rgba(13, 148, 136, 0.82)';
            ctx.fillRect(gx + 4 + barW + 2, padT + plotH - hFork, barW, hFork);
            ctx.strokeStyle = '#182230';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(gx + 4 + barW + 2, padT + plotH - hFork, barW, hFork);

            // X軸ラベル
            ctx.fillStyle = '#334155';
            ctx.font = 'bold 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            const lbl = i === numBins - 1 ? `${i * binSize}s~` : `${i * binSize}`;
            ctx.fillText(lbl, gx + groupW / 2, H - padB + 15);
        }

        // 軸
        ctx.strokeStyle = '#182230';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, H - padB);
        ctx.lineTo(W - padR, H - padB);
        ctx.stroke();

        ctx.fillStyle = '#182230';
        ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('待ち時間の階級（秒）', padL + plotW / 2, H - 8);
    }

    function renderPhase3Quiz() {
        const q = P3_QUIZZES[p3.quizIdx];
        if (!q) return;
        setHtml('p3-quiz-prompt', q.prompt);
        const optsEl = $id('p3-quiz-opts');
        if (!optsEl) return;
        optsEl.innerHTML = '';

        shuffleArray(q.opts).forEach(o => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = o.text;
            b.addEventListener('click', () => {
                if (o.ok) {
                    audio.playSuccess();
                    b.classList.add('correct');
                    optsEl.querySelectorAll('button').forEach(x => { x.disabled = true; });
                    showFeedback('p3-feedback', q.okMsg, true);
                    p3.quizIdx++;
                    if (p3.quizIdx < P3_QUIZZES.length) {
                        const nxt = document.createElement('button');
                        nxt.type = 'button';
                        nxt.className = 'btn-lime';
                        nxt.style.marginTop = '8px';
                        nxt.textContent = `次の考察 ${p3.quizIdx + 1}/3 へ →`;
                        nxt.addEventListener('click', () => {
                            audio.playClick();
                            hideFeedback('p3-feedback');
                            renderPhase3Quiz();
                        });
                        optsEl.appendChild(nxt);
                    } else {
                        p3.done = true;
                        state.completed.phase3 = true;
                        state.unlocked.phase4 = true;
                        addCrtScore(1200, 'WAVE3 CLR');
                        updateStepper();
                        const nr = $id('p3-next-row');
                        if (nr) nr.style.display = 'flex';
                    }
                } else {
                    audio.playWrong();
                    b.classList.add('wrong');
                    b.disabled = true;
                    showFeedback('p3-feedback', '❌ 上の100人シミュレーションの実測データ（平均・最大・SD・追い越し回数）とヒストグラムを見比べてみよう！', false);
                }
            });
            optsEl.appendChild(b);
        });
    }

    function initPhase3() {
        document.querySelectorAll('#p3-reg-group .seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                p3.numReg = parseInt(btn.dataset.reg, 10);
                document.querySelectorAll('#p3-reg-group .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
                audio.playClick();
                if (p3.lastResult) runPhase3Sim();
            });
        });

        document.querySelectorAll('#p3-move-group .seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                p3.moveSec = parseInt(btn.dataset.move, 10);
                document.querySelectorAll('#p3-move-group .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
                audio.playClick();
                if (p3.lastResult) runPhase3Sim();
            });
        });

        const runBtn = $id('btn-p3-run');
        if (runBtn) {
            runBtn.addEventListener('click', () => {
                audio.playChime();
                runBtn.classList.remove('pulse-cta');
                runPhase3Sim();
            });
        }

        const reseedBtn = $id('btn-p3-reseed');
        if (reseedBtn) {
            reseedBtn.addEventListener('click', () => {
                p3.seed = (p3.seed + 7919) % 999999;
                audio.playScan();
                runPhase3Sim();
            });
        }
    }

    /* ========================================================================
       フェーズ④：定期試験対策・穴埋め計算ドリル（知1・思2-2・思2-3）
       ======================================================================== */
    const drill = {
        cleared: { 1: false, 2: false, 3: false }
    };

    function switchDrillTab(num) {
        [1, 2, 3].forEach(n => {
            const tab = $id(`drill-tab-${n}`);
            const panel = $id(`drill-panel-${n}`);
            if (tab) {
                tab.classList.toggle('active', n === num);
                tab.classList.toggle('done', drill.cleared[n] && n !== num);
            }
            if (panel) panel.classList.toggle('active', n === num);
        });
    }

    function checkAllDrillsDone() {
        if (drill.cleared[1] && drill.cleared[2] && drill.cleared[3]) {
            state.completed.phase4 = true;
            state.unlocked.phase5 = true;
            addCrtScore(1500, 'DRILL CLR');
            updateStepper();
            const nr = $id('p4-next-row');
            if (nr) nr.style.display = 'flex';
        }
    }

    function initPhase4() {
        document.querySelectorAll('.drill-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                audio.playClick();
                switchDrillTab(parseInt(btn.dataset.drill, 10));
            });
        });

        // ステージ1：累積確率上限採点
        const d1Ans = [
            { id: 'd1-a', target: 260 },
            { id: 'd1-b', target: 640 },
            { id: 'd1-c', target: 820 },
            { id: 'd1-d', target: 940 },
            { id: 'd1-e', target: 980 },
            { id: 'd1-f', target: 1000 }
        ];
        const btnD1 = $id('btn-check-d1');
        if (btnD1) {
            btnD1.addEventListener('click', () => {
                let allOk = true;
                d1Ans.forEach(item => {
                    const el = $id(item.id);
                    if (!el) return;
                    const v = parseFloat(el.value);
                    const ok = !Number.isNaN(v) && Math.abs(Math.round(v * 1000) - item.target) <= 2;
                    el.classList.toggle('ok', ok);
                    el.classList.toggle('ng', !ok);
                    if (!ok) allOk = false;
                });
                if (allOk) {
                    drill.cleared[1] = true;
                    audio.playSuccess();
                    showFeedback('d1-feedback', '🎉 <strong>ステージ1完全正解！</strong> 確率を上から順に足し上げた上限値（0.260 → 0.640 → 0.820 → 0.940 → 0.980 → 1.000）がバッチリです！次はステージ2へ！', true);
                    const t1 = $id('drill-tab-1');
                    if (t1) t1.textContent = '✅ ① 累積確率の計算';
                    checkAllDrillsDone();
                    setTimeout(() => switchDrillTab(2), 900);
                } else {
                    audio.playWrong();
                    showFeedback('d1-feedback', '❌ 赤枠の空欄を見直そう！（ヒント：前の行の上限にその行の確率を足すよ。例：イ = 0.260 + 0.380 = 0.640）', false);
                }
            });
        }

        // ステージ2：シミュレーション表採点 ＋ 「一緒に解く」14マス伴走ガイド ＋ ミニタイムライン
        const d2Spec = [
            {
                id: 'd2-sa', cellId: 'd2-cell-sa', val: '待ち', isStr: true,
                refs: ['d2-c2-arr', 'd2-c1-end'],
                q: '水色の2つを見比べるニャ！客2が来たのは <strong>25秒</strong>、前の客1が終わるのは <strong>30秒</strong>。客2が来た瞬間、レジはもう空いてる？まだ混んでる？',
                hint: '💡 見比べ：客2の到着 <code>25秒</code> ＜ 客1の終了 <code>30秒</code> → まだ客1が会計中なので <strong>「待ち」</strong> だニャ！'
            },
            {
                id: 'd2-1', cellId: 'd2-cell-1', val: 30,
                refs: ['d2-c2-arr', 'd2-c1-end'],
                q: '客2は25秒に来たけど、前の客1が終わる <strong>30秒</strong> まで待つニャ。じゃあ客2がレジを始められる「開始時刻（ア）」は何秒？',
                hint: '💡 公式：<code>開始時刻 = max(自分の到着 25, 前客の終了 30)</code> ＝ 大きいほうの <strong>30</strong> だニャ！'
            },
            {
                id: 'd2-2', cellId: 'd2-cell-2', val: 60,
                refs: ['d2-cell-1'],
                q: '客2は <strong>30秒</strong> にレジを始めて、サービス時間は <strong>30秒</strong> かかるニャ！レジが終わる「終了時刻（イ）」は何秒？',
                hint: '💡 計算式：<code>開始時刻 30 + サービス時間 30 = ？</code>'
            },
            {
                id: 'd2-3', cellId: 'd2-cell-3', val: 60,
                refs: ['d2-c2-arr', 'd2-c3-int'],
                q: '次は客3だニャ！前の客2の到着（<strong>25秒</strong>）から、到着間隔（<strong>35秒</strong>）あとに来るよ。客3の「到着時刻（ウ）」は何秒？',
                hint: '💡 計算式：<code>前客の到着 25 + 到着間隔 35 = ？</code>'
            },
            {
                id: 'd2-sb', cellId: 'd2-cell-sb', val: 'あき', isStr: true,
                refs: ['d2-cell-3', 'd2-cell-2'],
                q: '客3の到着は <strong>60秒</strong>、前の客2が終わるのもちょうど <strong>60秒</strong>！終わった瞬間に来たから待たずに入れる＝窓口状態はどっち？',
                hint: '💡 見比べ：到着 <code>60秒</code> ≧ 前客終了 <code>60秒</code> → ちょうど空いた瞬間なので <strong>「あき」</strong> だニャ！'
            },
            {
                id: 'd2-4', cellId: 'd2-cell-4', val: 0,
                refs: ['d2-cell-3', 'd2-c3-start'],
                q: '客3は <strong>60秒</strong> に到着して、<strong>60秒</strong> にすぐ開始できたニャ！じゃあ客3の「待ち時間（エ）」は何秒？',
                hint: '💡 計算式：<code>開始時刻 60 - 到着時刻 60 = ？</code>'
            },
            {
                id: 'd2-sc', cellId: 'd2-cell-sc', val: 'あき', isStr: true,
                refs: ['d2-c4-arr', 'd2-c3-end'],
                q: '次は客4だニャ！客4が来たのは <strong>95秒</strong>、前の客3が終わったのは <strong>90秒</strong>（もう5秒前に終わってる！）。窓口状態は？',
                hint: '💡 見比べ：到着 <code>95秒</code> ≧ 前客終了 <code>90秒</code> → レジは空っぽなので <strong>「あき」</strong> だニャ！'
            },
            {
                id: 'd2-5', cellId: 'd2-cell-5', val: 95,
                refs: ['d2-c4-arr', 'd2-c3-end'],
                q: 'レジは90秒から空いてたけど、客4が到着したのは <strong>95秒</strong>！到着する前には会計できないから「開始時刻（オ）」は何秒？',
                hint: '💡 公式：<code>max(自分の到着 95, 前客の終了 90)</code> ＝ 大きいほうの <strong>95</strong> だニャ！'
            },
            {
                id: 'd2-6', cellId: 'd2-cell-6', val: 125,
                refs: ['d2-cell-5'],
                q: '客4は <strong>95秒</strong> に開始して、サービス時間は <strong>30秒</strong> かかるニャ！「終了時刻（カ）」は何秒？',
                hint: '💡 計算式：<code>開始時刻 95 + サービス時間 30 = ？</code>'
            },
            {
                id: 'd2-7', cellId: 'd2-cell-7', val: 100,
                refs: ['d2-c4-arr', 'd2-c5-int'],
                q: 'いよいよ最後の客5！前の客4の到着（<strong>95秒</strong>）から、到着間隔（<strong>5秒</strong>）あとに来たニャ。「到着時刻（キ）」は何秒？',
                hint: '💡 計算式：<code>前客の到着 95 + 到着間隔 5 = ？</code>'
            },
            {
                id: 'd2-sd', cellId: 'd2-cell-sd', val: '待ち', isStr: true,
                refs: ['d2-cell-7', 'd2-cell-6'],
                q: '客5が来たのは <strong>100秒</strong>、前の客4が終わるのは <strong>125秒</strong>！まだ客4の会計中だから窓口状態はどっち？',
                hint: '💡 見比べ：到着 <code>100秒</code> ＜ 前客終了 <code>125秒</code> → まだ終わっていないので <strong>「待ち」</strong> だニャ！'
            },
            {
                id: 'd2-8', cellId: 'd2-cell-8', val: 125,
                refs: ['d2-cell-7', 'd2-cell-6'],
                q: '客5は100秒に来たけど、前の客4が終わる <strong>125秒</strong> まで待つニャ！客5の「開始時刻（ク）」は何秒？',
                hint: '💡 公式：<code>max(自分の到着 100, 前客の終了 125)</code> ＝ 大きいほうの <strong>125</strong> だニャ！'
            },
            {
                id: 'd2-9', cellId: 'd2-cell-9', val: 155,
                refs: ['d2-cell-8'],
                q: '客5は <strong>125秒</strong> に開始して、サービス時間は <strong>30秒</strong> かかるニャ！「終了時刻（ケ）」は何秒？',
                hint: '💡 計算式：<code>開始時刻 125 + サービス時間 30 = ？</code>'
            },
            {
                id: 'd2-10', cellId: 'd2-cell-10', val: 25,
                refs: ['d2-cell-7', 'd2-cell-8'],
                q: 'ラスト1マス！客5は <strong>100秒</strong> に到着して、<strong>125秒</strong> にレジ開始したニャ。「待ち時間（コ）」は何秒？',
                hint: '💡 計算式：<code>開始時刻 125 - 到着時刻 100 = ？</code>'
            }
        ];

        const isD2ItemCorrect = (item) => {
            const el = $id(item.id);
            if (!el) return false;
            return item.isStr
                ? el.value === item.val
                : (!Number.isNaN(parseInt(el.value, 10)) && parseInt(el.value, 10) === item.val);
        };

        // 埋まった分だけリアルタイムに伸びるミニタイムライン描画
        const renderD2MiniTimeline = () => {
            const wrap = $id('d2-tl-rows');
            if (!wrap) return;
            const maxT = 160;
            const pct = (v) => `${Math.max(0, Math.min(100, (v / maxT) * 100)).toFixed(2)}%`;

            const numVal = (id) => {
                const el = $id(id);
                if (!el || el.value === '') return null;
                const n = parseInt(el.value, 10);
                return Number.isNaN(n) ? null : n;
            };

            const rows = [
                { label: '客1', arr: 0, start: 0, end: 30 },
                { label: '客2', arr: 25, start: numVal('d2-1'), end: numVal('d2-2') },
                { label: '客3', arr: numVal('d2-3'), start: 60, end: 90 },
                { label: '客4', arr: 95, start: numVal('d2-5'), end: numVal('d2-6') },
                { label: '客5', arr: numVal('d2-7'), start: numVal('d2-8'), end: numVal('d2-9') }
            ];

            wrap.innerHTML = rows.map(r => {
                let bars = '';
                if (r.arr !== null && r.start !== null && r.start > r.arr && r.start <= maxT) {
                    const w = r.start - r.arr;
                    bars += `<div class="drill-tl-bar wait" style="left:${pct(r.arr)}; width:${pct(w)};" title="待ち${w}秒">${w >= 10 ? `待${w}` : ''}</div>`;
                }
                if (r.start !== null && r.end !== null && r.end > r.start && r.end <= maxT) {
                    const s = r.end - r.start;
                    bars += `<div class="drill-tl-bar serv" style="left:${pct(r.start)}; width:${pct(s)};" title="処理${r.start}〜${r.end}秒">${r.start}→${r.end}</div>`;
                }
                return `
                    <div class="drill-tl-row">
                        <span>${r.label}</span>
                        <div class="drill-tl-track">${bars}</div>
                    </div>
                `;
            }).join('');
        };

        const tutorState = { active: false, idx: 0, usedAutoFill: 0 };

        const clearD2Highlights = () => {
            document.querySelectorAll('#d2-table td.drill-ref, #d2-table td.drill-focus').forEach(td => {
                td.classList.remove('drill-ref', 'drill-focus');
            });
        };

        const closeD2Tutor = () => {
            tutorState.active = false;
            clearD2Highlights();
            const box = $id('d2-tutor-box');
            if (box) box.classList.remove('active');
            const toggleBtn = $id('btn-d2-tutor-toggle');
            if (toggleBtn) toggleBtn.textContent = '🤝 一緒に解く（お助けガイド）';
        };

        const completeStage2 = (viaTutor = false) => {
            drill.cleared[2] = true;
            closeD2Tutor();
            audio.playSuccess();
            const extra = viaTutor
                ? (tutorState.usedAutoFill > 0
                    ? `（ガイドと一緒に全14マス完走！次はガイドなしで自力でも挑戦してみよう！）`
                    : `（ガイドの問いかけをヒントに全14マス自力クリア！すごいニャ！）`)
                : '';
            showFeedback('d2-feedback', `🎉 <strong>ステージ2完全正解！</strong> ${extra}客3は「到着60秒＝前客終了60秒」なので待ち0秒（あき）、客5は「到着100秒＜前客終了125秒」なので25秒待ち！次はステージ3へ！`, true);
            const t2 = $id('drill-tab-2');
            if (t2) t2.textContent = '✅ ② シミュレーション表';
            renderD2MiniTimeline();
            checkAllDrillsDone();
            setTimeout(() => switchDrillTab(3), 1100);
        };

        const renderD2TutorStep = () => {
            if (!tutorState.active) return;
            clearD2Highlights();

            // すでに正解済みのマスはスキップして未解決の最初のマスへ
            while (tutorState.idx < d2Spec.length && isD2ItemCorrect(d2Spec[tutorState.idx])) {
                const doneEl = $id(d2Spec[tutorState.idx].id);
                if (doneEl) {
                    doneEl.classList.add('ok');
                    doneEl.classList.remove('ng');
                }
                tutorState.idx++;
            }

            if (tutorState.idx >= d2Spec.length) {
                completeStage2(true);
                return;
            }

            const step = d2Spec[tutorState.idx];
            setText('d2-tutor-step', `ステップ ${tutorState.idx + 1} / ${d2Spec.length}`);
            setHtml('d2-tutor-q', step.q);
            const hintEl = $id('d2-tutor-hint');
            if (hintEl) {
                hintEl.innerHTML = step.hint;
                hintEl.classList.remove('show');
            }

            // 参照元セルを水色、今埋めるセルを黄色＋オレンジ枠で強調
            step.refs.forEach(rid => {
                const rTd = $id(rid);
                if (rTd) rTd.classList.add('drill-ref');
            });
            const fTd = $id(step.cellId);
            if (fTd) fTd.classList.add('drill-focus');

            const inp = $id(step.id);
            if (inp) {
                inp.focus({ preventScroll: true });
            }
            renderD2MiniTimeline();
        };

        const checkCurrentTutorCell = () => {
            if (!tutorState.active || tutorState.idx >= d2Spec.length) return;
            const step = d2Spec[tutorState.idx];
            const el = $id(step.id);
            if (!el) return;
            if (isD2ItemCorrect(step)) {
                el.classList.add('ok');
                el.classList.remove('ng');
                audio.playSuccess();
                hideFeedback('d2-feedback');
                tutorState.idx++;
                renderD2TutorStep();
            } else {
                el.classList.add('ng');
                el.classList.remove('ok');
                audio.playWrong();
                const hintEl = $id('d2-tutor-hint');
                if (hintEl) hintEl.classList.add('show');
            }
        };

        // ガイド起動・閉じる・チェック・ヒント・自動入力ボタン結線
        const tutorToggleBtn = $id('btn-d2-tutor-toggle');
        if (tutorToggleBtn) {
            tutorToggleBtn.addEventListener('click', () => {
                audio.playClick();
                if (tutorState.active) {
                    closeD2Tutor();
                } else {
                    tutorState.active = true;
                    tutorState.idx = 0;
                    const box = $id('d2-tutor-box');
                    if (box) box.classList.add('active');
                    tutorToggleBtn.textContent = '🤝 ガイド中（閉じる）';
                    renderD2TutorStep();
                }
            });
        }

        const tutorCloseBtn = $id('btn-d2-tutor-close');
        if (tutorCloseBtn) tutorCloseBtn.addEventListener('click', () => { audio.playClick(); closeD2Tutor(); });

        const tutorCheckBtn = $id('btn-d2-tutor-check');
        if (tutorCheckBtn) tutorCheckBtn.addEventListener('click', checkCurrentTutorCell);

        const tutorHintBtn = $id('btn-d2-tutor-hint');
        if (tutorHintBtn) {
            tutorHintBtn.addEventListener('click', () => {
                audio.playClick();
                const hintEl = $id('d2-tutor-hint');
                if (hintEl) hintEl.classList.add('show');
            });
        }

        const tutorFillBtn = $id('btn-d2-tutor-fill');
        if (tutorFillBtn) {
            tutorFillBtn.addEventListener('click', () => {
                if (!tutorState.active || tutorState.idx >= d2Spec.length) return;
                const step = d2Spec[tutorState.idx];
                const el = $id(step.id);
                if (!el) return;
                tutorState.usedAutoFill++;
                el.value = String(step.val);
                el.classList.add('ok');
                el.classList.remove('ng');
                audio.playScan();
                showFeedback('d2-feedback', `💡 <strong>答えを入力したよ（${step.val}）！</strong> ${step.hint}`, true);
                tutorState.idx++;
                renderD2TutorStep();
            });
        }

        // 各入力欄のリアルタイムタイムライン更新＆Enterキーでガイド判定
        d2Spec.forEach(item => {
            const el = $id(item.id);
            if (!el) return;
            el.addEventListener('input', renderD2MiniTimeline);
            el.addEventListener('change', renderD2MiniTimeline);
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && tutorState.active) {
                    e.preventDefault();
                    checkCurrentTutorCell();
                }
            });
        });

        renderD2MiniTimeline();

        const btnD2 = $id('btn-check-d2');
        if (btnD2) {
            btnD2.addEventListener('click', () => {
                let allOk = true;
                d2Spec.forEach(item => {
                    const el = $id(item.id);
                    if (!el) return;
                    const ok = isD2ItemCorrect(item);
                    el.classList.toggle('ok', ok);
                    el.classList.toggle('ng', !ok);
                    if (!ok) allOk = false;
                });
                renderD2MiniTimeline();
                if (allOk) {
                    completeStage2(false);
                } else {
                    audio.playWrong();
                    showFeedback('d2-feedback', '❌ 赤枠のセルを計算し直そう！迷ったら上の<strong>「🤝 一緒に解く（お助けガイド）」</strong>を押すと1マスずつ一緒に確認できるニャ！', false);
                }
            });
        }

        // ステージ3：考察5択（解説文のチグハグを数学的に100%正確に修正！）
        const d3Opts = [
            { text: '① 5人すべてのサービス完了までの全体時間は170秒以上である。', ok: false },
            { text: '② レジは0〜155秒のすべての時間帯でサービス中であり、空き時間はない。', ok: false },
            { text: '③ 待ち行列の最大の長さ（同時に待っている客の最大人数）は2人である。', ok: false },
            { text: '④ 待ち行列が発生した回数は、2回である。', ok: true },
            { text: '⑤ 5人目の終了までに待ち行列が発生していた合計時間は、のべ50秒間である。', ok: false }
        ];
        const d3Wrap = $id('d3-opts');
        if (d3Wrap) {
            d3Wrap.innerHTML = '';
            d3Opts.forEach(o => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'choice-btn';
                b.textContent = o.text;
                b.addEventListener('click', () => {
                    if (drill.cleared[3]) return;
                    if (o.ok) {
                        drill.cleared[3] = true;
                        audio.playSuccess();
                        b.classList.add('correct');
                        d3Wrap.querySelectorAll('button').forEach(x => { x.disabled = true; });
                        const t3 = $id('drill-tab-3');
                        if (t3) t3.textContent = '✅ ③ 結果の考察5択';
                        showFeedback('d3-feedback',
                            '🏆 <strong>ステージ3完全正解！</strong><br>' +
                            '・④ 正しい：客2（25〜30秒の5秒間）と客5（100〜125秒の25秒間）の<strong>計2回</strong>発生！<br>' +
                            '・①× 全体は155秒 ／ ②× 90〜95秒の5秒間はレジ空き ／ ③× 同時待ち最大1人 ／ ⑤× のべ待ち時間は5+25=30秒。',
                            true
                        );
                        // 直接ドリルへ飛んだ場合でも昇進試験を解放！
                        if (!drill.cleared[1] || !drill.cleared[2]) {
                            showFeedback('d3-feedback',
                                '✅ <strong>ステージ3正解！</strong> ステージ1・2も終わらせると昇進試験へ進めるよ！（上のタブから残りを仕上げよう）',
                                true
                            );
                        }
                        checkAllDrillsDone();
                    } else {
                        audio.playWrong();
                        b.classList.add('wrong');
                        b.disabled = true;
                        showFeedback('d3-feedback', '❌ ステージ2の表（0〜155秒、空き時間90〜95秒、待ちは客2の5秒と客5の25秒）と照らし合わせて再確認しよう！', false);
                    }
                });
                d3Wrap.appendChild(b);
            });
        }
    }

    /* ========================================================================
       フェーズ⑤：共通テスト実戦・店長昇進試験（全8問＋誤答のみ再特訓）
       ======================================================================== */
    const EXAM_QUESTIONS = [
        {
            tag: '確定的 vs 確率的モデル',
            text: 'コンビニの来店客の到着間隔を乱数で再現するシミュレーションは、どのモデルに分類され、どのような特徴を持つか。',
            opts: [
                '確率的モデルであり、結果が毎回変わるため複数回試行して傾向を見る。',
                '確定的モデルであり、乱数を使うため何度実行しても完全に同じ結果になる。',
                '確率的モデルであり、1回だけ実行すれば現実の未来を100%正確に予言できる。',
                '物理的モデルであり、必ず実物の店舗を建てて実験しなければ検証できない。'
            ],
            ans: 0,
            exp: '乱数を用いるモデルは「確率的モデル」です。試行ごとに結果が揺らぐため、多数回（または多数人数）シミュレーションして分布や平均の傾向をつかみます。'
        },
        {
            tag: '乱数変換（2025プレ模試 問1型）',
            text: '0以上1未満の一様乱数 r を用いて、60以上110未満の整数を等確率で生成する式 f(r) = floor(50 × r + 60) を作った（※ただし、floor(x) は x の小数点以下を切り捨てる関数とする）。r = 0.75 のとき f(r) の値はいくつか。',
            opts: [
                '87',
                '97',
                '98',
                '105'
            ],
            ans: 1,
            exp: '50 × 0.75 + 60 = 37.5 + 60 = 97.5。floor（小数点以下切り捨て）を適用すると 97 になります！なお、四捨五入にすると両端（60や110）の出る幅が半分になり等確率にならないため、乱数変換では切り捨てを使います。'
        },
        {
            tag: '累積確率表の境界判定',
            text: '累積確率表で「15秒：0.050以上 0.260未満」「30秒：0.260以上 0.640未満」と定義されている。発生した乱数がちょうど R = 0.260 のとき、到着間隔は何秒になるか。',
            opts: [
                '15秒（0.260未満に境界値0.260が含まれるため）',
                '30秒（0.260以上に境界値0.260が含まれるため）',
                '22.5秒（15秒と30秒の中間の平均値になるため）',
                'エラー（境界値は無効として乱数を引き直すため）'
            ],
            ans: 1,
            exp: '「未満」はその数を含まず、「以上」はその数を含みます。よって R = 0.260 は確実に「30秒（0.260以上 0.640未満）」へ分類されます！'
        },
        {
            tag: '待ち行列の計算公式（教科書p.186）',
            text: 'レジ1台のシミュレーションで、客kの到着時刻を A、直前の客(k-1)のサービス終了時刻を E とする。客kのサービス開始時刻を表す式として正しいものはどれか。',
            opts: [
                'A + E（AとEの合計値）',
                'min(A, E)（AとEの小さいほう）',
                'max(A, E)（AとEの大きいほう）',
                '|A - E|（AとEの差の絶対値）'
            ],
            ans: 2,
            exp: '客が到着しても前客が終わっていなければ待つ（E）し、前客が既に終わっていれば到着と同時に開始（A）します。したがって常に大きいほう max(A, E) です！'
        },
        {
            tag: 'ガントチャートと行列人数（教科書p.33）',
            text: '横軸を時間、縦軸を客番号としたガントチャート（待ち時間と処理時間を色分けした帯グラフ）から、ある時刻 t における「待ち行列の長さ（並んでいる人数）」を読み取る方法として正しいものはどれか。',
            opts: [
                '時刻 t を縦に見て「待ち時間」の帯の本数を数える。',
                '横軸の最後の終了時刻を来店客の総数で割り算する。',
                'すべての客の「レジ処理時間」の帯の長さを合計する。',
                'ガントチャートから待ち行列の人数は一切読み取れない。'
            ],
            ans: 0,
            exp: '時刻 t の縦線上に重なっている「待ち時間」の帯の本数が、まさにその瞬間にレジ前で待っている客の人数（待ち行列の長さ）です！'
        },
        {
            tag: '並列並び vs フォーク並び（2025プレ模試 問4型）',
            text: 'レジまでの移動時間を無視できるとき、複数レジにおける「並列並び（レジごと）」と「フォーク並び（1列）」の比較結果として最も適切な記述はどれか。',
            opts: [
                'フォーク並びは平均がほぼ同じだが、所要時間のばらつきが小さくなる。',
                'フォーク並びは並列並びと比べて、平均所要時間が必ず半分以下に縮まる。',
                '並列並びのほうが、後から到着した客が先に会計を終える追い越しが起きにくい。',
                'レジが1台しかない場合でも、フォーク並びに変えるだけで待ち時間が大きく減る。'
            ],
            ans: 0,
            exp: '待ち行列理論＆2025プレ模試の重要ポイント！移動時間を無視すれば平均所要時間は同等ですが、フォーク並びは分布が山型にまとまり分散・最大待ち時間・不公平感が激減します。'
        },
        {
            tag: 'モデル改良（2025プレ模試 問5型）',
            text: 'フォーク並びのシミュレーション表に「先頭の客がレジまで移動するのに5秒かかる」という現実条件を反映させたい。正しい修正方法はどれか。',
            opts: [
                '計算済みの「所要時間」の列だけに一律で5秒を足し合わせる。',
                'すべての客の「到着時刻」の列に一律で5秒を足して再計算する。',
                '「サービス開始時刻」に5秒を加えて後続への波及も再計算する。',
                'シミュレーションする客の総数をあらかじめ5人減らして計算する。'
            ],
            ans: 2,
            exp: '所要時間列だけに+5しても次の客の待ちへの連鎖が反映されません。開始時刻（または処理・終了時刻）へ組み込んで再計算するのが正しいモデル改良です！'
        },
        {
            tag: 'シミュレーションと経営最適化',
            text: 'レジ台数を1台→2台→3台と増やしてシミュレーションした結果、2台→3台では待ち時間の減少幅がごくわずかで、増設コストだけが大きく増えた。この結果に基づく適切な判断はどれか。',
            opts: [
                '待ち時間を0.0秒にするため、コストを一切無視してレジを10台に増やすべきである。',
                '待ち時間削減の効果と増設コストのバランスを考慮し、費用対効果の高い2台構成を選ぶ。',
                'レジを増やしても1回だけシミュレーションして結果が変わらなければモデル自体を削除する。',
                'シミュレーション結果と現実が一致しない可能性があるため、データを見ずに勘で決定する。'
            ],
            ans: 1,
            exp: '限界効用（追加投資に対する効果の伸び）とコストのバランスを見極めて最適解を判断することこそ、モデル化とシミュレーションの本来の目的です！'
        }
    ];

    const exam = {
        queue: [],
        ansSlots: [],
        pos: 0,
        wrongSet: new Set(),
        correctInRun: 0,
        locked: false
    };

    function startExam(retryOnly = false) {
        exam.queue = retryOnly
            ? Array.from(exam.wrongSet).sort((a, b) => a - b)
            : EXAM_QUESTIONS.map((_, i) => i);
        exam.ansSlots = buildBalancedSlots(exam.queue.length, 4);
        exam.pos = 0;
        exam.correctInRun = 0;
        if (!retryOnly) exam.wrongSet.clear();

        setText('p5-mode-badge', retryOnly ? `🔁 誤答のみ再特訓（${exam.queue.length}問）` : '全8問・通常試験');
        const qA = $id('exam-question-area');
        const sA = $id('exam-summary-area');
        if (qA) qA.style.display = 'block';
        if (sA) sA.style.display = 'none';

        renderExamQ();
    }

    function buildExamVisual(qIdx) {
        if (qIdx === 0) {
            return `<svg viewBox="0 0 540 88" role="img" aria-label="確定的モデルと確率的モデルの比較図">
                <rect x="14" y="14" width="246" height="60" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
                <text x="137" y="37" font-size="11.5" font-weight="900" fill="#7DD3FC" text-anchor="middle">確定的モデル</text><text x="137" y="57" font-size="10" fill="#CBD5E1" text-anchor="middle">同じ条件なら毎回同じ結果</text>
                <rect x="280" y="14" width="246" height="60" rx="8" fill="#1E293B" stroke="#F472B6" stroke-width="1.6"/>
                <text x="403" y="37" font-size="11.5" font-weight="900" fill="#F9A8D4" text-anchor="middle">確率的モデル（乱数）</text><text x="403" y="57" font-size="10" fill="#CBD5E1" text-anchor="middle">来店間隔が毎回ゆらぐ</text>
            </svg>`;
        }
        if (qIdx === 1) {
            return `<svg viewBox="0 0 540 86" role="img" aria-label="一様乱数の範囲変換パイプライン図">
                <rect x="12" y="20" width="118" height="44" rx="7" fill="#1E293B" stroke="#38BDF8"/><text x="71" y="46" font-size="11" font-weight="900" fill="#7DD3FC" text-anchor="middle">0 ≦ r ＜ 1</text>
                <text x="146" y="46" font-size="11" fill="#FACC15" text-anchor="middle">×50→</text>
                <rect x="164" y="20" width="118" height="44" rx="7" fill="#1E293B" stroke="#22C55E"/><text x="223" y="46" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">0 ≦ x ＜ 50</text>
                <text x="298" y="46" font-size="11" fill="#FACC15" text-anchor="middle">+60→</text>
                <rect x="316" y="20" width="118" height="44" rx="7" fill="#1E293B" stroke="#FACC15"/><text x="375" y="46" font-size="11" font-weight="900" fill="#FEF08A" text-anchor="middle">60 ≦ y ＜ 110</text>
                <text x="454" y="46" font-size="11" fill="#F472B6" text-anchor="middle">floor→</text>
                <rect x="472" y="20" width="56" height="44" rx="7" fill="#4A044E" stroke="#F472B6"/><text x="500" y="46" font-size="10.5" font-weight="900" fill="#FFF" text-anchor="middle">整数</text>
            </svg>`;
        }
        if (qIdx === 2) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="累積確率表の境界判定数直線図">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">累積確率バー（未満 vs 以上 の境界チェック）</text>
                <rect x="20" y="34" width="180" height="26" fill="#0284C7" stroke="#FFF" stroke-width="1.5"/><text x="110" y="51" font-size="11" font-weight="900" fill="#FFF" text-anchor="middle">15秒 (0.050〜0.260未満)</text>
                <rect x="200" y="34" width="320" height="26" fill="#16A34A" stroke="#FFF" stroke-width="1.5"/><text x="360" y="51" font-size="11" font-weight="900" fill="#FFF" text-anchor="middle">30秒 (0.260以上〜0.640未満)</text>
                <line x1="200" y1="22" x2="200" y2="74" stroke="#FACC15" stroke-width="2.5"/>
                <text x="200" y="87" font-size="10.5" font-weight="900" fill="#FEF08A" text-anchor="middle">▲ R = 0.260（ちょうど境界）</text>
            </svg>`;
        }
        if (qIdx === 3) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="客kの到着時刻Aと前客終了時刻Eのタイムライン">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">サービス開始時刻のルール（どちらの時刻まで待つ？）</text>
                <line x1="28" y1="54" x2="512" y2="54" stroke="#64748B" stroke-width="2"/>
                <rect x="44" y="32" width="190" height="20" rx="4" fill="#38BDF8"/><text x="139" y="46" font-size="10" font-weight="900" fill="#03060C" text-anchor="middle">前客サービス中（終了 E）</text>
                <circle cx="150" cy="54" r="5" fill="#FACC15"/><text x="150" y="72" font-size="9.5" fill="#FEF08A" text-anchor="middle">客k到着 A (Eより早い)</text>
                <circle cx="234" cy="54" r="5" fill="#F472B6"/><text x="242" y="72" font-size="9.5" fill="#F9A8D4" text-anchor="middle">前客終了 E</text>
                <rect x="234" y="32" width="180" height="20" rx="4" fill="#22C55E"/><text x="324" y="46" font-size="10" font-weight="900" fill="#03060C" text-anchor="middle">客kサービス開始 →</text>
            </svg>`;
        }
        if (qIdx === 4) {
            return `<svg viewBox="0 0 540 104" role="img" aria-label="ガントチャートと時刻tでの待ち人数">
                <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">ガントチャート（緑＝待ち / 白＝レジ対応）</text>
                <rect x="60" y="28" width="100" height="14" fill="#FFFFFF"/><text x="48" y="39" font-size="9.5" fill="#E2E8F0" text-anchor="end">客1</text>
                <rect x="85" y="46" width="75" height="14" fill="#22C55E"/><rect x="160" y="46" width="90" height="14" fill="#FFFFFF"/><text x="48" y="57" font-size="9.5" fill="#E2E8F0" text-anchor="end">客2</text>
                <rect x="115" y="64" width="135" height="14" fill="#22C55E"/><rect x="250" y="64" width="80" height="14" fill="#FFFFFF"/><text x="48" y="75" font-size="9.5" fill="#E2E8F0" text-anchor="end">客3</text>
                <line x1="140" y1="24" x2="140" y2="88" stroke="#FACC15" stroke-width="2" stroke-dasharray="4 3"/>
                <text x="140" y="99" font-size="10" font-weight="900" fill="#FEF08A" text-anchor="middle">時刻 t（緑が何本？）</text>
            </svg>`;
        }
        if (qIdx === 5) {
            return `<svg viewBox="0 0 540 96" role="img" aria-label="並列並びとフォーク並びの2レーン図">
                <rect x="14" y="12" width="246" height="72" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
                <text x="137" y="29" font-size="11" font-weight="900" fill="#7DD3FC" text-anchor="middle">並列並び（レジ別に列）</text>
                <text x="137" y="49" font-size="10" fill="#E2E8F0" text-anchor="middle">○○○ → [レジ1]</text>
                <text x="137" y="67" font-size="10" fill="#E2E8F0" text-anchor="middle">○　　 → [レジ2]</text>
                <rect x="280" y="12" width="246" height="72" rx="8" fill="#1E293B" stroke="#22C55E" stroke-width="1.6"/>
                <text x="403" y="29" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">フォーク並び（1列から分岐）</text>
                <text x="403" y="57" font-size="10" fill="#E2E8F0" text-anchor="middle">○○○○ → 空いた[レジ1/2]</text>
            </svg>`;
        }
        if (qIdx === 6) {
            return `<svg viewBox="0 0 540 88" role="img" aria-label="フォーク並びでレジ移動5秒を追加したモデル図">
                <rect x="18" y="24" width="150" height="40" rx="6" fill="#38BDF8"/><text x="93" y="48" font-size="10.5" font-weight="900" fill="#03060C" text-anchor="middle">前客のレジ終了 (E)</text>
                <text x="184" y="48" font-size="12" font-weight="900" fill="#FACC15" text-anchor="middle">＋</text>
                <rect x="200" y="24" width="120" height="40" rx="6" fill="#FACC15"/><text x="260" y="48" font-size="10.5" font-weight="900" fill="#03060C" text-anchor="middle">移動時間 (5秒)</text>
                <text x="336" y="48" font-size="12" font-weight="900" fill="#22C55E" text-anchor="middle">→</text>
                <rect x="352" y="24" width="170" height="40" rx="6" fill="#064E3B" stroke="#22C55E" stroke-width="1.8"/><text x="437" y="48" font-size="10.5" font-weight="900" fill="#86EFAC" text-anchor="middle">次客の開始可能時刻</text>
            </svg>`;
        }
        return `<svg viewBox="0 0 540 100" role="img" aria-label="レジ台数と待ち時間およびコストのトレードオフ図">
            <text x="14" y="18" font-size="11" font-weight="900" fill="#BAE6FD">レジ台数と「待ち時間」「コスト」のバランス</text>
            <line x1="40" y1="76" x2="500" y2="76" stroke="#64748B" stroke-width="1.5"/>
            <polyline points="90,26 270,58 450,64" fill="none" stroke="#22D3EE" stroke-width="3"/><text x="458" y="61" font-size="10" font-weight="800" fill="#7DD3FC">待ち時間</text>
            <polyline points="90,68 270,50 450,30" fill="none" stroke="#F472B6" stroke-width="3"/><text x="458" y="29" font-size="10" font-weight="800" fill="#F9A8D4">コスト</text>
            <text x="90" y="92" font-size="10" fill="#CBD5E1" text-anchor="middle">1台</text><text x="270" y="92" font-size="10" font-weight="900" fill="#FEF08A" text-anchor="middle">2台</text><text x="450" y="92" font-size="10" fill="#CBD5E1" text-anchor="middle">3台</text>
        </svg>`;
    }

    function renderExamQ() {
        const qIdx = exam.queue[exam.pos];
        const q = EXAM_QUESTIONS[qIdx];
        if (!q) return;
        exam.locked = false;

        setText('exam-progress-text', `第 ${exam.pos + 1} 問 / 全 ${exam.queue.length} 問`);
        setText('exam-score-text', `今回正解：${exam.correctInRun} / ${exam.queue.length}`);
        setText('exam-q-tag', `Q${qIdx + 1}：${q.tag}`);
        setText('exam-q-text', q.text);
        const qTextEl = $id('exam-q-text');
        if (qTextEl && qTextEl.parentNode) {
            let visEl = document.getElementById('exam-q-visual');
            if (!visEl) {
                visEl = document.createElement('div');
                visEl.id = 'exam-q-visual';
                visEl.className = 'exam-q-visual';
                qTextEl.insertAdjacentElement('afterend', visEl);
            }
            visEl.innerHTML = buildExamVisual(qIdx);
        }
        hideFeedback('exam-q-feedback');

        const nr = $id('exam-next-row');
        if (nr) nr.style.display = 'none';

        const optsEl = $id('exam-q-opts');
        if (!optsEl) return;
        optsEl.innerHTML = '';

        const targetSlot = exam.ansSlots[exam.pos] ?? Math.floor(Math.random() * q.opts.length);
        const { ordered, ansIdx } = buildBalancedExamOptions(q, targetSlot);

        ordered.forEach((txt, oIdx) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn';
            b.textContent = `${oIdx + 1}. ${txt}`;
            b.addEventListener('click', () => {
                if (exam.locked) return;
                exam.locked = true;
                const isOk = oIdx === ansIdx;
                optsEl.querySelectorAll('button').forEach((x, i) => {
                    x.disabled = true;
                    if (i === ansIdx) x.classList.add('correct');
                    else if (i === oIdx && !isOk) x.classList.add('wrong');
                });

                if (isOk) {
                    exam.correctInRun++;
                    exam.wrongSet.delete(qIdx);
                    audio.playSuccess();
                    addCrtScore(700, 'HIT +700');
                    showFeedback('exam-q-feedback', `✅ <strong>正解！</strong> ${q.exp}`, true);
                } else {
                    exam.wrongSet.add(qIdx);
                    audio.playWrong();
                    showFeedback('exam-q-feedback', `❌ <strong>不正解！</strong> ${q.exp}`, false);
                }

                setText('exam-score-text', `今回正解：${exam.correctInRun} / ${exam.queue.length}`);
                const nxt = $id('btn-exam-next');
                if (nxt) nxt.textContent = exam.pos < exam.queue.length - 1 ? '次の問題へ →' : '採点結果を見る →';
                if (nr) nr.style.display = 'flex';
            });
            optsEl.appendChild(b);
        });
    }

    function finishExamRun() {
        const qA = $id('exam-question-area');
        const sA = $id('exam-summary-area');
        if (qA) qA.style.display = 'none';
        if (sA) sA.style.display = 'block';

        state.completed.phase5 = true;
        updateStepper();

        const rem = exam.wrongSet.size;
        const btns = $id('exam-summary-btns');
        if (!btns) return;
        btns.innerHTML = '';

        if (rem === 0) {
            state.examPerfect = true;
            audio.playFanfare();
            setText('exam-summary-icon', '🏆');
            setText('exam-summary-title', '店長昇進試験 全8問コンプリート！！');
            setText('exam-summary-desc', '待ち行列とシミュレーションを完全制覇したニャ！経営レポートと「あいことば」を受け取ろう！');

            const goClear = document.createElement('button');
            goClear.type = 'button';
            goClear.className = 'btn-primary pulse-cta';
            goClear.textContent = '🧾 経営レポート ＆ あいことばを受け取る →';
            goClear.addEventListener('click', openClearScreen);
            btns.appendChild(goClear);
        } else {
            audio.playClick();
            setText('exam-summary-icon', '📋');
            setText('exam-summary-title', `今回 ${exam.correctInRun} / ${exam.queue.length} 問正解（残りミス ${rem} 問）`);
            setText('exam-summary-desc', `間違えた ${rem} 問だけサクッと再特訓してS級店長を狙うか、そのままクリア画面へ進めるニャ！`);

            const retryBtn = document.createElement('button');
            retryBtn.type = 'button';
            retryBtn.className = 'btn-crimson pulse-cta';
            retryBtn.textContent = `🔁 間違えた ${rem} 問だけ再特訓する`;
            retryBtn.addEventListener('click', () => {
                audio.playClick();
                startExam(true);
            });
            btns.appendChild(retryBtn);

            const goClear = document.createElement('button');
            goClear.type = 'button';
            goClear.className = 'btn-lime';
            goClear.textContent = '🧾 このまま経営レポート＆あいことばへ →';
            goClear.addEventListener('click', openClearScreen);
            btns.appendChild(goClear);
        }
    }

    function initPhase5() {
        const nxt = $id('btn-exam-next');
        if (nxt) {
            nxt.addEventListener('click', () => {
                audio.playClick();
                if (exam.pos < exam.queue.length - 1) {
                    exam.pos++;
                    renderExamQ();
                } else {
                    finishExamRun();
                }
            });
        }
    }

    /* ===== クリア画面 ===== */
    function openClearScreen() {
        showScreen('clear');
        addCrtScore(1000, 'ALL CLEAR');
        audio.playFanfare();
        setText('receipt-sd-diff', state.lastSdSummary);
        setText('receipt-drill-status', (drill.cleared[1] && drill.cleared[2] && drill.cleared[3]) ? '全3ステージ完全制覇' : '一部スキップ');
        setText('receipt-exam-status', state.examPerfect ? '全8問コンプリート！' : '昇進試験クリア');
        setText('receipt-rank-val', state.examPerfect ? '👑 S級シミュレーション極み店長' : '🌟 A級まぐろマート店長');
    }

    /* ===== グローバル制御・初期化 ===== */
    function bindGlobalControls() {
        const bgmBtn = $id('btn-bgm');
        if (bgmBtn) bgmBtn.addEventListener('click', () => audio.toggleBgm(bgmBtn));

        const seBtn = $id('btn-se');
        if (seBtn) seBtn.addEventListener('click', () => audio.toggleSe(seBtn));

        const openTora = () => {
            audio.playClick();
            if (toraModal) toraModal.open(0);
        };
        ['btn-tora', 'btn-title-tora', 'btn-clear-tora'].forEach(id => {
            const b = $id(id);
            if (b) b.addEventListener('click', openTora);
        });

        const homeBtn = $id('btn-home');
        if (homeBtn) homeBtn.addEventListener('click', () => { audio.playClick(); showScreen('title'); });

        const startBtn = $id('btn-start-game');
        if (startBtn) startBtn.addEventListener('click', () => { audio.playChime(); showScreen('phase1'); });

        const directDrill = $id('btn-direct-drill');
        if (directDrill) directDrill.addEventListener('click', () => { audio.playClick(); showScreen('phase4'); });

        const clearDrill = $id('btn-clear-drill');
        if (clearDrill) clearDrill.addEventListener('click', () => { audio.playClick(); showScreen('phase4'); });

        document.querySelectorAll('#phase-stepper .step-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                const target = pill.dataset.step;
                if (!state.unlocked[target]) return;
                audio.playClick();
                if (target === 'phase5') startExam(false);
                showScreen(target);
            });
        });

        const to2 = $id('btn-to-phase2');
        if (to2) to2.addEventListener('click', () => { audio.playClick(); showScreen('phase2'); });

        const to3 = $id('btn-to-phase3');
        if (to3) to3.addEventListener('click', () => { audio.playClick(); showScreen('phase3'); });

        const to4 = $id('btn-to-phase4');
        if (to4) to4.addEventListener('click', () => { audio.playClick(); showScreen('phase4'); });

        const to5 = $id('btn-to-phase5');
        if (to5) to5.addEventListener('click', () => { audio.playClick(); startExam(false); showScreen('phase5'); });

        const copyBtn = $id('btn-copy-keyword');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const el = $id('keyword-val');
                const toast = $id('keyword-toast');
                if (!el) return;
                const txt = el.textContent.trim();
                audio.playSuccess();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(txt).catch(() => {});
                }
                if (toast) toast.textContent = '✅ コピーしたニャ！Google Classroomに貼り付けて提出して、定時退勤するニャ！';
            });
        }

        const replayBtn = $id('btn-replay-all');
        if (replayBtn) {
            replayBtn.addEventListener('click', () => {
                audio.playClick();
                window.location.reload();
            });
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        bindGlobalControls();
        initPhase1();
        initPhase2();
        initPhase3();
        initPhase4();
        initPhase5();
        updateStepper();
        addCrtScore(0, 'STANDBY');
    });
})();
