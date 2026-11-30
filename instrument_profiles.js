(() => {
  window.InstrumentProfiles = {
    bass: {
      auditionRiff: [[4,0,0,0.32],[4,0,0.36,0.16],[3,0,0.56,0.24],[3,2,0.84,0.22],[2,0,1.1,0.26],[2,2,1.4,0.45]], auditionGain: 0.65, wahFrequency: 500,
      circleGuide: `
          <summary>贝斯手实战：为什么五度圈直接对应贝斯指板与 Walking Bass？</summary>
          <p><strong>1. 琴弦即五度圈：</strong>标准五弦贝斯从高到低 <b>G → D → A → E → B</b> 正是五度圈顺时针连续五格；反过来从低音弦向高音弦 <b>B → E → A → D → G</b> 则是逆时针纯四度进行——流行与爵士最核心的 <b>iii–vi–ii–V–I</b> 套路在指板上只需垂直跨弦即可走完。</p>
          <p><strong>2. T / S / D 功能推进：</strong><span class="tag-t">T 主功能</span>稳住调性归属，<span class="tag-s">S 下属功能</span>制造离开家门的推进感，<span class="tag-d">D 属功能</span>通过三全音张力强烈指向主和弦。在 <b>Walking 趋近</b>模式下，每小节第 4 拍会自动生成下一小节根音上下半音的趋近音。</p>
`,
      progressionStyles: `
              <button type="button" data-style="root" aria-pressed="false">根音稳拍</button>
              <button type="button" data-style="root5" aria-pressed="false">根音+五度</button>
              <button type="button" data-style="arpeggio" aria-pressed="false">和弦琶音</button>
              <button type="button" data-style="walking" aria-pressed="true">Walking 趋近</button>
`, 
      effectDefaults: {"gate": {"name": "NOISE GATE", "values": {"threshold": -48.0, "attack": 8.0, "release": 160.0}}, "compressor": {"name": "COMPRESSOR", "values": {"threshold": -24.0, "ratio": 4.0, "attack": 10.0, "release": 250.0}}, "drive": {"name": "BASS DRIVE", "values": {"drive": 32.0, "tone": 2600.0, "level": 80.0}}, "fuzz": {"name": "BASS FUZZ", "values": {"sustain": 48.0, "tone": 1800.0, "level": 65.0}}, "eq": {"name": "4-BAND EQ", "values": {"bass": 0.0, "lowmid": 0.0, "highmid": 0.0, "treble": 0.0}}, "chorus": {"name": "BASS CHORUS", "values": {"rate": 1.1, "depth": 7.0, "mix": 28.0}}, "autowah": {"name": "AUTO WAH", "values": {"rate": 1.4, "sweep": 1200.0, "resonance": 7.0, "mix": 65.0}}, "phaser": {"name": "PHASER", "values": {"rate": 0.8, "depth": 520.0, "mix": 45.0}}, "tremolo": {"name": "TREMOLO", "values": {"rate": 4.0, "depth": 55.0}}, "delay": {"name": "DELAY", "values": {"time": 260.0, "feedback": 28.0, "mix": 20.0}}, "reverb": {"name": "ROOM REVERB", "values": {"decay": 1.5, "mix": 18.0}}, "amp": {"name": "BASS AMP 410", "values": {"gain": 3.5, "bass": 2.0, "mid": 0.0, "treble": 1.0, "presence": 0.0, "master": 55.0}}},
      id: 'bass', label: '电贝斯（Bass）',
      shortLabel: '电贝斯', defaultTuning: 'BEADG',
      frets: 24, minFrequency: 26, maxFrequency: 520,
      boardHeight: 350, boardTop: 52, boardBottom: 292,
      clef: 'bass', cabinet: '4×10',
      tunings: {
        EADG: {
          names: ['G', 'D', 'A', 'E'],
          indices: [7, 2, 9, 4],
          freqs: [98.0, 73.42, 55.0, 41.2],
          title: '4 弦标准 · EADG',
          toggle: '切换为五弦 Low-B'
        },
        BEADG: {
          names: ['G', 'D', 'A', 'E', 'B'],
          indices: [7, 2, 9, 4, 11],
          freqs: [98.0, 73.42, 55.0, 41.2, 30.87],
          title: '5 弦 Low-B · BEADG',
          toggle: '切换为四弦 EADG'
        },
        DADG: {
          names: ['G', 'D', 'A', 'D'],
          indices: [7, 2, 9, 2],
          freqs: [98.0, 73.42, 55.0, 36.71],
          title: '4 弦 Drop D · DADG',
          toggle: '切换为五弦 Low-B'
        },
        DGCF: {
          names: ['F', 'C', 'G', 'D'],
          indices: [5, 0, 7, 2],
          freqs: [87.31, 65.41, 49.0, 36.71],
          title: '4 弦降全音 · DGCF',
          toggle: '切换为五弦 Low-B'
        }
      }, chapters: (() => { const theoryChapters = [
        [
          '读谱与 TAB',
          `<h3>1. 贝斯读谱：五线谱、TAB 与节奏</h3>
          <p>低音谱号（F 谱号）告诉你音高和准确时值；TAB 六线/四线谱告诉你具体弦与品。四弦 TAB 从上到下依次对应高音弦到低音弦（G、D、A、E），数字代表品格，<b>0</b> 代表空弦。</p>
          <pre>  1 &amp; 2 &amp; 3 &amp; 4 &amp;\nG|----------------|\nD|------2---4-----|\nA|--2-4---4---2---|\nE|----------------|</pre>
          <h4>高效视奏顺序</h4>
          <p>拍号 → 曲速 → 节奏骨架 → 和弦根音 → 最顺手把位。不要只死记 TAB 数字：同一个音高在不同琴弦上的张力、音色厚度与换把连贯度截然不同。</p>`
        ],
        [
          '节奏与休止',
          `<h3>2. 节奏律动：四分、八分、十六分与休止控制</h3>
          <p>在 4/4 拍中，四分音符占 1 拍，八分占半拍，十六分占 1/4 拍。对贝斯而言，<b>何时止音（制音 Mute）与何时拨弦同等重要</b>——干净的休止才能给底鼓与军鼓留出冲击空间。</p>
          <pre>四分律动：   1   2   3   4\n八分推进：   1 &amp; 2 &amp; 3 &amp; 4 &amp;\n十六分放克： 1 e &amp; a 2 e &amp; a\n前十六后八： 1 e &amp;   （短促切入后稳住）</pre>
          <p>扒谱时先锁定每小节重拍低音落点与止音位置，再补充十六分幽灵音（Ghost Notes）与切分细节。</p>`
        ],
        [
          '指板音名记忆',
          `<h3>3. 指板音名坐标与八度几何</h3>
          <p>标准四弦空弦从低到高为 <b>E1 (41.2Hz)、A1 (55Hz)、D2 (73.4Hz)、G2 (98Hz)</b>；五弦 Low-B 增加 <b>B0 (30.87Hz)</b>。每上移一品升高半音，第 12 品是空弦高八度。</p>
          <p>记忆捷径：先熟记空弦与第 5、7、12 品自然音，再用「隔一根弦、往高把位进 2 品 = 高八度」的斜向三角关系瞬间推导全指板。</p>
          <button type="button" class="guide-action" data-key="C" data-mode="major">在指板上查看 C 自然大调分布</button>`
        ],
        [
          '音程手型坐标',
          `<h3>4. 音程：所有 Bassline 的几何骨架</h3>
          <p>贝斯标准四度调弦的最大优势是<b>手型平移不变性</b>（无论在哪个调，同一音程的指法形状完全相同）：</p>
          <pre>从任意根音 R 出发：\n• 小三度 (♭3) = 同弦 +3 品，或高一弦 -2 品\n• 大三度 (3)  = 同弦 +4 品，或高一弦 -1 品\n• 纯四度 (4)  = 高一弦同品\n• 纯五度 (5)  = 高一弦 +2 品\n• 小七度 (♭7) = 高一弦 +5 品，或高两弦同品\n• 高八度 (8)  = 高两弦 +2 品</pre>`
        ],
        [
          '七大教会调式',
          `<h3>5. 大小调、五声音阶与常用调式色彩</h3>
          <p>流行与摇滚最核心的是<b>自然大调 (Ionian)</b>、<b>自然小调 (Aeolian)</b> 与 <b>Mixolydian</b>（属七律动）；Funk 与 R&amp;B 极度偏爱 <b>Dorian</b>（明亮六度小调）与<b>小调五声 / 布鲁斯音阶</b>。</p>
          <button type="button" class="guide-action" data-key="A" data-mode="dorian">在指板上查看 A Dorian 放克把位</button>`
        ],
        [
          '和弦进行走线',
          `<h3>6. 从根音到高阶 Walking / Groove 走线</h3>
          <p>第一拍优先稳落<b>和弦根音</b>以锚定全曲低频重心；在弱拍或小节尾拍加入五音、三音或<b>半音趋近音（Chromatic Approach，目标根音上下半音）</b>丝滑推入下一和弦。</p>
          <pre>ii–V–I（C 大调）：Dm7     | G7      | Cmaj7\n基础根音：        D       | G       | C\n五度与半音导向：  D  A  Ab| G  D  B | C  G  E</pre>`
        ],
        [
          '演奏法记号',
          `<h3>7. Groove 常用技巧与曲谱记号速查</h3>
          <p><b>x</b> 闷音 / 幽灵音（左手指腹轻触琴弦不按实）；<b>h</b> 击弦（Hammer-on）；<b>p</b> 勾弦（Pull-off）；<b>/</b> 上滑弦；<b>\\</b> 下滑弦；<b>T / P</b> Slap 拇指击弦与食指勾弦。</p>`
        ],
        [
          '耳扒与慢练四步法',
          `<h3>8. 高效耳扒与把位精校四步法</h3>
          <ol>
            <li>先用节拍器的 <b>Tap 测速</b>锁定歌曲速度，再通过五度圈与指板找出主调根音。</li>
            <li>优先抓出每小节第一拍的重音根音，确认和弦进行骨架（如 I–V–vi–IV 或 ii–V–I）。</li>
            <li>利用指板右侧的「<b>同音高异弦把位</b>」，挑选换把最少、音色最统一的弦位（中低把位 E/A 弦更厚实）。</li>
            <li>开启节拍器「自动阶梯提速」与「随机静音小节」，从原速 75% 逐步稳推到原速巩固肌肉记忆。</li>
          </ol>`
        ],
        [
          '每日 15 分钟训练',
          `<h3>9. 每日 15 分钟高效热身与指板内化路线</h3>
          <ol>
            <li><b>3 分钟</b>：配合 80 BPM 节拍器做空弦与左右手交替制音练习。</li>
            <li><b>4 分钟</b>：在五度圈任选一个调，依次弹奏全部 7 个顺阶七和弦的 1–3–5–7 琶音。</li>
            <li><b>4 分钟</b>：开启指板「盲测定位训练」，不看音名在 12 品内快速找出随机目标音。</li>
            <li><b>4 分钟</b>：打开鼓机「放克切分 Funk」或「摩城律动 Motown」，即兴编配两小节根音+五度+八度 Groove。</li>
          </ol>`
        ]
      ];

      const gearExplain = {
        input: ['INPUT · 乐器输入', '贝斯信号入口。主动拾音器贝斯输出电平较高时，若前级过载灯闪烁，可开启箱头上的 -6dB/-10dB PAD 衰减开关。'],
        gain: ['GAIN · 前级输入增益', '控制前级放大与电子管/模拟饱和度。起点建议 10–11 点钟方向；大力拨弦时峰值灯偶发闪烁即可，常亮则回调。'],
        comp: ['COMP · 内置压缩', '收紧过大峰值、让指弹或 Slap 颗粒更均匀。建议从 9–10 点钟轻压缩起步，过度压缩会损失右手动态。'],
        bass: ['BASS · 低频均衡 (40–80 Hz)', '起点放在 12 点钟平直位。排练室声音发轰、浑浊时，优先小幅衰减 BASS 而非盲目猛推。'],
        lowmid: ['LOW MID · 低中频 (250–500 Hz)', '贝斯在乐队混音中「听得清音高轮廓」的核心频段！感觉琴声偏薄或被吉他掩盖时，推高 1–2 点立竿见影。'],
        highmid: ['HIGH MID · 高中频 (800 Hz–2 kHz)', '控制指弹琴弦咬劲、拨片攻击感与过载颗粒穿透力。'],
        treble: ['TREBLE · 高频 (4 kHz+)', '控制空气感、新弦金属光泽与 Slap 脆度；若底噪或品丝摩擦声过大可适当回调。'],
        master: ['MASTER · 后级总输出音量', '仅控制最终送往箱体的声压响度，不应依靠拧大 Master 来制造失真。'],
        lineout: ['DI / LINE OUT · 平衡线路输出', '通过 XLR 卡农线直送调音台或录音棚声卡。支持 Pre-EQ（干声）或 Post-EQ（带箱头染色）切换。'],
        footswitch: ['FOOTSWITCH · 脚踏控制口', '连接外置脚踏开关切换过载通道或静音调音，切勿插入乐器输出线。']
      };

      const pedalInfo = {
        compressor: ['COMPRESSOR · 动态压缩器', 'THRESHOLD 设定起压门槛；RATIO 压缩比（常用 4:1）；ATTACK 决定保留多少拨弦瞬态（10–25ms 最自然）；LEVEL 补齐衰减后的响度。'],
        drive: ['OVERDRIVE · 贝斯过载', '贝斯失真类单块的灵魂旋钮是 BLEND（干湿混合）！务必保留 40%–60% 干净原声低频，让失真主要附着在中高频上，低频才不会散。'],
        preamp: ['PREAMP / DI · 前级与箱头模拟', '舞台与录音室神器（如 SansAmp / B7K）：集成了均衡塑形、轻过载染色与平衡 XLR DI 输出，没带真箱头也能获得稳定音色。'],
        octave: ['OCTAVER · 八度合成效果', '叠加低八度制造合成器式厚重 Sub Bass。放在失真之前可获得更精准的单音音高追踪；高把位（7 品以上）弹奏追踪最稳。'],
        chorus: ['BASS CHORUS · 贝斯合唱', '调制轻微音高与延迟偏移，营造宽广流动感（无品贝斯与 80 年代流行经典音色）。建议低 Depth、低 Mix，保持低频聚焦。']
      };

      const chainInfo = {
        bass: ['1. Bass 乐器输出', '检查电池电量（主动琴）与线材屏蔽；主动琴机身 EQ 建议先居中，留出余量。'],
        tuner: ['2. Tuner 调音表', '置于最前端接收最纯净未染色的基频信号，踩下即可全场静音调弦。'],
        compressor: ['3. Compressor 压缩', '平稳右手力度差异，为后续八度与包络滤波提供稳定电平。'],
        filter: ['4. Octave / Envelope 八度与包络', '高度依赖干净基频与清晰包络触发，因此置于过载/法兹之前。'],
        drive: ['5. Drive / Fuzz 过载与法兹', '制造谐波泛音与摇滚咬劲，配合 Blend 旋钮锁住低频下潜。'],
        preamp: ['6. Preamp / DI 前级盒', '统领全局 EQ 并分出两路：XLR 平衡口进 PA/声卡，1/4 口进舞台箱头监听。'],
        amp: ['7. Amp Head & Cab 箱头箱体', '舞台监听与空气推动感来源。时间空间类（Delay / Reverb）可接入箱头 FX Loop。']
      };

      const gearChapters = [
        [
          '常用调弦与名箱头',
          `<h3>标准与降弦调音速查</h3>
          <p>点击下方按钮可直接将调弦同步至全局指板、调音台与扒谱 TAB 引擎：</p>
          <div class="guide-tuning-btns">
            <button type="button" data-tuning="EADG">应用 4 弦标准 EADG</button>
            <button type="button" data-tuning="BEADG">应用 5 弦标准 BEADG</button>
            <button type="button" data-tuning="DADG">应用 Drop D (DADG)</button>
            <button type="button" data-tuning="DGCF">应用 D Standard (DGCF)</button>
          </div>
          <h4>四款录音棚经典贝斯箱头起始参数</h4>
          <table>
            <tr><th>箱头型号</th><th>声音性格</th><th>推荐安全起始设置</th></tr>
            <tr><td><b>Ampeg SVT-CL</b></td><td>300W 全电子管经典基准，厚实饱满、中频极具弹性</td><td>Bass 12点 · Mid 1点(档位3) · Treble 11点</td></tr>
            <tr><td><b>Ampeg SVT-7PRO</b></td><td>1000W D 类现代大动态，清晰紧致</td><td>Ultra Lo 先关 · Comp 9点 · Mid 12–1点</td></tr>
            <tr><td><b>Fender Bassman 800</b></td><td>Vintage 温暖干净与 Overdrive 双通道切换</td><td>Vintage 通道 · Bass 12点 · Mid 1点 · Blend 9点起步</td></tr>
            <tr><td><b>GK Legacy 800</b></td><td>瞬态极快、现代放克与现场穿透力利器</td><td>Contour 9点微开 · Low Mid 1点轻推</td></tr>
          </table>`
        ],
        [
          '箱头英文面板图解',
          `<h3>交互式贝斯箱头面板（点击旋钮查看详解）</h3>
          <p>还原真实贝斯箱头英文控制面板布局，点击任意接口或旋钮即可查看频段作用与调音师实战起点：</p>
          <div class="gear-lab">
            <div class="gear-amp-face">
              <div class="gear-amp-brand">◆ BASSLINE 800 <span>STUDIO BASS HEAD</span></div>
              <div class="gear-amp-row">
                <button type="button" class="gear-port" data-gear="input">INPUT</button>
                <button type="button" class="gear-knob" data-gear="gain"><b>GAIN</b><small>前级增益</small></button>
                <button type="button" class="gear-knob" data-gear="comp"><b>COMP</b><small>动态压缩</small></button>
                <button type="button" class="gear-knob" data-gear="bass"><b>BASS</b><small>低频</small></button>
                <button type="button" class="gear-knob" data-gear="lowmid"><b>LOW MID</b><small>低中频</small></button>
                <button type="button" class="gear-knob" data-gear="highmid"><b>HIGH MID</b><small>高中频</small></button>
                <button type="button" class="gear-knob" data-gear="treble"><b>TREBLE</b><small>高频</small></button>
                <button type="button" class="gear-knob" data-gear="master"><b>MASTER</b><small>总音量</small></button>
                <button type="button" class="gear-port" data-gear="lineout">DI OUT</button>
                <button type="button" class="gear-port" data-gear="footswitch">FOOT SW</button>
              </div>
            </div>
            <div id="gearExplain" class="gear-explain">👆 点击上方箱头面板中的任意英文旋钮或接口查看中文说明。</div>
          </div>`
        ],
        [
          '单块效果器图解',
          `<h3>常见贝斯单块踏板（点击踏板查看调法）</h3>
          <p>调节任何单块前先记住黄金法则：<b>对比开启与旁通（Bypass）时的主观响度一致</b>，避免把「声音变响」误判为「音色变好」。</p>
          <div class="gear-pedalboard">
            <button type="button" class="gear-pedal" data-pedal="compressor" style="--pedal-accent:#e5b842">
              <i class="gear-led"></i><strong>COMPRESSOR</strong><span>THRESH · RATIO · ATTACK · LEVEL</span>
            </button>
            <button type="button" class="gear-pedal" data-pedal="drive" style="--pedal-accent:#df7843">
              <i class="gear-led"></i><strong>BASS DRIVE</strong><span>DRIVE · BLEND · TONE · LEVEL</span>
            </button>
            <button type="button" class="gear-pedal" data-pedal="preamp" style="--pedal-accent:#7dd3b0">
              <i class="gear-led"></i><strong>PREAMP / DI</strong><span>BASS · MID · TREBLE · DI</span>
            </button>
            <button type="button" class="gear-pedal" data-pedal="octave" style="--pedal-accent:#5aa6d8">
              <i class="gear-led"></i><strong>OCTAVER</strong><span>SUB · DIRECT · TRACK · LEVEL</span>
            </button>
            <button type="button" class="gear-pedal" data-pedal="chorus" style="--pedal-accent:#9171cc">
              <i class="gear-led"></i><strong>BASS CHORUS</strong><span>RATE · DEPTH · X-OVER · MIX</span>
            </button>
          </div>
          <div id="pedalExplain" class="gear-explain">👆 点击任意单块踏板查看各旋钮含义与贝斯手推荐起始值。</div>`
        ],
        [
          '标准效果串联顺序',
          `<h3>贝斯效果器板标准信号链路（点击节点查看原因）</h3>
          <p>使用 1/4" TS 非平衡乐器短线依次串联单块，末端由 Preamp/DI 的 XLR 平衡口送往调音台或声卡：</p>
          <div class="gear-chain">
            <button type="button" data-chain="bass">Bass</button><i>→</i>
            <button type="button" data-chain="tuner">Tuner</button><i>→</i>
            <button type="button" data-chain="compressor">Compressor</button><i>→</i>
            <button type="button" data-chain="filter">Octave / Wah</button><i>→</i>
            <button type="button" data-chain="drive">Drive / Fuzz</button><i>→</i>
            <button type="button" data-chain="preamp">Preamp / DI</button><i>→</i>
            <button type="button" data-chain="amp">Amp &amp; Cab</button>
          </div>
          <div id="chainExplain" class="gear-explain">👆 点击链路中的任意环节，了解为什么要排在这个先后位置。</div>`
        ]
      ];

      const allChapters = [
        ...theoryChapters.map((item, idx) => ({ group: idx === 0 ? '乐理与演奏基础' : '', title: item[0], html: item[1] })),
        ...gearChapters.map((item, idx) => ({ group: idx === 0 ? '箱头与效果器实战' : '', title: item[0], html: item[1] }))
      ]; return { allChapters, gearExplain, pedalInfo, chainInfo }; })(), modes: [
    {
      id: 'major',
      short: 'Ionian',
      label: '自然大调 Ionian',
      offset: 0,
      semitoneShift: 0,
      isMinorFamily: false,
      colorTag: '明亮稳定 · 流行/摇滚基石',
      tip: '大三度 + 大七度框架，I–IV–V–vi 覆盖 80% 流行与摇滚低音线条。'
    },
    {
      id: 'dorian',
      short: 'Dorian',
      label: '多利亚 Dorian',
      offset: 1,
      semitoneShift: 2,
      isMinorFamily: true,
      colorTag: '特色音 ♮6 · Funk/Fusion 黄金小调',
      tip: '标志性的 i7 → IV7 穿梭律动，把 ♮6 与 ♭7 放在弱拍上最具弹性。'
    },
    {
      id: 'phrygian',
      short: 'Phrygian',
      label: '弗里吉亚 Phrygian',
      offset: 2,
      semitoneShift: 4,
      isMinorFamily: true,
      colorTag: '特色音 ♭2 · 金属/弗拉门戈暗色',
      tip: '紧贴主音上方半音的 ♭II 大和弦（♭2 → 1）是最具戏剧性的下行解决。'
    },
    {
      id: 'lydian',
      short: 'Lydian',
      label: '利底亚 Lydian',
      offset: 3,
      semitoneShift: 5,
      isMinorFamily: false,
      colorTag: '特色音 ♯4 · 宽广漂浮色彩',
      tip: '核心进行为 I → II7/II（大二度上行大三和弦），适合旋律型 Bassline。'
    },
    {
      id: 'mixolydian',
      short: 'Mixolydian',
      label: '混合利底亚 Mixolydian',
      offset: 4,
      semitoneShift: 7,
      isMinorFamily: false,
      colorTag: '特色音 ♭7 · Blues/Groove 属七律动',
      tip: 'I7 → ♭VII → IV 是经典摇滚与放克循环，♭7 到 1 的全音推入充满律动感。'
    },
    {
      id: 'minor',
      short: 'Aeolian',
      label: '自然小调 Aeolian',
      offset: 5,
      semitoneShift: 9,
      isMinorFamily: true,
      colorTag: '抒情张力 · 摇滚/现代小调',
      tip: '常用 i–♭VI–♭III–♭VII 或 i–iv–v 进行，适合厚重的低音根音推进。'
    },
    {
      id: 'locrian',
      short: 'Locrian',
      label: '洛克里亚 Locrian',
      offset: 6,
      semitoneShift: 11,
      isMinorFamily: true,
      colorTag: '特色音 ♭5 · 半减七张力音阶',
      tip: '主和弦为 m7♭5，缺少纯五度支撑，多用于极暗重型音乐或作为 ii° 经过和弦。'
    }
  ],
      tonePresets: {
    clean: {
      label: '干净流行 DI',
      items: [
        ['gate', { threshold: -50 }],
        ['compressor', { threshold: -22, ratio: 3.5, attack: 14 }],
        ['eq', { bass: 1.5, lowmid: -1, highmid: 1.5, treble: 1 }],
        ['amp', { gain: 2.8, bass: 1.5, mid: 0.5, treble: 1, master: 60 }]
      ]
    },
    funk: {
      label: '放克击勾 Slap',
      items: [
        ['gate', { threshold: -46 }],
        ['compressor', { threshold: -26, ratio: 6, attack: 8 }],
        ['autowah', { rate: 1.8, sweep: 1350, resonance: 6.5, mix: 45 }],
        ['eq', { bass: 3, lowmid: -2.5, highmid: 2, treble: 3.5 }],
        ['amp', { gain: 3.2, bass: 2.5, mid: -1.5, treble: 2.5, master: 58 }]
      ]
    },
    rock: {
      label: '复古电子管 SVT',
      items: [
        ['gate', { threshold: -48 }],
        ['compressor', { threshold: -24, ratio: 4 }],
        ['drive', { drive: 34, tone: 2400, level: 82 }],
        ['amp', { gain: 5.2, bass: 2, mid: 2, treble: 0.5, presence: 1.5, master: 55 }]
      ]
    },
    modern: {
      label: '现代重型颗粒',
      items: [
        ['gate', { threshold: -44 }],
        ['compressor', { threshold: -26, ratio: 5 }],
        ['drive', { drive: 58, tone: 3100, level: 85 }],
        ['eq', { bass: 2.5, lowmid: -2, highmid: 3.5, treble: 2 }],
        ['amp', { gain: 4.8, bass: 2, mid: 1, treble: 2, presence: 2.5, master: 52 }]
      ]
    }
  }, effectHelp: {
    gate: { category: '动态处理', description: '不演奏时压低底噪，让停顿更干净。', tip: 'Threshold 先从 -48 dB 开始；如果尾音被切断，就再调低。' },
    compressor: { category: '动态处理', description: '缩小忽大忽小的音量差，让贝斯更稳。', tip: '先用 4:1；手感变闷时降低 Ratio 或放慢 Attack。' },
    drive: { category: '失真染色', description: '增加温暖颗粒和存在感，适合摇滚与流行。', tip: 'Drive 从 20–35% 起步，并用 Level 对齐开关前后的音量。' },
    fuzz: { category: '失真染色', description: '制造更粗、更炸的失真，适合重型或特殊段落。', tip: '先降低 Level 再加 Sustain，避免突然过响。' },
    eq: { category: '均衡与滤波', description: '调整低频、低中频、高中频和高频的比例。', tip: '一次只动一段 2–3 dB；声音浑浊可略减 Low Mid。' },
    autowah: { category: '均衡与滤波', description: '让滤波自动扫动，产生会“说话”的律动音色。', tip: 'Mix 先放在 40–60%，再按歌曲速度调整 Rate。' },
    chorus: { category: '调制效果', description: '让声音更宽、更有水波感，适合抒情和无品贝斯。', tip: 'Mix 先用 20–30%，过多会让低频发虚。' },
    phaser: { category: '调制效果', description: '产生旋转扫频感，适合放克和氛围段落。', tip: '慢 Rate 更自然；乐队合奏时 Mix 不宜太高。' },
    tremolo: { category: '调制效果', description: '周期性改变音量，形成有节拍的抖动。', tip: '先把 Rate 对准歌曲拍速，再逐渐增加 Depth。' },
    delay: { category: '空间效果', description: '加入重复回声，可增加空间和节奏层次。', tip: '贝斯常用短延迟和低 Mix，避免低频糊成一团。' },
    reverb: { category: '空间效果', description: '模拟房间反射，让干声更有空间感。', tip: 'Mix 先从 10–20% 开始；Decay 越长越容易浑浊。' },
    amp: { category: '箱头与箱体', description: '模拟贝斯箱头、前级染色与 4×10 箱体的频率响应。', tip: 'Gain 先用 3–4，Master 控制总音量；最后再微调 EQ。' }
  },
      defaultChain: ["gate", "compressor", "amp"],
      sampleNotes: [
    [25, 'Cs1'], [28, 'E1'], [31, 'G1'], [34, 'As1'],
    [37, 'Cs2'], [40, 'E2'], [43, 'G2'], [46, 'As2'],
    [49, 'Cs3'], [52, 'E3'], [55, 'G3'], [58, 'As3'],
    [61, 'Cs4'], [64, 'E4'], [67, 'G4'], [70, 'As4'], [73, 'Cs5']
  ], sampleOffset: 0.024, cutoffByString: [4800, 3400, 2350, 1650, 1400],
      duration: 0.65, fallbackQ: 1.6, fallbackCutoff: 2200,
      fallbackAttack: 8.5, fallbackFloor: 140, fallbackDecay: 2.4,
      fallbackTime: 0.7, fallbackMix: [["triangle", 0.68], ["sawtooth", 0.28]], fallbackPeak: 0.32,
      fx: { eq: [100, 400, 1600, 4500], amp: [90, 700, 38, 6200] }
    },
    guitar: {
      auditionRiff: [[6,0,0,0.34],[5,2,0,0.34],[6,3,0.36,0.22],[5,0,0.6,0.24],[4,0,0.88,0.22],[4,2,1.14,0.55]], auditionGain: 0.55, wahFrequency: 550,
      circleGuide: `
          <summary>电吉他手实战：如何用五度圈编配和弦、CAGED 把位与 Solo 即兴？</summary>
          <p><strong>1. 相邻三格 = 流行与摇滚核心 6 和弦：</strong>主调左右相邻的 <b>IV（逆时针）</b> 与 <b>V（顺时针）</b> 再加上内环对应 3 个小调和弦，构成钥匙孔内全部顺阶和弦；四度循环（如 <b>vi → ii → V → I</b>）正是爵士与流行最顺滑的进行方向。</p>
          <p><strong>2. Solo 贴和弦落音：</strong>用当前调五声音阶作为旋律骨架，在和弦切换的第 1 拍精准落到上方指板高亮的<span class="tag-t">橙红根音</span>或<span class="tag-d">暖金 3 / 7 音</span>上，即兴线条会立刻有“跟着和声流动”的专业听感。</p>
`,
      progressionStyles: `
              <button type="button" data-style="strum" aria-pressed="true">扫弦 Strum</button>
              <button type="button" data-style="arpeggio" aria-pressed="false">分解琶音</button>
              <button type="button" data-style="power" aria-pressed="false">强力和弦</button>
              <button type="button" data-style="shell" aria-pressed="false">爵士壳式</button>
`, 
      effectDefaults: {"gate": {"name": "NOISE GATE", "values": {"threshold": -48.0, "attack": 8.0, "release": 160.0}}, "compressor": {"name": "COMPRESSOR", "values": {"threshold": -24.0, "ratio": 4.0, "attack": 10.0, "release": 250.0}}, "drive": {"name": "GUITAR DRIVE", "values": {"drive": 34.0, "tone": 2800.0, "level": 80.0}}, "fuzz": {"name": "GUITAR FUZZ", "values": {"sustain": 48.0, "tone": 2000.0, "level": 65.0}}, "eq": {"name": "4-BAND EQ", "values": {"bass": 0.0, "lowmid": 0.0, "highmid": 0.0, "treble": 0.0}}, "chorus": {"name": "GUITAR CHORUS", "values": {"rate": 1.1, "depth": 7.0, "mix": 28.0}}, "autowah": {"name": "AUTO WAH", "values": {"rate": 1.4, "sweep": 1200.0, "resonance": 7.0, "mix": 65.0}}, "phaser": {"name": "PHASER", "values": {"rate": 0.8, "depth": 520.0, "mix": 45.0}}, "tremolo": {"name": "TREMOLO", "values": {"rate": 4.0, "depth": 55.0}}, "delay": {"name": "DELAY", "values": {"time": 280.0, "feedback": 30.0, "mix": 22.0}}, "reverb": {"name": "ROOM REVERB", "values": {"decay": 1.5, "mix": 18.0}}, "amp": {"name": "GUITAR AMP 412", "values": {"gain": 3.5, "bass": 1.5, "mid": 0.5, "treble": 1.0, "presence": 0.0, "master": 55.0}}},
      id: 'guitar', label: '电吉他（Guitar）',
      shortLabel: '电吉他', defaultTuning: 'EADGBE',
      frets: 24, minFrequency: 50, maxFrequency: 1400,
      boardHeight: 390, boardTop: 50, boardBottom: 332,
      clef: 'treble', cabinet: '4×12',
      tunings: {
        EADGBE: {
          names: ['e', 'B', 'G', 'D', 'A', 'E'],
          indices: [4, 11, 7, 2, 9, 4],
          freqs: [329.63, 246.94, 196.0, 146.83, 110.0, 82.41],
          title: '6 弦标准 · E Standard',
          toggle: '切换为 Drop D'
        },
        BEADGBE: {
          names: ['e', 'B', 'G', 'D', 'A', 'E', 'B'],
          indices: [4, 11, 7, 2, 9, 4, 11],
          freqs: [329.63, 246.94, 196.0, 146.83, 110.0, 82.41, 61.74],
          title: '7 弦标准 · BEADGBE',
          boardHeight: 446, boardBottom: 388
        },
        AEADGBE: {
          names: ['e', 'B', 'G', 'D', 'A', 'E', 'A'],
          indices: [4, 11, 7, 2, 9, 4, 9],
          freqs: [329.63, 246.94, 196.0, 146.83, 110.0, 82.41, 55.0],
          title: '7 弦 Drop A · AEADGBE',
          boardHeight: 446, boardBottom: 388
        },
        DADGBE: {
          names: ['e', 'B', 'G', 'D', 'A', 'D'],
          indices: [4, 11, 7, 2, 9, 2],
          freqs: [329.63, 246.94, 196.0, 146.83, 110.0, 73.42],
          title: '6 弦 Drop D · DADGBE',
          toggle: '切换为 E Standard'
        },
        EB: {
          names: ['d#', 'A#', 'F#', 'C#', 'G#', 'D#'],
          indices: [3, 10, 6, 1, 8, 3],
          freqs: [311.13, 233.08, 185.0, 138.59, 103.83, 77.78],
          title: '6 弦降半音 · Eb Standard',
          toggle: '切换为 E Standard'
        },
        DGCFAD: {
          names: ['d', 'A', 'F', 'C', 'G', 'D'],
          indices: [2, 9, 5, 0, 7, 2],
          freqs: [293.66, 220.0, 174.61, 130.81, 98.0, 73.42],
          title: '6 弦降全音 · D Standard',
          toggle: '切换为 E Standard'
        }
      }, chapters: (() => { const theoryChapters = [
        [
          '六弦读谱与 TAB',
          `<h3>1. 电吉他六线谱 TAB 与节奏读谱</h3>
          <p>六线谱从上到下依次对应 1 弦到 6 弦（<b>e、B、G、D、A、E</b>），数字代表按弦品格，<b>0</b> 代表空弦。先看拍号和音符时值，再安排最省力的左手把位。</p>
          <pre>  1 &amp; 2 &amp; 3 &amp; 4 &amp;\ne|----------------|\nB|------5---8-----|\nG|--5-7---7---5---|\nD|----------------|\nA|----------------|\nE|----------------|</pre>`
        ],
        [
          '节奏、切分与制音',
          `<h3>2. 节奏吉他核心：右手摆动与护弦闷音</h3>
          <p>电吉他开失真后，不弹的弦如果发颤会让声音瞬间变糊。<b>右手掌根轻靠琴桥（Palm Mute）</b>负责低音弦闷音颗粒，<b>左手食指指腹轻搭高音弦</b>负责消噪。</p>
          <pre>八分下拨推力： ↓  ↓  ↓  ↓  ↓  ↓  ↓  ↓\n十六分放克扫： ↓ ↑ ↓ ↑ ↓ ↑ ↓ ↑（空扫不离弦）</pre>`
        ],
        [
          '指板音名与八度',
          `<h3>3. 六弦指板坐标与八度速记法</h3>
          <p>先熟记 <b>6 弦（E）与 5 弦（A）</b> 的 0–12 品音名（所有封闭和弦与强力和弦的根音都在这两根弦上），再记住高音 1 弦与 6 弦完全同名，最后用八度三角瞬间推导 4/3/2 弦：</p>
          <pre>• 6弦/5弦 → 隔一根弦往高把位 +2 品 = 高八度\n• 4弦/3弦 → 隔一根弦往高把位 +3 品 = 高八度（受 B 弦大三度偏移影响）</pre>
          <button type="button" class="guide-action" data-key="E" data-mode="minorPentatonic">在指板上查看 E 小调五声音阶</button>`
        ],
        [
          '五声音阶与布鲁斯',
          `<h3>4. 五声音阶、布鲁斯与教会调式</h3>
          <p>电吉他即兴的起点是<b>小调五声音阶（1 ♭3 4 5 ♭7）</b>，加入降五度（♯4/♭5）就是<b>布鲁斯音阶</b>；流行/摇滚常用 <b>Ionian / Aeolian / Mixolydian</b>；现代融合与放克常切入 <b>Dorian</b>。</p>
          <button type="button" class="guide-action" data-key="A" data-mode="blues">在指板上查看 A 布鲁斯音阶</button>`
        ],
        [
          '强力和弦与 CAGED',
          `<h3>5. 强力和弦（Power Chords）与三和弦把位</h3>
          <p>摇滚与金属高增益失真下，完整三和弦容易产生浑浊互调失真，因此常用仅含<b>根音 + 纯五度（+ 高八度）</b>的 5 和弦（Power Chord）。在 Drop D 调弦下，一根手指横按 6/5/4 弦同品即可弹出厚重强力和弦。</p>`
        ],
        [
          '常用电吉他技巧记号',
          `<h3>6. 曲谱常见演奏法记号速查</h3>
          <p><b>b</b> 推弦（Bend）；<b>r</b> 推弦回落；<b>~</b> 揉弦（Vibrato）；<b>h / p</b> 击弦与勾弦；<b>/ \\</b> 上下滑弦；<b>PM</b> 右手掌闷；<b>x</b> 左手闷音切音；<b>NH / PH</b> 自然泛音与人工泛音。</p>`
        ],
        [
          '每日 15 分钟练琴',
          `<h3>7. 每日 15 分钟高效练琴路线</h3>
          <ol>
            <li><b>3 分钟</b>：80 BPM 节拍器下交替拨弦（下上交替）爬格子，重点听左右手同步与消音。</li>
            <li><b>4 分钟</b>：开启指板「盲测定位训练」，强化 5 弦与 6 弦全把位音名反应。</li>
            <li><b>4 分钟</b>：打开鼓机「经典摇滚」或「布鲁斯」，在五度圈选一个调练习和弦内音落点。</li>
            <li><b>4 分钟</b>：在 GTP/PDF 谱面查看器载入一段 Riff，用自动阶梯提速从 75% 稳步推到原速。</li>
          </ol>`
        ]
      ];

      const gearExplain = {
        input: ['INPUT · 乐器输入', '电吉他信号入口。高输出双线圈（Humbucker）或主动拾音器若输入削波，可优先接入 LOW 输入口或回调前级 Gain。'],
        gain: ['GAIN · 前级失真增益', '决定电子管过载饱和度。清音放 2–3，英式 Crunch 放 4–6，现代高增益建议先不超过 6.5，留出拨弦颗粒清晰度。'],
        bass: ['BASS · 低频均衡', '控制箱体下潜厚度。失真越重低频越容易发散，高增益下 Bass 往往不需要超过 12 点，让贝斯和底鼓占据超低频。'],
        mid: ['MID · 中频核心', '电吉他能否在乐队里「穿出来」的灵魂频段！独奏听不清时推中频比狂加音量有效得多。'],
        treble: ['TREBLE · 高频亮度', '控制拨片攻击感与金属光泽；单线圈琴桥拾音器若刺耳，可适当回调 Treble 或琴身 Tone 旋钮。'],
        presence: ['PRESENCE · 后级临场度', '作用于更高频段（4 kHz 左右）的后级负反馈，决定声音靠前还是靠后，小幅微调即可。'],
        master: ['MASTER · 后级总音量', '控制送往箱体的最终响度，在家练习时配合前级 Gain 就能得到饱满失真而不扰民。'],
        fxloop: ['FX LOOP · 效果环路', '位于前级失真之后、后级之前。Delay、Reverb、Chorus 接进 FX Loop 可避免空间尾音被失真压糊。']
      };

      const pedalInfo = {
        drive: ['OVERDRIVE · 过载激励', '如 Tube Screamer：既可单独制造温暖过载，也常把 Drive 拧低、Level 拧高放在高增益箱头前做 Boost（收紧低频、突出中频咬劲）。'],
        fuzz: ['FUZZ · 法兹失真', '经典锯齿削波墙音。对输入阻抗敏感，通常放在效果链最前端（紧贴吉他）才能通过吉他音量旋钮实现顺滑清音过渡。'],
        compressor: ['COMPRESSOR · 压缩', '让清音分解、放克切音和点弦（Tapping）每个音粒更均匀、延音更长。'],
        chorus: ['CHORUS · 合唱', '制造宽广立体流动感，80 年代清音分解与抒情段落标配。'],
        delay: ['DELAY · 延迟', '节奏型回声与独奏空间神器。接在失真/箱头前级之后声音最清晰；Tap Tempo 对准歌曲拍速更有律动。'],
        reverb: ['REVERB · 混响', 'Spring 弹簧混响适合复古蓝调与冲浪摇滚，Plate / Hall 适合大气独奏与后摇氛围。']
      };

      const chainInfo = {
        guitar: ['1. 电吉他输出', '拾音器档位、音量与 Tone 旋钮本身就是第一级音色塑形。'],
        tuner: ['2. Tuner 调音表', '置于最前端获取最纯净未染色信号，踩下静音调弦。'],
        wah: ['3. Wah / Filter 哇音滤波', '放在失真前能得到更有表现力的经典扫频“说话感”。'],
        comp: ['4. Compressor 压缩', '在失真前稳住动态与延音。'],
        drive: ['5. Overdrive / Distortion / Fuzz', '核心增益级；多块失真串联时，后级块决定整体 EQ 性格。'],
        amp: ['6. Guitar Amp 箱头前级', '塑造基础音色性格与失真质感。'],
        mod: ['7. Chorus / Phaser / Tremolo', '放失真后可获得更清晰的立体调制感（接入箱头 FX Loop）。'],
        time: ['8. Delay → Reverb 空间收尾', '永远放在最后，让延迟回声自然融入房间混响中。']
      };

      const gearChapters = [
        [
          '调弦与经典箱头',
          `<h3>常用电吉他调弦（点击同步全局）</h3>
          <div class="guide-tuning-btns">
            <button type="button" data-tuning="EADGBE">应用 E Standard</button>
            <button type="button" data-tuning="DADGBE">应用 Drop D</button>
            <button type="button" data-tuning="EB">应用 Eb 降半音</button>
            <button type="button" data-tuning="DGCFAD">应用 D Standard</button>
          </div>
          <h4>四款经典电吉他箱头声音性格</h4>
          <table>
            <tr><th>箱头代表</th><th>声音定位</th><th>推荐起始设置</th></tr>
            <tr><td><b>Fender Twin / Deluxe</b></td><td>美式晶莹清音、动态极大，极佳的单块平台</td><td>Gain 2–3 · Bass 12点 · Mid 11点 · Treble 1点</td></tr>
            <tr><td><b>Marshall JCM800 / Plexi</b></td><td>英式经典中频咆哮、摇滚 Crunch 基准</td><td>Gain 5–6 · Bass 11点 · Mid 1–2点 · Presence 12点</td></tr>
            <tr><td><b>Vox AC30</b></td><td>清脆铃声感泛音、英伦摇滚与独立流行最爱</td><td>Top Boost 通道 · Tone Cut 12点 · Gain 4点微破</td></tr>
            <tr><td><b>Mesa / 5150 高增益</b></td><td>紧实厚重、现代金属与硬摇滚标配</td><td>前级加 Boost 过载 · Gain 5.5–6.5 · Low 适中</td></tr>
          </table>`
        ],
        [
          '箱头英文面板图解',
          `<h3>交互式电吉他箱头面板（点击旋钮查看详解）</h3>
          <div class="gear-lab">
            <div class="gear-amp-face">
              <div class="gear-amp-brand">◆ GUITAR AMP 100 <span>TUBE HEAD · 4×12 CAB</span></div>
              <div class="gear-amp-row">
                <button type="button" class="gear-port" data-gear="input">INPUT</button>
                <button type="button" class="gear-knob" data-gear="gain"><b>GAIN</b><small>前级失真</small></button>
                <button type="button" class="gear-knob" data-gear="bass"><b>BASS</b><small>低频</small></button>
                <button type="button" class="gear-knob" data-gear="mid"><b>MID</b><small>中频</small></button>
                <button type="button" class="gear-knob" data-gear="treble"><b>TREBLE</b><small>高频</small></button>
                <button type="button" class="gear-knob" data-gear="presence"><b>PRESENCE</b><small>临场度</small></button>
                <button type="button" class="gear-knob" data-gear="master"><b>MASTER</b><small>总音量</small></button>
                <button type="button" class="gear-port" data-gear="fxloop">FX LOOP</button>
              </div>
            </div>
            <div id="gearExplain" class="gear-explain">👆 点击上方箱头面板中的任意旋钮或接口查看中文说明。</div>
          </div>`
        ],
        [
          '常见单块效果器',
          `<h3>电吉他单块踏板图解（点击踏板查看调法）</h3>
          <div class="gear-pedalboard">
            <button type="button" class="gear-pedal" data-pedal="drive" style="--pedal-accent:#df7843">
              <i class="gear-led"></i><strong>OVERDRIVE</strong><span>DRIVE · TONE · LEVEL</span>
            </button>
            <button type="button" class="gear-pedal" data-pedal="fuzz" style="--pedal-accent:#c9545d">
              <i class="gear-led"></i><strong>FUZZ</strong><span>SUSTAIN · TONE · LEVEL</span>
            </button>
            <button type="button" class="gear-pedal" data-pedal="compressor" style="--pedal-accent:#e5b842">
              <i class="gear-led"></i><strong>COMPRESSOR</strong><span>SUSTAIN · ATTACK · LEVEL</span>
            </button>
            <button type="button" class="gear-pedal" data-pedal="chorus" style="--pedal-accent:#9171cc">
              <i class="gear-led"></i><strong>CHORUS</strong><span>RATE · DEPTH · MIX</span>
            </button>
            <button type="button" class="gear-pedal" data-pedal="delay" style="--pedal-accent:#53a898">
              <i class="gear-led"></i><strong>DELAY</strong><span>TIME · FEEDBACK · MIX</span>
            </button>
            <button type="button" class="gear-pedal" data-pedal="reverb" style="--pedal-accent:#4e91bd">
              <i class="gear-led"></i><strong>REVERB</strong><span>DECAY · TONE · MIX</span>
            </button>
          </div>
          <div id="pedalExplain" class="gear-explain">👆 点击任意单块踏板查看各旋钮含义与推荐起点。</div>`
        ],
        [
          '标准效果串联顺序',
          `<h3>电吉他效果器板经典信号链路（点击节点查看原因）</h3>
          <div class="gear-chain">
            <button type="button" data-chain="guitar">Guitar</button><i>→</i>
            <button type="button" data-chain="tuner">Tuner</button><i>→</i>
            <button type="button" data-chain="wah">Wah</button><i>→</i>
            <button type="button" data-chain="comp">Compressor</button><i>→</i>
            <button type="button" data-chain="drive">Drive / Fuzz</button><i>→</i>
            <button type="button" data-chain="amp">Amp</button><i>→</i>
            <button type="button" data-chain="mod">Modulation</button><i>→</i>
            <button type="button" data-chain="time">Delay → Reverb</button>
          </div>
          <div id="chainExplain" class="gear-explain">👆 点击链路中的任意环节，了解为什么要排在这个先后位置。</div>`
        ]
      ];

      const allChapters = [
        ...theoryChapters.map((item, idx) => ({ group: idx === 0 ? '电吉他乐理与技巧' : '', title: item[0], html: item[1] })),
        ...gearChapters.map((item, idx) => ({ group: idx === 0 ? '箱头与效果器实战' : '', title: item[0], html: item[1] }))
      ]; return { allChapters, gearExplain, pedalInfo, chainInfo }; })(), modes: [
    {
      id: 'major',
      short: 'Ionian',
      label: '自然大调 Ionian',
      offset: 0,
      semitoneShift: 0,
      isMinorFamily: false,
      colorTag: '明亮稳定 · 流行/摇滚主骨架',
      tip: '用 CAGED 5 个把位框连接 I–V–vi–IV，Solo 时在强拍瞄准当前和弦的 3 音与 7 音。'
    },
    {
      id: 'dorian',
      short: 'Dorian',
      label: '多利亚 Dorian',
      offset: 1,
      semitoneShift: 2,
      isMinorFamily: true,
      colorTag: '特色音 ♮6 · Funk/Fusion/布鲁斯小调',
      tip: '在小调五声音阶基础上加入明亮大六度（♮6），配合 i7 → IV7 切分扫弦最具现代感。'
    },
    {
      id: 'phrygian',
      short: 'Phrygian',
      label: '弗里吉亚 Phrygian',
      offset: 2,
      semitoneShift: 4,
      isMinorFamily: true,
      colorTag: '特色音 ♭2 · 金属/弗拉门戈暗色',
      tip: '低音弦空弦主音搭配第 1 品 ♭II 强力和弦（♭2 → 1）是经典金属与异域 Riff 核心。'
    },
    {
      id: 'lydian',
      short: 'Lydian',
      label: '利底亚 Lydian',
      offset: 3,
      semitoneShift: 5,
      isMinorFamily: false,
      colorTag: '特色音 ♯4 · 宽广电影感/前卫摇滚',
      tip: 'I → II 大三和弦的半音阶上行色彩极具漂浮感，适合点弦与开放弦泛音分解。'
    },
    {
      id: 'mixolydian',
      short: 'Mixolydian',
      label: '混合利底亚 Mixolydian',
      offset: 4,
      semitoneShift: 7,
      isMinorFamily: false,
      colorTag: '特色音 ♭7 · 经典摇滚/蓝调属七律动',
      tip: 'I7 → ♭VII → IV 是摇滚节奏吉他黄金套路，Solo 可在大小三度之间做推弦过渡。'
    },
    {
      id: 'minor',
      short: 'Aeolian',
      label: '自然小调 Aeolian',
      offset: 5,
      semitoneShift: 9,
      isMinorFamily: true,
      colorTag: '抒情张力 · 摇滚/流行小调核心',
      tip: 'i–♭VI–♭III–♭VII 与 i–♭VII–♭VI–V7 覆盖大量摇滚金曲，高把位小调五声无缝衔接。'
    },
    {
      id: 'locrian',
      short: 'Locrian',
      label: '洛克里亚 Locrian',
      offset: 6,
      semitoneShift: 11,
      isMinorFamily: true,
      colorTag: '特色音 ♭5 · 半减七张力色彩',
      tip: '主和弦为 m7♭5，缺少纯五度稳定支撑，常用于暗黑重型 Riff 或爵士小调 ii° 经过。'
    }
  ],
      tonePresets: {
    clean: {
      label: '美式清音 Clean',
      items: [
        ['gate', { threshold: -52 }],
        ['compressor', { threshold: -22, ratio: 3.5, attack: 14 }],
        ['chorus', { rate: 0.9, depth: 6, mix: 22 }],
        ['amp', { gain: 2.2, bass: 1, mid: 0, treble: 2, presence: 1, master: 60 }],
        ['reverb', { decay: 1.6, mix: 20 }]
      ]
    },
    crunch: {
      label: '英式摇滚 Crunch',
      items: [
        ['gate', { threshold: -48 }],
        ['drive', { drive: 38, tone: 2900, level: 82 }],
        ['amp', { gain: 5.4, bass: 1.5, mid: 2.5, treble: 1.5, presence: 1.5, master: 55 }],
        ['delay', { time: 310, feedback: 24, mix: 16 }],
        ['reverb', { decay: 1.2, mix: 14 }]
      ]
    },
    funk: {
      label: '放克切音 Funk',
      items: [
        ['gate', { threshold: -48 }],
        ['compressor', { threshold: -26, ratio: 5.5, attack: 8 }],
        ['autowah', { rate: 1.8, sweep: 1400, resonance: 6.5, mix: 50 }],
        ['eq', { bass: -1.5, lowmid: -1, highmid: 2.5, treble: 2 }],
        ['amp', { gain: 2.6, bass: 0, mid: 1, treble: 2.5, master: 58 }]
      ]
    },
    metal: {
      label: '现代高增益 Metal',
      items: [
        ['gate', { threshold: -42, attack: 4, release: 90 }],
        ['drive', { drive: 26, tone: 3400, level: 95 }],
        ['amp', { gain: 7.4, bass: 2, mid: -1, treble: 2.5, presence: 2.5, master: 50 }],
        ['eq', { bass: 1, lowmid: -2, highmid: 2.5, treble: 1.5 }],
        ['delay', { time: 260, feedback: 22, mix: 14 }]
      ]
    }
  }, effectHelp: {
    gate: { category: '动态处理', description: '不演奏时压低单线圈或高增益底噪，让切音停顿更干净。', tip: 'Threshold 先从 -48 dB 开始；如果长音尾音被切断，就再调低。' },
    compressor: { category: '动态处理', description: '缩小忽大忽小的拨弦音量差，让干净分解与放克扫弦更稳。', tip: '先用 4:1；手感变闷时降低 Ratio 或放慢 Attack。' },
    drive: { category: '失真染色', description: '增加电子管过载颗粒和存在感，适合摇滚、布鲁斯与独奏激励。', tip: 'Drive 从 25–40% 起步，并用 Level 对齐开关前后的响度。' },
    fuzz: { category: '失真染色', description: '制造粗粝绵密的法兹失真，适合迷幻、复古摇滚与重型墙音。', tip: '先降低 Level 再加 Sustain，避免突然过响。' },
    eq: { category: '均衡与滤波', description: '精细塑形低频、低中频、高中频与高频亮度。', tip: '一次只动一段 2–3 dB；乐队合奏听不清时略推 High Mid。' },
    autowah: { category: '均衡与滤波', description: '让滤波自动扫动，产生会“说话”的放克律动音色。', tip: 'Mix 先放在 40–60%，再按歌曲速度调整 Rate。' },
    chorus: { category: '调制效果', description: '让声音更宽、更有水波感，适合清音分解与 80s 流行音色。', tip: 'Mix 先用 20–30%，过多会让音头变虚。' },
    phaser: { category: '调制效果', description: '产生旋转扫频感，适合放克切音和氛围段落。', tip: '慢 Rate 更自然；合奏时 Mix 不宜过高。' },
    tremolo: { category: '调制效果', description: '周期性改变音量，形成复古冲浪摇滚与蓝调颤音。', tip: '先把 Rate 对准歌曲拍速，再逐渐增加 Depth。' },
    delay: { category: '空间效果', description: '加入重复回声，为独奏与分解和弦增加空间层次。', tip: '节奏吉他用低 Mix 短延迟；独奏时再适当加长 Time 和 Feedback。' },
    reverb: { category: '空间效果', description: '模拟房间或大厅反射，让直录干声不再干瘪。', tip: 'Mix 先从 12–22% 开始；高增益节奏吉他混响不宜过湿。' },
    amp: { category: '箱头与箱体', description: '模拟电吉他箱头、前级饱和与 4×12 箱体的经典频率响应。', tip: 'Gain 先用 3–4，Master 控制总音量；和弦发糊时先减 Gain 和 Bass。' }
  },
      defaultChain: ["gate", "compressor", "drive", "amp", "reverb"],
      sampleNotes: [
    [37, 'Cs2'], [40, 'E2'], [42, 'Fs2'], [45, 'A2'],
    [48, 'C3'], [51, 'Ds3'], [54, 'Fs3'], [57, 'A3'],
    [60, 'C4'], [63, 'Ds4'], [66, 'Fs4'], [69, 'A4'],
    [72, 'C5'], [75, 'Ds5'], [78, 'Fs5'], [81, 'A5'], [84, 'C6']
  ], sampleOffset: 0.024, cutoffByString: [10000, 9000, 8000, 7000, 6000, 5400, 4800],
      duration: 0.85, fallbackQ: 1.4, fallbackCutoff: 5400,
      fallbackAttack: 11, fallbackFloor: 420, fallbackDecay: 2.8,
      fallbackTime: 0.72, fallbackMix: [["triangle", 0.56], ["sawtooth", 0.34]], fallbackPeak: 0.26,
      fx: { eq: [110, 420, 1800, 4600], amp: [110, 850, 70, 6800] }
    }
  };
  for (const profile of Object.values(window.InstrumentProfiles)) {
    for (const tuning of Object.values(profile.tunings)) tuning.midis = tuning.freqs.map(f => Math.round(69 + 12 * Math.log2(f / 440)));
  }
})();
