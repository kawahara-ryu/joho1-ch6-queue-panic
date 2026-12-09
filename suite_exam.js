/**
 * 共通テスト実戦演習 ＆ LegoSuite 全マシマシ統合モジュール
 * 対象: （6章体験型）ねこコンビニ・行列パニック
 */
(function initCh6QueueSuite() {
    if (typeof LegoSuite === 'undefined') return;

    const sound = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : null;
    const APP_ID = 'ch6-queue';
    const PASSCODE = '乱数に裏切られてちゅ〜る暴動が起きた猫';

    let suiteScore = 0;
    const syncStampIfReady = () => {
        if (typeof LegoUI !== 'undefined' && LegoUI.recordStamp) {
            LegoUI.recordStamp(APP_ID, {
                title: 'ねこコンビニ・行列パニック',
                chapter: 6,
                charName: 'バイト店長ねこ',
                bestScore: Math.max(1800, suiteScore),
                rank: suiteScore >= 2400 ? 'SSS' : 'AAA',
                passcode: PASSCODE
            });
        }
    };

    const suite = LegoSuite.create({
        appId: APP_ID,
        appTitle: 'ねこコンビニ・行列パニック',
        chapter: 6,
        unitTitle: '待ち行列シミュレーション（ガントチャート・並列vsフォーク）',
        charName: '1P バイト店長ねこ',
        mascotSrc: './avatar_clerk.svg',
        mascotQuote: 'ワンオペレジで暴動が起きる前に、ガントチャートとフォーク並びで最適化するニャ！',
        passcode: PASSCODE,
        sound,
        getScore: () => suiteScore,
        addScore: (pts) => {
            suiteScore += pts;
            if (suiteScore >= 1200) syncStampIfReady();
        },
        onMiss: () => {},
        jobLadder: [
            { minScore: 0, title: 'ワンオペ見習い猫' },
            { minScore: 1000, title: 'レジ待ち解析主任' },
            { minScore: 2200, title: 'フォーク並び改革店長' },
            { minScore: 3400, title: 'S級シミュレーション統括' }
        ],
        cramFormulas: [
            { head: '会計開始時刻の公式', body: '開始時刻 ＝ MAX(客の到着時刻, 前の客の終了時刻)（空き待ち必須！）' },
            { head: '待ち時間＆終了時刻', body: '待ち時間 ＝ 開始時刻 − 到着時刻 ／ 終了時刻 ＝ 開始時刻 ＋ 会計時間' },
            { head: '累積確率と乱数区間', body: '確率 0.5 / 0.3 / 0.2 → 乱数区間 [0,0.5), [0.5,0.8), [0.8,1.0) で割当！' },
            { head: '並列 vs フォーク並び', body: 'フォーク並び(1列待機)はレジの遊休を防ぎ、待ち時間の偏り・不公平を減らす！' }
        ],
        diagnoseMistake: (q) => {
            if (['ア', 'イ', 'ウ', 'エ'].includes(q.label)) {
                return { id: 'queue_trace', name: '開始・終了・待ち時間ズレ症', tip: '「前の客がまだ会計中」なら即開始できない！MAX(到着, 前終了)が鉄則！' };
            }
            if (['オ', 'カ'].includes(q.label)) {
                return { id: 'fork_trade', name: 'フォーク並び＆トレードオフ見落とし病', tip: 'フォーク並びは公平性＆最大待ち時間改善！レジ増設はコストとの兼ね合い！' };
            }
            return { id: 'cum_prob', name: '累積確率区間の境界ミス症', tip: '各確率を順に足し上げた累積値（0.5→0.8→1.0）で乱数区間を区切る！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：レジ1台ガントチャート ＆ 待ち時間トレース',
                badge: '待ち行列トレース表・タイムラインSVG（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：会計開始時刻', body: '<code>開始時刻 ＝ MAX(到着時刻, 前の客の終了時刻)</code>！遅い方を選ぶ！' },
                    { head: 'STEP 2：待ち＆終了時刻', body: '<code>待ち時間 ＝ 開始 − 到着</code>（図1の赤帯）、<code>終了 ＝ 開始 ＋ 会計時間</code>！' },
                    { head: 'STEP 3：累積確率で乱数割当', body: '0.5 / 0.3 / 0.2 → 累積 0.5 / 0.8 / 1.0。r=0.65 は 0.5〜0.8 の区間（3分）！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        <strong>表1</strong>と<strong>図1</strong>は、レジ1台のコンビニで4名の客を処理する待ち行列シミュレーションの記録である。客2は時刻2に到着したが客1の会計が時刻4まで続くため、客2の会計開始時刻は <span class="ls-blank-chip" id="ls-chip-0">ア</span> 分となり、待ち時間は <span class="ls-blank-chip" id="ls-chip-1">イ</span> 分となる。客3の会計終了時刻は <span class="ls-blank-chip" id="ls-chip-2">ウ</span> 分である。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🏪 表1：レジ1台待ち行列トレース表（単位：分）＆ 図1：タイムライン（ガントチャート）</div>
                        <div class="ls-img-figure">
                            <img src="./hero_mart.svg" alt="ねこコンビニ 行列パニック" class="ls-img-thumb">
                            <div style="flex:1;min-width:220px;">
                                <table class="ls-table">
                                    <thead><tr><th>客</th><th>到着</th><th>会計</th><th>開始</th><th>終了</th><th>待ち</th></tr></thead>
                                    <tbody>
                                        <tr><td>客1</td><td>0</td><td>4</td><td>0</td><td>4</td><td>0</td></tr>
                                        <tr><td>客2</td><td>2</td><td>3</td><td class="hl-blank">［ア］</td><td>7</td><td class="hl-blank">［イ］</td></tr>
                                        <tr><td>客3</td><td>5</td><td>2</td><td>7</td><td class="hl-blank">［ウ］</td><td>2</td></tr>
                                        <tr><td>客4</td><td>11</td><td>3</td><td class="hl-blank">［エ］</td><td>14</td><td>0</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <svg class="ls-svg-light" viewBox="0 0 460 112" style="margin-top:8px;" aria-label="待ち行列ガントチャート">
                            <line x1="54" y1="90" x2="438" y2="90" stroke="#334155" stroke-width="1.4"/>
                            <text x="54" y="104" text-anchor="middle" font-size="8.5" fill="#475569">0分</text>
                            <text x="108" y="104" text-anchor="middle" font-size="8.5" fill="#475569">2</text>
                            <text x="162" y="104" text-anchor="middle" font-size="8.5" fill="#475569">4</text>
                            <text x="243" y="104" text-anchor="middle" font-size="8.5" fill="#475569">7</text>
                            <text x="297" y="104" text-anchor="middle" font-size="8.5" fill="#475569">9</text>
                            <text x="351" y="104" text-anchor="middle" font-size="8.5" fill="#475569">11</text>
                            <text x="432" y="104" text-anchor="middle" font-size="8.5" fill="#475569">14分</text>
                            <text x="12" y="24" font-size="9.5" font-weight="800" fill="#0f172a">客1</text>
                            <rect x="54" y="12" width="108" height="16" rx="3" fill="#38bdf8" stroke="#0284c7"/>
                            <text x="108" y="23" text-anchor="middle" font-size="8.5" font-weight="800" fill="#0c4a6e">会計(0→4)</text>
                            <text x="12" y="45" font-size="9.5" font-weight="800" fill="#0f172a">客2</text>
                            <rect x="108" y="33" width="54" height="16" rx="3" fill="#fca5a5" stroke="#dc2626"/>
                            <text x="135" y="44" text-anchor="middle" font-size="8" font-weight="800" fill="#991b1b">待ち</text>
                            <rect x="162" y="33" width="81" height="16" rx="3" fill="#34d399" stroke="#059669"/>
                            <text x="202" y="44" text-anchor="middle" font-size="8.5" font-weight="800" fill="#064e3b">会計(4→7)</text>
                            <text x="12" y="66" font-size="9.5" font-weight="800" fill="#0f172a">客3</text>
                            <rect x="189" y="54" width="54" height="16" rx="3" fill="#fca5a5" stroke="#dc2626"/>
                            <text x="216" y="65" text-anchor="middle" font-size="8" font-weight="800" fill="#991b1b">待ち</text>
                            <rect x="243" y="54" width="54" height="16" rx="3" fill="#a78bfa" stroke="#7c3aed"/>
                            <text x="270" y="65" text-anchor="middle" font-size="8.5" font-weight="800" fill="#3b0764">会計(7→9)</text>
                            <text x="12" y="84" font-size="9.5" font-weight="800" fill="#0f172a">客4</text>
                            <rect x="351" y="72" width="81" height="16" rx="3" fill="#fbbf24" stroke="#d97706"/>
                            <text x="391" y="83" text-anchor="middle" font-size="8.5" font-weight="800" fill="#78350f">会計(11→14)</text>
                        </svg>
                    </div>

                    <p class="ls-passage-text">
                        続く客4は時刻11に到着し、その時点でレジはすでに空いているため、会計開始時刻は <span class="ls-blank-chip" id="ls-chip-3">エ</span> 分となる。つまり任意の客の会計開始時刻は、表計算の関数で表すと「自分の到着時刻」と「前の客の終了時刻」の <span class="ls-blank-chip" id="ls-chip-4">オ</span> 値をとる <code>MAX</code> 関数で計算できる。また、客の会計時間（2分:50%、3分:30%、4分:20%）を一様乱数 <code>r</code>（0≦r&lt;1）で決める場合、確率を順に足し合わせた <span class="ls-blank-chip" id="ls-chip-5">カ</span> 確率を用い、<code>r = 0.65</code> のときは会計時間 <span class="ls-blank-chip" id="ls-chip-6">キ</span> 分が割り当てられる。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：表1の客2（到着2分、客1終了4分）の会計開始時刻（分）', opts: ['4', '2', '3', '5'], ans: 0, hint: '客1が終わる時刻4分まではレジが使えないよ！', exp: 'MAX(到着2, 客1終了4) ＝ <strong>4分</strong> に客2の会計が始まります。' },
                    { label: 'イ', title: '空欄［イ］：表1の客2の待ち時間（開始時刻 − 到着時刻）（分）', opts: ['2', '0', '3', '4'], ans: 0, hint: '時刻2に到着して時刻4に開始なので 4 − 2 分！', exp: '待ち時間 ＝ 開始4分 − 到着2分 ＝ <strong>2分</strong> です。' },
                    { label: 'ウ', title: '空欄［ウ］：表1の客3（開始7分、会計時間2分）の会計終了時刻（分）', opts: ['9', '7', '8', '10'], ans: 0, hint: '開始時刻 7分 ＋ 会計時間 2分 を計算しよう！', exp: '7 ＋ 2 ＝ <strong>9分</strong> に客3の会計が終了します。' },
                    { label: 'エ', title: '空欄［エ］：表1の客4（到着11分、客3終了9分）の会計開始時刻（分）', opts: ['11', '9', '10', '14'], ans: 0, hint: '客3は9分に終了してレジは空いている！到着時刻11分に即開始！', exp: 'MAX(到着11, 客3終了9) ＝ <strong>11分</strong>（待ち時間0分）です。' },
                    { label: 'オ', title: '空欄［オ］：開始時刻＝MAX(到着時刻, 前の客の終了時刻) で取り出す値', opts: ['大きい方の', '小さい方の', '平均した', '差をとった'], ans: 0, hint: '「到着している」かつ「前客が終わっている」の両方が揃う遅い方の時刻！', exp: '遅い（<strong>大きい方の</strong>）時刻にならないと会計を始められないため MAX 関数を使います。' },
                    { label: 'カ', title: '空欄［カ］：一様乱数 r の区間を割り当てるために各確率を順に足し上げた値', opts: ['累積', '条件付き', '逆数', '二乗'], ans: 0, hint: '0.50 → 0.80 → 1.00 のように「積み重ねた」確率！', exp: '確率を先頭から足し合わせた<strong>累積</strong>確率で 0〜1 の乱数区間を区切ります。' },
                    { label: 'キ', title: '空欄［キ］：2分(50%), 3分(30%), 4分(20%) の累積割当で r=0.65 の会計時間（分）', opts: ['3', '2', '4', '5'], ans: 0, hint: '0≦r<0.5 が2分、0.5≦r<0.8 が3分、0.8≦r<1.0 が4分！', exp: 'r=0.65 は 0.50≦r<0.80 の区間に入るため、会計時間は <strong>3分</strong> になります。' }
                ]
            },
            {
                shortName: '類題2（応用）：並列並び vs フォーク並び ＆ レジ台数トレードオフ',
                badge: '並列vsフォーク図SVG・レジ台数コスト比較表（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：フォーク並びの利点', body: '1列から空いたレジへ進むため、窓口の<b>遊休時間</b>が減り、先着順で<b>公平性</b>が向上！' },
                    { head: 'STEP 2：トレードオフ最適化', body: '表1で「平均待ち3分以内・人件費最小」を満たすのは<b>2台（2.1分・2200円）</b>！' },
                    { head: 'STEP 3：最大待ち時間も監視', body: '平均が短くても1人だけ30分待つと炎上！<b>最大待ち時間</b>も必ずチェック！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        <strong>図1</strong>のように、複数のレジに対して客が1本の列で待ち、先頭の客から空いたレジへ順次案内される方式を <span class="ls-blank-chip" id="ls-chip-0">ア</span> 並びという。並列並びでは前の客が大量購入して詰まったときに別のレジが空いていても動けないが、この方式ではレジの <span class="ls-blank-chip" id="ls-chip-1">イ</span> 時間が減り、先着順が守られるため客の <span class="ls-blank-chip" id="ls-chip-2">ウ</span> が大きく改善する。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">⚖️ 図1：並列並び vs フォーク並び比較 ＆ 表1：レジ台数別シミュレーション（1000回平均）</div>
                        <div class="ls-fig-grid2">
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">図1：レジ2台の並び方2方式</div>
                                <svg class="ls-svg-light" viewBox="0 0 250 126" aria-label="並列並びとフォーク並び">
                                    <text x="10" y="16" font-size="9.5" font-weight="800" fill="#dc2626">■ 並列並び（運ゲー偏りあり）</text>
                                    <rect x="10" y="22" width="44" height="16" rx="3" fill="#fecaca" stroke="#dc2626"/><text x="32" y="33" text-anchor="middle" font-size="8.5" font-weight="800" fill="#991b1b">レジ1</text>
                                    <text x="62" y="34" font-size="9.5" fill="#dc2626">🐱(大量買い!) 🐱 🐱 🐱</text>
                                    <rect x="10" y="42" width="44" height="16" rx="3" fill="#e2e8f0" stroke="#64748b"/><text x="32" y="53" text-anchor="middle" font-size="8.5" font-weight="800" fill="#334155">レジ2</text>
                                    <text x="62" y="54" font-size="9" font-weight="700" fill="#64748b">(空きで遊休中…)</text>
                                    <text x="10" y="78" font-size="9.5" font-weight="800" fill="#047857">■ ［ア］並び（1列から空きへ）</text>
                                    <rect x="10" y="84" width="44" height="16" rx="3" fill="#bbf7d0" stroke="#16a34a"/><text x="32" y="95" text-anchor="middle" font-size="8.5" font-weight="800" fill="#14532d">レジ1</text>
                                    <rect x="10" y="104" width="44" height="16" rx="3" fill="#bbf7d0" stroke="#16a34a"/><text x="32" y="115" text-anchor="middle" font-size="8.5" font-weight="800" fill="#14532d">レジ2</text>
                                    <path d="M96 102 L58 92 M96 102 L58 112" stroke="#16a34a" stroke-width="2"/>
                                    <text x="102" y="106" font-size="9.5" font-weight="800" fill="#065f46">🐱←🐱←🐱←🐱(1列)</text>
                                </svg>
                            </div>
                            <div class="ls-fig-sub">
                                <div class="ls-fig-cap">表1：レジ台数ごとの比較結果</div>
                                <table class="ls-table">
                                    <thead><tr><th>レジ</th><th>平均待ち</th><th>最大待ち</th><th>1時間人件費</th></tr></thead>
                                    <tbody>
                                        <tr><td>1台</td><td>14.8分</td><td>32.0分</td><td>1,100円</td></tr>
                                        <tr><td class="hl-blank">2台</td><td>2.1分</td><td>6.5分</td><td>2,200円</td></tr>
                                        <tr><td>3台</td><td>0.4分</td><td>1.8分</td><td>3,300円</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        一方、<strong>表1</strong>は「1時間あたり平均待ち時間3分以内・コスト最小」を目標としたシミュレーション結果である。レジを増やすほど待ち時間は減るが人件費は増えるという <span class="ls-blank-chip" id="ls-chip-3">エ</span> の関係にあるため、条件を満たす最適な台数は <span class="ls-blank-chip" id="ls-chip-4">オ</span> 台と判断できる。なお、コンビニの実務では「平均待ち時間」だけでなく、クレーム発生に直結する <span class="ls-blank-chip" id="ls-chip-5">カ</span> 待ち時間も必ず併せて評価する。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：1列で並び、空いたレジへ先頭から案内する整列方式（図1下）', opts: ['フォーク', 'パラレル', 'ランダム', 'リング'], ans: 0, hint: '列の先頭が複数の窓口へフォークの先のように分岐する形！', exp: '1本の待機列から空いた複数窓口へ振り分ける方式を<strong>フォーク並び</strong>といいます。' },
                    { label: 'イ', title: '空欄［イ］：フォーク並びによって減らせる「客がいるのに窓口が止まっている時間」', opts: ['遊休', '残業', '圧縮', '通信'], ans: 0, hint: 'レジが仕事せず「遊んで休んでいる」無駄な時間のこと！', exp: 'フォーク並びは空いたレジへ即座に客を送れるため、窓口の<strong>遊休</strong>時間を減らせます。' },
                    { label: 'ウ', title: '空欄［ウ］：フォーク並びで「後から来た客に抜かされる」事態を防ぎ改善するもの', opts: ['公平性と待ちのばらつき', '商品1個あたりの単価', '店の床面積の広さ', '消費税の計算方式'], ans: 0, hint: '自分の列だけ遅くて隣の列がスイスイ進むイライラが消えるよ！', exp: '先着順が保たれるため<strong>公平性と待ちのばらつき</strong>が大きく改善されます。' },
                    { label: 'エ', title: '空欄［エ］：「待ち時間短縮」と「人件費削減」のように両立が難しい相反関係', opts: ['トレードオフ', 'シンメトリー', 'フィードフォワード', 'オーバーフロー'], ans: 0, hint: 'あちらを立てればこちらが立たず、の関係を指す頻出用語！', exp: '一方を改善すると他方が悪化する相反関係を<strong>トレードオフ</strong>といいます。' },
                    { label: 'オ', title: '空欄［オ］：表1で「平均待ち3分以内・人件費最小」を満たす最適なレジ台数', opts: ['2', '1', '3', '4'], ans: 0, hint: '1台は14.8分でNG、2台は2.1分でOK(2200円)、3台は0.4分だが3300円！', exp: '<strong>2台</strong>なら平均待ち2.1分（3分以内クリア）かつ3台より人件費が安いため最適です。' },
                    { label: 'カ', title: '空欄［カ］：平均待ち時間と併せてクレーム防止のため監視すべき極端な待ち指標', opts: ['最大', '最小', '負の', '文字'], ans: 0, hint: '「平均2分でも1人だけ30分待たされた」を防ぐための上限指標！', exp: '平均だけでは極端に長く待たされる客が見えないため、<strong>最大</strong>待ち時間も必ず評価します。' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'queue-rp1', tab: '答案1：前客無視スタートバグ', student: '🐱 パニック新入り猫の答案',
                intro: 'レジ1台しかないのに客1と客2を同時会計させている！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'レジは1台のみで、客1は時刻0分から時刻5分まで会計を行っているニャ。', isWrong: false },
                    { text: '客2は時刻3分に到着したので、そのまま時刻3分に会計開始・待ち時間0分にしたニャ！', isWrong: true },
                    { text: '正しくは MAX(到着3, 客1終了5) = 5分に開始（待ち時間2分）となるニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ レジ1台の開始時刻ルールをビシッと教えろ！',
                tsukkomiOpts: [
                    'レジ1台なら前客の終了を待つ！開始時刻＝MAX(到着, 前客終了)＝5分だ！',
                    '客2の会計開始は客1の到着時刻0分と同じにするのがルールだ！',
                    '客1の会計を時刻3分で強制終了させて客2を優先すれば待ち0分になる！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'queue_trace', name: '開始・終了・待ち時間ズレ症', tip: '開始時刻＝MAX(自分の到着時刻, 前の客の終了時刻)！' },
                exp: 'レジ1台では必ず <strong>MAX(到着時刻, 前の客の終了時刻)</strong> が会計開始時刻になります。'
            },
            {
                id: 'queue-rp2', tab: '答案2：1回だけの乱数で断定', student: '😎 楽観オーナー猫の答案',
                intro: 'たった1回のシミュレーション結果でレジ1台と決めてしまった！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '特売日の混雑を調べるため、乱数を使った待ち行列モデルを組んだニャ。', isWrong: false },
                    { text: '1回だけ実行して待ち0分だったので「特売日もレジ1台で絶対安全」と断定したニャ！', isWrong: true },
                    { text: '当日、到着が集中するパターンに当たって大行列パニックが発生したニャ…。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 確率的シミュレーションの鉄則でツッコめ！',
                tsukkomiOpts: [
                    '乱数シミュレーションは1回では偶然に偏る！多数回反復し平均と最大待ちを評価せよ！',
                    '乱数を全部 0.5 に固定して1回だけ回せばどんな日も完璧に予測できる！',
                    'シミュレーション回数が増えるほど誤差が大きくなるので1回がベストだ！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'cum_prob', name: '1回試行早合点病', tip: '確率的モデルは数百〜数千回実行し、平均・最大待ち・分布で判断！' },
                exp: '確率的シミュレーションは<strong>多数回試行</strong>し、平均値・最大値・分布でリスク幅を確認します。'
            },
            {
                id: 'queue-rp3', tab: '答案3：フォーク並び誤解事件', student: '🏪 早とちりバイト猫の答案',
                intro: 'フォーク並びの効果を盛大に勘違いしている！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'レジ2台の運用を並列並びからフォーク並びへ変更することにしたニャ。', isWrong: false },
                    { text: '並び方を変えたおかげで店員のスキャン速度も2倍になり1人の会計時間が半減するニャ！', isWrong: true },
                    { text: '実際にはレジの遊休時間削減と、待ち時間のばらつき・不公平感の解消が効果だニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ フォーク並びの本来のメリットを正しく直せ！',
                tsukkomiOpts: [
                    '会計処理時間自体は変わらない！フォーク並びの効果は遊休削減と待ち時間の公平化だ！',
                    'フォーク並びは必ず並列並びよりスペースが狭くて済むのが唯一の利点だ！',
                    'フォーク並びは常に並列並びより待ち時間が2倍に増えてしまう方式だ！'
                ],
                tsukkomiAns: 0,
                diag: { id: 'fork_trade', name: 'フォーク並び効果誤認病', tip: 'フォーク並び＝窓口の遊休削減＋先着順の公平性向上！' },
                exp: 'フォーク並びは処理速度を上げるのではなく、<strong>窓口の遊休を防ぎ先着順の公平性を保つ</strong>仕組みです。'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: '開始時刻', text: '到着3分・前客終了6分。レジ1台の開始時刻は？', o: ['6分', '3分', '9分', '4.5分'], a: 0 },
                { tag: '開始時刻', text: '到着8分・前客終了5分。レジ1台の開始時刻は？', o: ['8分', '5分', '13分', '3分'], a: 0 },
                { tag: '待ち時間', text: '到着2分・開始7分のとき、この客の待ち時間は？', o: ['5分', '9分', '2分', '7分'], a: 0 },
                { tag: '関数', text: 'レジ1台の開始時刻を求める表計算関数は？', o: ['MAX', 'MIN', 'AVERAGE', 'COUNT'], a: 0 },
                { tag: '整列方式', text: '1列から空いたレジへ進む整列方式は？', o: ['フォーク並び', '並列並び', '優先並び', '円形並び'], a: 0 },
                { tag: '意思決定', text: '待ち時間削減と人件費削減のような相反関係は？', o: ['トレードオフ', 'フィードバック', 'オーバーフロー', 'デッドロック'], a: 0 },
                { tag: '累積確率', text: '確率0.4と0.6を乱数rに割当て。r=0.35はどちら？', o: ['前者(0.4側)', '後者(0.6側)', 'エラー', '両方'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // 待ち計算', q: 'レジ1台で「到着時刻4分・前客終了7分」のとき、開始時刻と待ち時間は？', choices: ['① 開始4分・待ち0分', '② 開始7分・待ち3分', '③ 開始11分・待ち7分', '④ 開始7分・待ち4分'], ans: 1, exp: '開始＝MAX(4, 7)＝7分、待ち＝7−4＝3分！' },
            { badge: 'LIVE Q2 // 空きレジ', q: 'レジ1台で「到着時刻10分・前客終了6分」のとき、開始時刻と待ち時間は？', choices: ['① 開始6分・待ち4分', '② 開始10分・待ち0分', '③ 開始16分・待ち6分', '④ 開始10分・待ち4分'], ans: 1, exp: 'レジが空いているので到着時刻10分に即開始（待ち0分）！' },
            { badge: 'LIVE Q3 // 整列方式', q: '1列で並んで空いた複数レジへ順番に進む並び方を何という？', choices: ['① 並列並び', '② フォーク並び', '③ ラウンドロビン', '④ バブル並び'], ans: 1, exp: 'レジの遊休を防ぎ、待ち時間の不公平を解消する「フォーク並び」！' },
            { badge: 'LIVE Q4 // 相反関係', q: '待ち時間短縮と人件費削減のような両立しにくい相反関係を何という？', choices: ['① トレードオフ', '② シンプソン効果', '③ 大数の法則', '④ オーバーフロー'], ans: 0, exp: 'あちらを立てればこちらが立たず＝トレードオフ！' },
            { badge: 'LIVE Q5 // 累積確率', q: '2分(50%), 3分(30%), 4分(20%) の累積割当で乱数 r=0.85 は何分？', choices: ['① 2分', '② 3分', '③ 4分', '④ 該当なし'], ans: 2, exp: '累積境界 0.5 / 0.8 / 1.0 → 0.85 は 0.8〜1.0 なので 4分！' }
        ]
    });

    window.appExamSuite = suite;
    const bindBtns = () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
    };
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bindBtns);
    else bindBtns();
})();
