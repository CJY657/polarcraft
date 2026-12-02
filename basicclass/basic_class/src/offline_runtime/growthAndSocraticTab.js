// ============================================================================
// Tab 3: Student-Friendly Stuck-In-Lab Helper + Dual-Stage "Sprout New Idea" Workbench (V3.0)
// Warm Paper & Ink Editorial Studio — zero AI slop, 100% preserved selectors & logic.
// ============================================================================

import { escapeHtml, formatInlineMathText, uiIcon } from "./mathAndHelpers.js";

const SOCRATIC_SCENARIOS = [
  {
    id: "soc-4red",
    tag: "冰洲石 · I4",
    dilemma: "绿光(532nm)打进水中冰洲石，为什么侧面看到四束红光而不是两束？",
    hsSteps: [
      "线索 1（先进门分两路）：一束绿光刚钻进冰洲石时，因为双折射先被劈成了哪两束分开跑的绿光？（提示：一静一动的 o 光和 e 光）",
      "线索 2（高楼跳下变红光）：这两路绿光在石头里遇到微量发光杂质，电子吸收高能量绿光跳上高楼，滑落一点能量后再跳下来，吐出了更长波长的红光。",
      "线索 3（出门再各分两路 = 4路）：每一路绿光激发出来的红光，自己往冰洲石外面跑的时候又会被双折射劈成两路垂直偏振光。2 路激发 × 2 路出射 = 4 束红光。在入口前加一片偏振片只放 1 路绿光进去，立刻就只剩 2 束红光。",
    ],
    steps: [
      "第一步追问（传播分路）：一束 532nm 绿光进入冰洲石后，由于晶体双折射先分成了哪两束空间分开的激发光？（提示：寻常光 o 与非常光 e）",
      "第二步追问（微观变色）：为什么绿光能变成更长波长的红光，而 650nm 红光打进去却不发红光？（提示：光子能量 E=hc/λ、杂质能级激发与斯托克斯位移）",
      "第三步追问（发射检偏）：每一条激发光路上的杂质离子发出的红光，在各向异性晶体中传播或经偏振片观察时，又会分成几个正交偏振分量？（2 × 2 = 4 路；先用起偏器固定入射偏振，看四路是否退化为两路来实验验证。）",
    ],
    concepts: ["birefringence", "oe", "impurity", "stokes_shift", "malus"],
    hsPrompt:
      "我是高中生，在做绿光激光照射水中冰洲石的实验，亲眼看到了四束红光！请不要堆大学公式，分三步帮我确认我的理解对不对：1）绿光进去先双折射分两路；2）微量杂质吸收绿光发出红光（为什么红光激光打进去不发红光？）；3）怎么用一片偏振片放在入口前，亲手把4束红光变成2束来验证我的猜想？",
    prompt:
      "我在做532nm绿光激光穿过水中冰洲石的实验，侧向观察到四条红色发光路径，且旋转检偏片时出现交替明暗。请区分：1）入射绿光在晶体内的 o/e 双折射分束；2）杂质中心受激发射红光的斯托克斯位移；3）发射红光在晶体内传播或检偏时的正交偏振分解。请给出一个只改变入射偏振角就能判别『2路激发×2路发射』的对照实验步骤，不要直接假设杂质必为某种特定离子。",
  },
  {
    id: "soc-afterglow",
    tag: "冰洲石 · I5/I6",
    dilemma: "紫光激发的红光余晖肉眼看比绿光短约 100ms，能直接说发光寿命变短了吗？",
    hsSteps: [
      "线索 1（半衰期 vs 肉眼看不见）：想象两桶温度一模一样的热水按同样快慢变凉（真实寿命不变），如果甲桶水本来就少一半，它是不是会更早凉到你手摸不出来的程度？",
      "线索 2（检查起始亮度）：紫光激光打进冰洲石时，如果激发出的初始红光本来就比绿光暗一截，那关灯后它自然会提前跌破人眼和手机看不见的暗度门槛。",
      "线索 3（怎么公平比对）：把绿光和紫光的初始红光亮度调到一样亮，并在暗室里锁定手机慢动作曝光，数一数亮度每减半一次花多少毫秒。",
    ],
    steps: [
      "第一步追问（概念辨析）：你用手机或肉眼测到的『还能看见红光的持续时间 t_vis』，和物理速率方程 I(t)=A·exp(-t/τ) 里的『本征衰减时间常数 τ』是同一个物理量吗？",
      "第二步追问（阈值效应）：根据 t_vis = τ·ln(A/S_th)，如果两次实验本征寿命 τ 完全不变，仅仅因为紫光功率或吸收差异导致初始亮度 A 只有绿光的一半，t_vis 会缩短多少？",
      "第三步追问（规范化判别）：怎样利用多波长并联共用快门光路 + 窄带滤光片，在同一帧画面、统一背景阈值下抽出真实衰减斜率？",
    ],
    concepts: ["lifetime", "visible", "exposure", "shutter", "control"],
    hsPrompt:
      "我是中学生，做实验发现关掉绿光后冰洲石红光余晖能看260毫秒，换成紫光只能看160毫秒。老师提示我『肉眼看见的时间短不一定代表发光衰减变快了』。请用生活里好懂的例子（比如沙漏或热水变凉）帮我讲明白为什么起始亮度和环境暗度会影响肉眼看见的时长，并教我用手机慢动作怎么测才公平！",
    prompt:
      "同一块冰洲石在532nm绿光和405nm紫光激发下发射光谱形状相近，但手机拍摄到的可见余晖时长相差约100ms（约260ms vs 160ms）。请用单指数阈值公式 t_vis = τ ln(A/S_th) 解释为什么可见时长差异不能直接等同于本征寿命 τ 改变，并帮我设计一套共用DLP液晶快门、控制起始亮度与背景阈值的判别实验方案。",
  },
  {
    id: "soc-rupert",
    tag: "色偏振 · C2",
    dilemma: "鲁伯特之泪在偏振片下有绚丽彩虹条纹，能直接看某一点颜色读出它的内力大小吗？",
    hsSteps: [
      "线索 1（圆水滴不是平尺子）：透明直尺厚薄均匀，光线直穿过去；但鲁伯特之泪是个圆鼓鼓的玻璃水滴，光在空气里照上去边缘全被折射歪了（想想上一关冰洲石怎么消表面折射：泡水或甘油）。",
      "线索 2（颜色是整条路攒出来的）：光线穿过整颗立体水滴，你看到的一个彩色像素点，其实是光线一路穿过外壳和内芯所有受力层累加起来的总账。",
      "线索 3（彩虹会转圈重样）：光程差每多加一整圈波长，颜色又会轮回得很像。先泡进透明甘油或水里拍清条纹，跟均匀薄片做对比，避免指着单点直接报应力数值。",
    ],
    steps: [
      "第一步追问（薄板假设检查）：平面光弹公式 Δn = C(σ₁−σ₂) 要求光线沿直线穿过厚度已知的均匀薄板；鲁伯特之泪是什么几何形状？",
      "第二步追问（曲面折射与积分）：空气中光线穿过高曲率玻璃滴会发生强烈界面折射甚至全反射暗区（如何用折射率匹配液改善？），且出射相位差是沿整条三维路径的积分。",
      "第三步追问（多值模糊）：正交检偏透射率 sin²(πΓ/λ) 是周期函数，不同级次的干涉色可能非常相似，如何结合旋转检偏或换单色光消歧？",
    ],
    concepts: ["chromatic", "retardance", "stress", "matching", "inverse"],
    hsPrompt:
      "我把鲁伯特之泪放在手机白屏和偏振片中间拍到了超漂亮的彩色条纹！我想知道：1）为什么把它泡进清水或甘油里拍，边缘的黑边就变清楚了？2）为什么不能光看照片上某一点是红色还是绿色，就直接说那一点受力有多大？请用高中生好懂的话讲讲！",
    prompt:
      "我在正交偏振系统下观察鲁伯特之泪的色偏振条纹。请解释为什么不能把三维曲面玻璃滴上的单个像素颜色直接换算成局部点应力：1）空气界面强折射与浸液折射率匹配的作用；2）沿光路三维应力张量积分的正/反问题非唯一性；3）在不破坏样品的前提下有哪些可定量的对照测量？",
  },
  {
    id: "soc-sugar",
    tag: "旋光 · O2",
    dilemma: "激光打进长糖水管，侧面看到一节亮一节暗，这是拍到了光走螺旋线的弯曲轨迹吗？",
    hsSteps: [
      "线索 1（光走直线没拐弯）：糖水搅拌均匀后各处折射率一样，激光在里面是笔直往前跑的。真正沿途旋转的，是光波横向振动的偏振方向。",
      "线索 2（为什么侧面某几节会变黑）：你能从侧面看见光柱，靠的是水里微粒把光往侧面散射到你眼里。当走到某一截，光的振动方向刚好水平指着你的眼睛时，横波没法顺着振动轴往你眼睛发射，所以那一截是暗的。",
      "线索 3（一招当场验证）：保持一切不动，站起来从管子正上方往下看，刚才侧面看最黑的那一截，从头顶看会变成最亮的。",
    ],
    steps: [
      "第一步追问（传播方向 vs 偏振方向）：糖水是均匀溶液，光束本身是沿直线传播还是弯着走？真正随位置 z 线性旋转 φ(z)=φ₀+κz 的是什么矢量？",
      "第二步追问（偶极散射选择性）：你从侧面 90° 能看见光束，靠的是水中微粒或分子的侧向偶极散射。当局部线偏振电场恰好指向你的眼睛时，横波偶极子朝视线方向辐射强度是多少？",
      "第三步追问（可证伪预言）：如果旋转入射端的起偏片角度 φ₀，整根管子侧面的亮暗条纹会怎样移动？换个观察方位角（如从正上方看）亮暗位置又差多少度？",
    ],
    concepts: ["rotation", "dispersion", "angle", "control"],
    hsPrompt:
      "我把绿光激光打进长长的白糖水管，从侧面看居然一节亮一节暗像斑马线一样！同学说这是光线在糖水里走螺旋线弯着跑，我觉得不对。请用高中横波的道理帮我讲清楚真正原因，并教我一个换角度观察就能当场说服同学的小动作！",
    prompt:
      "线偏振激光射入长蔗糖溶液管时，从侧面观察到周期性明暗条纹（白光下呈彩色斜带）。请用圆双折射引起的线偏振面旋转 φ(z)=φ₀+κz 与瑞利偶极散射方向因子解释这一现象，澄清为什么它不是『光子螺旋轨迹照片』，并给出旋转起偏器或改变侧视观察角时的定量预言。",
  },
];

export function renderGrowthTab(data, state) {
  const isBeginner = state.audience === "beginner";
  const activeSocId = state.activeSocraticId || SOCRATIC_SCENARIOS[0].id;
  const activeSoc = SOCRATIC_SCENARIOS.find((s) => s.id === activeSocId) || SOCRATIC_SCENARIOS[0];
  const conceptMap = new Map(data.concepts.map((c) => [c.id, c]));
  const customSprouts = state.customSprouts || [];
  const visibleSprouts = state.visibleCustomSprouts || customSprouts;
  const presetParent = state.presetPlantStepId || "E08";

  const stepsToRender = isBeginner && activeSoc.hsSteps ? activeSoc.hsSteps : activeSoc.steps;
  const promptToRender = isBeginner && activeSoc.hsPrompt ? activeSoc.hsPrompt : activeSoc.prompt;

  return `
    <div class="bc-container">
      <!-- Section 1: Socratic Lab Dilemma Helper (Unified Split Studio) -->
      <section class="bc-section">
        <div class="bc-page-head">
          <div>
            <h2 class="pc-display-md" style="margin:0">遇到反常现象？顺着 3 条线索自己推演真相</h2>
            <p class="pc-subtitle">从高频实验卡壳场景切入，先逐条拆解物理因果，再对照概念卡与提问词深入追问。</p>
          </div>
          <span class="pc-badge pc-badge-stars-2">${
            isBeginner ? "中学直觉启发版" : "本科定量启发版"
          }</span>
        </div>

        <div class="studio-split-panel">
          <div class="studio-split-rail">
            ${SOCRATIC_SCENARIOS.map(
              (sc) => `
              <div class="calc-rail-item ${sc.id === activeSoc.id ? "is-active" : ""}" data-pick-soc="${sc.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                  <span style="font-family:var(--font-mono);font-size:12px;color:var(--pc-jade-teal);font-weight:600">${escapeHtml(sc.tag)}</span>
                  <span style="font-size:12px;color:var(--clay-muted)">查看 →</span>
                </div>
                <div style="font-weight:500;font-size:13.5px;line-height:1.45;color:var(--clay-ink)">${escapeHtml(sc.dilemma)}</div>
              </div>
            `
            ).join("")}
          </div>

          <div class="studio-split-stage">
            <h3 style="margin:0 0 16px;font-size:18px;font-weight:600;color:var(--clay-ink);line-height:1.4;letter-spacing:-0.015em">${escapeHtml(activeSoc.dilemma)}</h3>
            <div style="margin-bottom:20px">
              ${stepsToRender
                .map(
                  (st, i) => `
                <details class="ui-disclosure ui-disclosure--flush" ${i === 0 ? "open" : ""}>
                  <summary>
                    <span style="display:inline-flex;align-items:center;gap:9px">
                      <span class="bc-quick-num" style="margin:0">0${i + 1}</span>
                      <span>第 ${i + 1} 条启发线索</span>
                    </span>
                  </summary>
                  <div class="ui-disclosure-body" style="padding-left:4px;padding-right:4px">${formatInlineMathText(st)}</div>
                </details>
              `
                )
                .join("")}
            </div>

            <div class="wb-section" style="margin-top:0;margin-bottom:18px">
              <div class="wb-section-heading">关联概念卡（点击跳转至图谱）</div>
              <div style="display:flex;flex-wrap:wrap;gap:4px">
                ${activeSoc.concepts
                  .map((kid) => {
                    const kc = conceptMap.get(kid);
                    return `<button class="wiki-chip" data-jump-concept="${kid}">${escapeHtml(kc ? kc.name : kid)} →</button>`;
                  })
                  .join("")}
              </div>
            </div>

            <div class="ui-static-box">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;flex-wrap:wrap">
                <span style="font-size:12.5px;font-weight:600;color:var(--clay-ink)">继续追问 AI 助教或指导教师</span>
                <button class="pc-btn-primary pc-btn-sm" data-copy-prompt="${escapeHtml(promptToRender)}">
                  ${uiIcon("copy", 13)} 复制提问词
                </button>
              </div>
              <div style="font-size:13px;color:var(--clay-body);line-height:1.65">“${escapeHtml(promptToRender)}”</div>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 2: Plant a New Idea onto the Live Mind-Map -->
      <section class="bc-section">
        <div style="display:grid;grid-template-columns:1.18fr 0.82fr;gap:20px;align-items:start" class="bc-hero-grid">
          <div class="clay-card-white">
            <h2 class="pc-display-md" style="margin:0 0 6px">${
              isBeginner ? "记下我的实验新奇想" : "提交新实验分支提案"
            }</h2>
            <p style="margin:0 0 18px;font-size:13.5px;color:var(--clay-muted);line-height:1.6">
              ${
                isBeginner
                  ? "写下你观察到的有趣现象、猜想原因以及想怎么试一下。提交后会自动作为新芽挂到你的专属实验树上。"
                  : "记录触发观察、并列竞争假说与单一变量对照方案。提交后立即同步至实验学习树与关联图，支持导出 JSON 或发送至虚拟课题组。"
              }
            </p>

            <form id="sprout-form" style="display:grid;gap:13px">
              <div class="form-two-col" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                <label class="ui-field-label">挂载父实验步骤 *
                  <select id="sp-parent" class="ui-select">
                    ${data.experimentSteps
                      .map(
                        (s) => `<option value="${s.id}" ${s.id === presetParent ? "selected" : ""}>${s.id} · ${escapeHtml(s.branch)}｜${escapeHtml(s.title)}</option>`
                      )
                      .join("")}
                  </select>
                </label>
                <label class="ui-field-label">你的昵称 / 小组名
                  <input id="sp-author" class="ui-input" type="text" placeholder="例如：高一探索小分队" />
                </label>
              </div>

              <label class="ui-field-label">${isBeginner ? "给你的新点子起个简明标题 *" : "新分支简明标题 *"}
                <input id="sp-title" class="ui-input" type="text" required placeholder="${
                  isBeginner ? "例如：用偏振片看看不同牌子的矿泉水瓶哪里受力最大" : "例如：不同产地天然方解石的红光余晖与光谱指纹对比"
                }" />
              </label>

              <label class="ui-field-label">${isBeginner ? "1. 我看到了什么有趣或反常的现象 *" : "触发这一想法的实验现象或反常细节 *"}
                <input id="sp-trigger" class="ui-input" type="text" required placeholder="${
                  isBeginner ? "例如：把塑料水瓶放在手机白屏前拿偏振片看，发现瓶底彩色特别密" : "例如：发现两块外观同样透明的冰洲石在405nm下余晖肉眼亮度明显不同"
                }" />
              </label>

              <label class="ui-field-label">${isBeginner ? "2. 我想搞明白的问题与猜想 *" : "拟回答的具体问题与并列竞争解释 *"}
                <textarea id="sp-question" class="ui-textarea" rows="2" required placeholder="${
                  isBeginner
                    ? "例如：捏扁水瓶时彩色条纹会不会跟着跑？我猜条纹越密的地方塑料被拉得越紧。"
                    : "问题：差异来自杂质浓度还是表面散射？解释A：发光中心含量不同；解释B：晶体厚度与散射造成收集效率不同。"
                }"></textarea>
              </label>

              <div class="form-two-col" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                <label class="ui-field-label">${isBeginner ? "3. 我打算怎么动手验证（选填）" : "控制单一变量的对照光路方案"}
                  <input id="sp-path" class="ui-input" type="text" placeholder="${
                    isBeginner ? "例如：固定手机屏幕亮度，对比捏瓶子前后的照片" : "例如：纯水浸没并列同框拍摄，共用DLP快门"
                  }" />
                </label>
                <label class="ui-field-label">${isBeginner ? "手边可用的器材（选填）" : "低成本日用品 / 实验室器材清单"}
                  <input id="sp-gear" class="ui-input" type="text" placeholder="${
                    isBeginner ? "例如：手机白屏、偏振太阳镜片、透明塑料瓶" : "例如：532nm激光笔、3D打印双槽支架、960fps手机"
                  }" />
                </label>
              </div>

              <div class="ui-static-box" style="font-size:12.5px;color:var(--clay-body);line-height:1.58">
                <div style="margin-bottom:7px;display:flex;align-items:flex-start;gap:7px">
                  <span style="margin-top:2px;color:var(--pc-slate-teal)">${uiIcon("lock", 14)}</span>
                  <span><strong>隐私隔离保护：</strong>新点子只挂在实验探索分支下（不改动 4 层标准学科知识树），默认仅自己可见；提交时会自动进行常见物理误区预检。</span>
                </div>
                <label style="display:inline-flex;align-items:center;gap:7px;font-weight:500;color:var(--pc-slate-teal);cursor:pointer;margin-left:21px">
                  <input id="sp-submit-review" type="checkbox" checked />
                  同时提交到「教师审阅后台」请老师把关（批准公开前他人不可见）
                </label>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:2px">
                <button type="submit" class="pc-btn-primary pc-btn-primary--forest">
                  ${uiIcon("sprout", 14)} 保存到我的专属实验树
                </button>
                <button type="button" id="sp-fill-demo" class="pc-btn-secondary">填入示范案例</button>
                <button type="button" id="sp-fill-wrong-demo" class="pc-btn-secondary">测试误区体检案例</button>
                <button type="button" id="sp-export-json" class="pc-btn-secondary">
                  ${uiIcon("download", 13)} 导出 JSON
                </button>
              </div>
            </form>
          </div>

          <!-- Right Column: Open Inquiry Candidates + Visible Custom Sprouts -->
          <div style="display:flex;flex-direction:column;gap:16px">
            <div class="clay-card-white">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                <h3 style="margin:0;font-size:16px;font-weight:600;color:var(--clay-ink)">3 个开放探索候选小课题</h3>
                <span class="pc-badge pc-badge-forest">无预设答案</span>
              </div>
              <div style="display:grid;gap:2px">
                ${data.growthCandidates
                  .map(
                    (g, idx) => `
                  <div class="ui-list-row" style="${idx > 0 ? "border-top:1px solid var(--clay-surface-card);border-radius:8px" : ""}" data-open-sprout="${g.id}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">
                      <strong style="color:var(--pc-forest);font-size:13.5px;font-weight:600">${g.id} · ${escapeHtml(g.title)}</strong>
                      <span class="pc-badge pc-badge-forest">自 ${g.from_case}</span>
                    </div>
                    <div style="font-size:12.5px;color:var(--clay-muted);line-height:1.5">${escapeHtml(g.question)}</div>
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>

            <div class="clay-card-white" style="flex:1">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                <h3 style="margin:0;font-size:15.5px;font-weight:600;color:var(--clay-ink)">当前账号可见的新点子 <span class="tabular-nums" style="color:var(--clay-muted);font-weight:500">(${visibleSprouts.length})</span></h3>
                ${
                  visibleSprouts.length
                    ? `<button id="sp-clear-all" style="border:none;background:none;color:var(--pc-coral);font-size:12px;cursor:pointer;font-weight:500">清空本地记录</button>`
                    : ""
                }
              </div>
              ${
                visibleSprouts.length === 0
                  ? `<div class="ui-static-box" style="font-size:13px;color:var(--clay-muted);line-height:1.58">
                       当前账号下暂无新点子。其他同学未经审核公开的私人草稿会自动物理隔离隐藏。
                     </div>`
                  : `<div style="display:grid;gap:0">
                       ${visibleSprouts
                         .map((sp, idx) => {
                           const st = sp.visibilityStatus || "private_draft";
                           const statusTxt =
                             st === "approved_public"
                               ? "已核准全站公开"
                               : st === "returned_with_feedback"
                               ? "教师已退回指正"
                               : st === "pending_review"
                               ? "待教师把关 · 仅己见"
                               : "私人草稿 · 仅己见";
                           const dotColor =
                             st === "approved_public"
                               ? "var(--pc-forest)"
                               : st === "returned_with_feedback"
                               ? "var(--pc-coral)"
                               : "var(--pc-ochre)";
                           return `
                             <div style="padding:12px 0;${idx > 0 ? "border-top:1px solid var(--clay-line)" : "padding-top:2px"}">
                               <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
                                 <div style="min-width:0;cursor:pointer" data-open-custom-sprout="${sp.id}">
                                   <div style="font-weight:600;font-size:13.5px;color:var(--clay-ink)">${escapeHtml(sp.title)}</div>
                                   <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:5px">
                                     <span class="pc-status-inline"><span class="pc-dot" style="background:${dotColor}"></span>${statusTxt}</span>
                                     <span style="font-size:12px;color:var(--clay-muted)">挂于 ${sp.parentStepId} · 点击在图谱查看</span>
                                   </div>
                                 </div>
                                 <button class="pc-btn-secondary pc-btn-sm" style="flex-shrink:0" data-sync-vlab="${sp.id}">发往课题组</button>
                               </div>
                               ${
                                 sp.aiCheckHint
                                   ? `<div class="ui-static-box ui-static-box--amber" style="margin-top:8px;padding:8px 11px;font-size:12px;color:#7c4d08">${escapeHtml(sp.aiCheckHint)}</div>`
                                   : ""
                               }
                               ${
                                 sp.teacherFeedback
                                   ? `<div class="ui-static-box ui-static-box--crimson" style="margin-top:8px;padding:8px 11px;font-size:12px;color:#822424"><strong>教师批注：</strong>${escapeHtml(sp.teacherFeedback)}</div>`
                                   : ""
                               }
                             </div>
                           `;
                         })
                         .join("")}
                     </div>`
              }
            </div>
          </div>
        </div>
      </section>

      <!-- Section 3: Six Idea Sparks (Architectural 3x2 Hairline Matrix) -->
      <section>
        <div class="bc-page-head">
          <div>
            <h2 class="pc-display-md" style="margin:0">从基础实验走向自主小课题的 6 条路径</h2>
            <p class="pc-subtitle">利用变量替换、反常追问与低成本装置改造，把课堂实验延伸为可验证的小研究。</p>
          </div>
        </div>
        <div class="editorial-matrix-grid">
          ${data.growthMethods
            .map(
              (gm, idx) => `
            <div class="editorial-matrix-cell">
              <div style="font-family:var(--font-mono);font-size:12px;font-weight:600;color:var(--pc-jade-teal);margin-bottom:6px">0${idx + 1}</div>
              <div style="font-weight:600;font-size:15px;color:var(--clay-ink);margin-bottom:7px">${escapeHtml(gm.title)}</div>
              <div style="font-size:12.5px;color:var(--clay-muted);margin-bottom:7px;line-height:1.58"><strong style="color:var(--clay-body)">寻找线索：</strong>${escapeHtml(gm.spark)}</div>
              <div style="font-size:12.5px;color:var(--clay-body);line-height:1.58"><strong>动手验证：</strong>${escapeHtml(gm.action)}</div>
            </div>
          `
            )
            .join("")}
        </div>
      </section>
    </div>
  `;
}
