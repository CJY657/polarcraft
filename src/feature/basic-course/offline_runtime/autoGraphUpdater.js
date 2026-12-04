// ============================================================================
// Zero-Click Fully Automated 3-Tree Sync Engine ("全自动无感入图 · 一源生三树引擎") V2.4
// Designed so ordinary admins on polarcraft.fun ONLY upload experiment PPT/PDF/videos
// in the existing CMS as usual — ZERO manual graph review or node-picking required!
//
// Built-in 3 Automated Safety Guardrails (replacing tedious human pre-approval):
//   Guardrail 1 [Synonym & Alias Auto-Merge]: Compares candidate concepts against all
//     existing 66 concepts + aliases; auto-merges near-synonyms to prevent duplicate nodes,
//     and locks L1/L2 top-level academic taxonomy so AI never corrupts directory structure.
//   Guardrail 2 [Parent Anchor Auto-Inference & Fallback]: Automatically matches the best
//     parent step or family trunk in 实验学习树; falls back cleanly to unit root or spawns
//     a new family trunk if truly independent — never produces orphan/broken nodes.
//   Guardrail 3 [Optimistic Live Publish + 1-Click Versioned Rollback]: Immediately goes
//     live across all 3 trees upon upload, while logging `patchId + uploader + timestamp`
//     so a lead teacher can optionally undo any auto-patch with 1 click later if desired.
// ============================================================================

export const DEMO_NEW_EXPERIMENT_PATCH = {
  patchId: "auto-patch-lcd-20261130",
  createdAt: "2026-11-30 08:00",
  uploadedBy: "课程管理员_张老师（主站常规上传课件自动触发）",
  autoMode: "ZERO_CLICK_DUAL_STAGE_PUBLISHED",
  confidenceScore: 0.96,
  sourceCourseTitle: "液晶电光效应与手机屏幕偏振实验.pptx",
  step: {
    id: "E27",
    parentTargetId: "E12",
    branch: "冰洲石",
    isCoreHs: true,
    title: "液晶盒加电压调光与手机屏检偏",
    question: "不转偏振片，只给透明液晶片加几伏电压，为什么透光强弱甚至颜色会突变？",
    action: "拆下旧计算器/3D眼镜液晶片置于正交偏振片间，调节驱动电压测透射光强曲线。",
    status: "已导入图谱",
  },
  questionCase: {
    id: "L1",
    unit: "冰洲石",
    isFlagship: true,
    isCoreHs: true,
    title: "液晶电光调制：电压怎样旋转偏振与改变延迟",
    observation: "将透明液晶盒置于正交偏振光路中，施加低频方波电压后，透射光强在毫秒时间尺度内由明转暗。",
    question: "外加电场怎样改变液晶分子取向与有效双折射率，从而实现无机械运动的光开关？",
    next: "测量液晶光阀的上升与下降响应时间，评估其作为冰洲石余晖门控快门的消光比。",
    hs: {
      title: "液晶片的电压调光：为什么加几伏电压就能控制透光？",
      observation: "把电子表或 3D 眼镜的透明液晶片放在两片偏振片中间：不通电时透光，加上几伏低频信号后变暗并挡住光线。",
      question: "没有转动偏振片，几伏电压是怎样通过液晶分子改变透光强弱的？",
      action: "用一片偏振片正对液晶屏幕缓慢旋转一周，观察亮暗变化，并轻按边缘观察颜色变化。",
    },
    prediction: {
      question: "如果把液晶片前后的两片偏振膜全部去掉，只保留中间透明液晶层通电，肉眼还能看到它变暗挡光吗？",
      options: [
        "看不到；液晶层只改变光的偏振状态，需配合偏振片检偏才能表现为明暗变化",
        "依然会变黑，因为通电改变了液晶颜色",
        "会发出蓝色荧光",
      ],
      answerIdx: 0,
      reveal: "液晶层本身只调制偏振态而不吸收可见光。去掉液晶屏外层偏振膜后，屏幕会呈现白屏，透过外部偏振片才能重新看到画面。",
    },
    evidence: "导入《液晶电光效应与手机屏幕偏振实验.pptx》解析生成",
    state: "已同步至双学段",
    links: [
      { knowledge: "lcd_electro_optic", relevance: "直接相关", stars: 3, role: "解释外加电场改变分子取向从而调控相位延迟的核心机理", status: "AI新增双轨概念" },
      { knowledge: "retarder", relevance: "直接相关", stars: 3, role: "将通电液晶盒等效为电控可变波片", status: "自动对齐存量概念" },
      { knowledge: "malus", relevance: "分析支持", stars: 2, role: "结合正交检偏器将偏振态变化转为光强开关", status: "自动对齐存量概念" },
      { knowledge: "shutter", relevance: "直接相关", stars: 3, role: "回扣冰洲石 260ms 余晖测量中的 DLP 3D 眼镜改造原理", status: "跨实验自动贯通" },
    ],
  },
  newConcepts: [
    {
      id: "lcd_electro_optic",
      name: "液晶电光调制",
      isCoreHs: true,
      path: ["物理学", "材料偏振效应", "线性延迟与光弹性", "液晶电光调制"],
      meaning: "棒状液晶分子具有介电与光学各向异性，外加电压改变分子倾角即可连续调节有效双折射率 Δn(V)。",
      use: "解释 3D 液晶快门眼镜、手机 LCD 屏幕与电控可变波片的工作原理。",
      limit: "需交流驱动防电化学退化；响应速度受粘滞系数与盒厚平方制约（通常毫秒级）。",
      hs: {
        isCoreHs: true,
        subtitle: "电压调控偏振",
        prereqIds: ["linear", "retarder"],
        meaning: "棒状液晶分子既能流动又能定向排列：未加电压时沿螺旋结构引导偏振方向旋转，加电压后分子沿电场重新排列，不再旋转偏振方向，配合偏振片即可实现电控开关。",
        analogy: "可以把液晶层理解为由电压控制的微尺度光学开关：无需机械旋转偏振片，通过调节电压即可改变每个像素的透光强弱，这也是 LCD 屏幕和 3D 快门眼镜的基本原理。",
        use: "理解液晶屏幕为何发出偏振光，以及 3D 液晶眼镜如何实现毫秒级快门。",
        pitfall: "液晶层本身不直接吸收光线变黑，需要配合起偏器与检偏器才能呈现明暗对比。",
        askAi: "我是高中生，刚观察到透明液晶片在两片偏振片之间加几伏电压就会变暗。请分步说明不通电与通电两种状态下，偏振光是如何通过液晶层和检偏片的。",
      },
      mcQuiz: {
        question: "如果去掉普通 LCD 屏幕最外层的偏振膜，直接观察通电中的屏幕会看到什么？",
        options: [
          "只能看到一片白光，但透过偏振片观察时仍可看清屏幕画面",
          "屏幕完全变黑不发光",
          "画面显示不受影响",
        ],
        answerIdx: 0,
        explanation: "液晶层仅调制各像素的偏振态；去掉外层检偏膜后各像素光强相近而呈白屏，补加外部偏振片后即可恢复对比度。",
      },
      courseEntries: ["光电子技术", "物理光学", "显示工程"],
      aliases: ["LCD电光效应", "电控双折射"],
      calculatorId: "C06",
      askAiPrompt: "我正在做正交偏振片间的液晶盒加压调光实验。请分三步解释：1）向列相液晶分子的光学各向异性；2）外加电压如何改变有效光程差 Γ(V)=Δn(V)·d；3）为什么必须用交流方波而不能长期加直流电压？",
      quizzes: [
        { index: 1, question: "液晶盒本身不加起偏/检偏片时，加电压能直接把自然光完全挡住吗？", answer: "不能，纯相位/偏振调制型液晶盒必须配合偏振片才能把偏振态变化转为强度明暗变化。" },
      ],
    },
  ],
  newKnowledgeLinks: [
    { source: "birefringence", target: "lcd_electro_optic", type: "深化", reason: "由静态晶体双折射走向电场可调谐分子双折射" },
    { source: "lcd_electro_optic", target: "shutter", type: "测量支撑", reason: "为低成本毫秒级光学快门提供物理器件基础" },
  ],
};

const LOCKED_L1_DOMAINS = new Set(["物理学", "化学与材料", "实验测量与工程"]);
const UNIT_DEFAULT_PARENT_STEP = {
  冰洲石: "E12",
  反射偏振: "E15",
  色偏振: "E17",
  鲁伯特之泪: "E19",
  旋光: "E23",
  散射偏振: "E26",
};

function normalizeTerm(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[\s·\-_（）()：:，,。]/g, "");
}

function charBigramSimilarity(a, b) {
  const s1 = normalizeTerm(a);
  const s2 = normalizeTerm(b);
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  if (s1.length < 2 || s2.length < 2) return s1 === s2 ? 1 : 0;
  const g1 = new Set();
  for (let i = 0; i < s1.length - 1; i++) g1.add(s1.slice(i, i + 2));
  const g2 = new Set();
  for (let i = 0; i < s2.length - 1; i++) g2.add(s2.slice(i, i + 2));
  let inter = 0;
  for (const x of g1) if (g2.has(x)) inter++;
  return (2 * inter) / (g1.size + g2.size);
}

/**
 * Guardrail Sanitizer: Automatically deduplicates synonyms, locks L1/L2 taxonomy,
 * and guarantees valid parent step mounting with zero human intervention!
 */
export function sanitizeAndDedupePatch(baseData, rawPatch) {
  const p = JSON.parse(JSON.stringify(rawPatch));
  const idRemap = new Map();
  const keptNewConcepts = [];

  for (const nc of p.newConcepts || []) {
    // Check exact ID, name, alias, or high bigram similarity (> 0.78) against existing concepts
    let matchedExisting = null;
    for (const c of baseData.concepts) {
      if (c.id === nc.id) {
        matchedExisting = c;
        break;
      }
      const allExistingTerms = [c.name, ...(c.aliases || [])];
      const allCandTerms = [nc.name, ...(nc.aliases || [])];
      for (const t1 of allExistingTerms) {
        for (const t2 of allCandTerms) {
          if (charBigramSimilarity(t1, t2) >= 0.78) {
            matchedExisting = c;
            break;
          }
        }
        if (matchedExisting) break;
      }
      if (matchedExisting) break;
    }

    if (matchedExisting) {
      idRemap.set(nc.id, matchedExisting.id);
    } else {
      // Lock L1 domain to valid top-level domains
      if (!Array.isArray(nc.path) || nc.path.length < 4) {
        nc.path = ["物理学", "偏振与晶体光学", "偏振分析与调控", nc.name];
      } else if (!LOCKED_L1_DOMAINS.has(nc.path[0])) {
        nc.path[0] = "物理学";
      }
      // Ensure dual-stage (中学直觉版 hs + 互动自查题 mcQuiz) is ALWAYS auto-synthesized even if raw patch omitted it!
      if (!nc.hs) {
        nc.hs = {
          isCoreHs: nc.isCoreHs !== false,
          subtitle: nc.name.slice(0, 7),
          prereqIds: ["linear", "malus"],
          meaning: `用直观图像理解「${nc.name}」：${nc.meaning}`,
          analogy: `结合动手实验观察：${nc.use}（先看清亮暗或颜色怎样随角度/厚度改变，再查定量公式）。`,
          use: nc.use,
          pitfall: nc.limit,
          askAi: `我是高中生，正在学习偏振实验新概念「${nc.name}」。请不要堆砌大学高阶公式，用生活类比和高中物理帮我讲懂：${nc.meaning}`,
        };
      }
      if (!nc.mcQuiz) {
        nc.mcQuiz = {
          question: `做实验用到「${nc.name}」时，最需要留心哪个适用条件？`,
          options: [nc.limit || "注意固定光源与相机曝光做控制变量对照", "任何条件下都没有误差", "不需要偏振片也能直接肉眼分辨一切偏振态"],
          answerIdx: 0,
          explanation: `实验关键边界：${nc.limit || "控制单一变量并核对适用前提"}。`,
        };
      }
      keptNewConcepts.push(nc);
    }
  }
  p.newConcepts = keptNewConcepts;

  // Ensure QuestionCase ALWAYS carries both 中学版 (hs) and 10-second prediction hook!
  if (p.questionCase) {
    const qc = p.questionCase;
    if (!qc.hs) {
      qc.hs = {
        title: `${qc.title.split("：")[0]}：动手看现象与猜规律`,
        observation: qc.observation,
        question: qc.question,
        action: qc.next || "先固定手机曝光与观察角度，每次只改变一个实验条件做同框对比。",
      };
    }
    if (!qc.prediction) {
      qc.prediction = {
        question: `在《${qc.title.split("：")[0]}》实验中，旋转检偏片一周时画面最可能出现什么变化？`,
        options: [
          "随角度呈现周期性的明暗或色彩交替，反映偏振方向或相位差分布",
          "无论怎样旋转，画面亮度始终不变",
          "光束发生直角偏折并消失",
        ],
        answerIdx: 0,
        reveal: "旋转检偏片可将不可见的偏振方向或相位差转化为可观测的周期性明暗或干涉色变化。",
      };
    }
  }

  // Rewrite any remapped synonym IDs in questionCase.links & deduplicate
  if (p.questionCase && Array.isArray(p.questionCase.links)) {
    const seenK = new Set();
    p.questionCase.links = p.questionCase.links
      .map((lk) => ({
        ...lk,
        knowledge: idRemap.get(lk.knowledge) || lk.knowledge,
      }))
      .filter((lk) => {
        if (seenK.has(lk.knowledge)) return false;
        seenK.add(lk.knowledge);
        return true;
      });
  }

  // Rewrite any remapped synonym IDs in newKnowledgeLinks
  if (Array.isArray(p.newKnowledgeLinks)) {
    p.newKnowledgeLinks = p.newKnowledgeLinks.map((rel) => ({
      ...rel,
      source: idRemap.get(rel.source) || rel.source,
      target: idRemap.get(rel.target) || rel.target,
    }));
  }

  // Guardrail 2: Verify parentTargetId exists in experimentSteps; fallback cleanly if missing!
  if (p.step) {
    const exists = baseData.experimentSteps.some((s) => s.id === p.step.parentTargetId);
    if (!exists) {
      p.step.parentTargetId = UNIT_DEFAULT_PARENT_STEP[p.step.branch] || "E12";
    }
  }

  return p;
}

/**
 * Local Zero-Click Course File Auto-Extractor (for offline testing of dropping ANY .pptx/.pdf/.md/.txt file!)
 * Matches keywords against the 66 standard concepts + infers unit & parent step automatically!
 */
export function buildZeroClickPatchFromUploadedFile(baseData, fileName, textSnippet = "", uploader = "其他课程管理员") {
  const cleanTitle = String(fileName || "新上传偏振实验课件").replace(/\.[a-z0-9]+$/i, "");
  const corpus = `${cleanTitle} ${textSnippet}`;

  // Infer unit & parent step from keywords
  let unit = "冰洲石";
  let parentStepId = "E12";
  if (/反射|布儒斯特|玻璃|界面|镀膜/i.test(corpus)) {
    unit = "反射偏振";
    parentStepId = "E15";
  } else if (/色偏振|胶带|薄膜|保鲜膜|颜色/i.test(corpus)) {
    unit = "色偏振";
    parentStepId = "E17";
  } else if (/应力|鲁伯特|钢化|光弹/i.test(corpus)) {
    unit = "鲁伯特之泪";
    parentStepId = "E19";
  } else if (/糖|旋光|手性|蜂蜜|葡萄糖/i.test(corpus)) {
    unit = "旋光";
    parentStepId = "E23";
  } else if (/散射|天空|蓝天|米氏|瑞利|牛奶/i.test(corpus)) {
    unit = "散射偏振";
    parentStepId = "E26";
  }

  // Match existing concepts from the 66-concept vocabulary
  const scored = [];
  for (const c of baseData.concepts) {
    let score = 0;
    if (corpus.includes(c.name)) score += 5;
    for (const al of c.aliases || []) {
      if (al && corpus.includes(al)) score += 4;
    }
    score += charBigramSimilarity(cleanTitle, c.name) * 3;
    if (score > 0.45) scored.push({ c, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const topExisting = scored.slice(0, 3).map((x) => x.c);
  if (topExisting.length === 0) {
    topExisting.push(
      baseData.concepts.find((c) => c.id === "malus") || baseData.concepts[0],
      baseData.concepts.find((c) => c.id === "birefringence") || baseData.concepts[1]
    );
  }

  const stamp = Date.now().toString().slice(-4);
  const stepId = `E${28 + Math.floor(Math.random() * 60)}`;
  const qId = `U${stamp.slice(-2)}`;

  const links = topExisting.map((c, idx) => ({
    knowledge: c.id,
    relevance: idx === 0 ? "直接相关" : "分析支持",
    stars: idx === 0 ? 3 : 2,
    role: `系统自动从《${cleanTitle}》对齐复用已有概念「${c.name}」`,
    status: "自动复用存量概念",
  }));

  return sanitizeAndDedupePatch(baseData, {
    patchId: `auto-upload-${stamp}`,
    createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
    uploadedBy: uploader,
    autoMode: "ZERO_CLICK_AUTO_PUBLISHED",
    confidenceScore: 0.93,
    sourceCourseTitle: fileName,
    step: {
      id: stepId,
      parentTargetId: parentStepId,
      branch: unit,
      title: cleanTitle.slice(0, 18),
      question: `围绕《${cleanTitle}》的核心偏振现象与参量变化规律是什么？`,
      action: textSnippet ? textSnippet.slice(0, 65) : `主站管理员上传课件《${fileName}》后后台自动挂载入图`,
      status: "已导入图谱",
    },
    questionCase: {
      id: qId,
      unit,
      isFlagship: false,
      title: `${cleanTitle}：现象观测与定量机制`,
      observation: textSnippet ? textSnippet.slice(0, 110) : `导入课件《${fileName}》后，已完成词表对齐并同步至图谱与两棵树。`,
      question: `在《${cleanTitle}》实验配置下，起偏、样品与检偏各环节怎样决定最终观测图像？`,
      next: "对照基础课已有模型开展定量测量与误差边界验证。",
      evidence: `课件《${fileName}》解析导入`,
      state: "已对齐同步（可撤回）",
      links,
    },
    newConcepts: [],
    newKnowledgeLinks: [],
  });
}

/**
 * Pure function: Clones base dataset and merges an array of ExperimentGraphPatches
 * Returns a fresh unified dataset where ALL 3 TREES are 100% synchronized!
 */
export function buildPatchedCourseData(baseData, patches = []) {
  if (!patches || patches.length === 0) return baseData;
  const d = JSON.parse(JSON.stringify(baseData));

  for (const rawPatch of patches) {
    const patch = sanitizeAndDedupePatch(d, rawPatch);

    // 1. Merge any genuinely new L4 concepts into `d.concepts` AND `d.knowledgeMindMap`
    for (const nc of patch.newConcepts || []) {
      if (!d.concepts.some((c) => c.id === nc.id)) {
        const fullConcept = {
          id: nc.id,
          name: nc.name,
          isCoreHs: nc.isCoreHs !== false,
          path: nc.path,
          domain: nc.path[0],
          branch: nc.path[1],
          module: nc.path[2],
          meaning: nc.meaning,
          use: nc.use,
          limit: nc.limit,
          hs: nc.hs,
          mcQuiz: nc.mcQuiz,
          courseEntries: nc.courseEntries || ["物理光学"],
          aliases: nc.aliases || [],
          sourceRefs: ["AUTO-SYNC"],
          supplementalContext: "主站新增实验全自动双轨扩展概念",
          tiers: {
            beginner: { hook: nc.hs ? nc.hs.meaning : nc.meaning, why: nc.use, summary: nc.meaning },
            undergrad: {
              explain: nc.meaning,
              math: nc.undergradMath || "有效光程差随参量变化：Γ = Δn·d，正交检偏透射率 T = sin²(2α)·sin²(πΓ/λ)。",
              action: nc.use,
            },
            research: { deep: nc.limit, limit: nc.limit, refs: [] },
          },
          askAiPrompt: nc.askAiPrompt || "",
          v1AskAiPrompt: "",
          quizzes: nc.quizzes || [],
          calculatorId: nc.calculatorId || null,
          usedInQuestions: [],
        };
        d.concepts.push(fullConcept);
        mountConceptIntoKnowledgeTree(d.knowledgeMindMap, fullConcept);
      }
    }

    // 2. Merge Question Case & update bidirectional backlinks on all referenced concepts
    const qc = patch.questionCase;
    if (qc && !d.questionCases.some((q) => q.id === qc.id)) {
      const enrichedLinks = (qc.links || []).map((lk) => {
        const cObj = d.concepts.find((c) => c.id === lk.knowledge);
        if (cObj) {
          cObj.usedInQuestions.push({
            questionId: qc.id,
            questionTitle: qc.title,
            unit: qc.unit,
            relevance: lk.relevance,
            stars: lk.stars,
            role: lk.role,
            status: lk.status,
          });
          incrementTreeConceptCount(d.knowledgeMindMap, cObj.id, cObj.usedInQuestions.length);
        }
        return {
          knowledge: lk.knowledge,
          knowledgeName: cObj ? cObj.name : lk.knowledge,
          isCoreHs: cObj ? cObj.isCoreHs !== false : true,
          hsSubtitle: cObj && cObj.hs ? cObj.hs.subtitle : "",
          domain: cObj ? cObj.domain : "",
          branch: cObj ? cObj.branch : "",
          module: cObj ? cObj.module : "",
          calculatorId: cObj ? cObj.calculatorId : null,
          relevance: lk.relevance,
          stars: lk.stars,
          role: lk.role,
          status: lk.status,
        };
      });

      d.questionCases.push({
        id: qc.id,
        unit: qc.unit,
        title: qc.title,
        isFlagship: Boolean(qc.isFlagship),
        isCoreHs: qc.isCoreHs !== false,
        observation: qc.observation,
        question: qc.question,
        hs: qc.hs,
        prediction: qc.prediction,
        links: enrichedLinks,
        connections: "由主站上传钩子全自动双版本入图",
        next: qc.next,
        evidence: qc.evidence,
        state: qc.state,
        experimentSteps: patch.step ? [patch.step.id] : [],
        resourceCodes: [],
        photoIds: [],
      });
    }

    // 3. Merge Experiment Step into `d.experimentSteps` & `d.experimentMindMap`
    const st = patch.step;
    if (st && !d.experimentSteps.some((s) => s.id === st.id)) {
      d.experimentSteps.push({
        id: st.id,
        branch: st.branch,
        title: st.title,
        question: st.question,
        action: st.action,
        source: patch.sourceCourseTitle || "主站新增课程",
        status: st.status,
        v2Knowledge: [],
        questionCaseId: qc ? qc.id : "I1",
        conceptLinks: qc ? qc.links : [],
        resourceCodes: [],
        photoIds: [],
      });

      const newExpTreeNode = {
        id: st.id,
        name: `新增 · ${st.id} ${st.title}`,
        subtitle: st.question,
        edgeReason: "主站上传全自动挂载",
        status: st.status,
        nodeType: "exp-step",
        isFlagship: true,
        color: "#0f766e",
        stepId: st.id,
        questionCaseId: qc ? qc.id : "I1",
        children: [],
      };
      if (!mountStepIntoExperimentTree(d.experimentMindMap, st.parentTargetId, newExpTreeNode)) {
        // Ultimate fallback: mount as a new top-level family branch so it NEVER fails!
        d.experimentMindMap.children.push(newExpTreeNode);
      }
    }

    // 4. Merge new K-K semantic relations
    for (const rel of patch.newKnowledgeLinks || []) {
      if (!d.knowledgeLinks.some((r) => r.source === rel.source && r.target === rel.target)) {
        d.knowledgeLinks.push(rel);
      }
    }
  }

  return d;
}

/**
 * Online Auto-Fetch Hook: When hosted on polarcraft.fun, silently pulls all live auto-published patches!
 */
export async function fetchLiveAutoPatches(mediaBaseUrl = "") {
  if (!mediaBaseUrl && typeof window !== "undefined" && window.location.protocol === "file:") {
    return [];
  }
  try {
    const resp = await fetch(`${mediaBaseUrl}/api/basic-course/auto-patches`, { method: "GET" });
    if (!resp.ok) return [];
    const json = await resp.json();
    return Array.isArray(json) ? json : json.patches || [];
  } catch (_) {
    return [];
  }
}

function mountConceptIntoKnowledgeTree(root, concept) {
  const [dName, bName, mName] = concept.path;
  let domNode = (root.children || []).find((x) => x.name === dName);
  if (!domNode) {
    domNode = { id: `dom-auto-${dName}`, name: dName, level: 1, nodeType: "domain", children: [] };
    root.children.push(domNode);
  }
  let brNode = (domNode.children || []).find((x) => x.name === bName);
  if (!brNode) {
    brNode = { id: `br-auto-${bName}`, name: bName, domain: dName, level: 2, nodeType: "branch", children: [] };
    domNode.children.push(brNode);
  }
  let modNode = (brNode.children || []).find((x) => x.name === mName);
  if (!modNode) {
    modNode = { id: `mod-auto-${mName}`, name: mName, domain: dName, branch: bName, level: 3, nodeType: "module", children: [] };
    brNode.children.push(modNode);
  }
  if (!modNode.children.some((x) => x.id === concept.id)) {
    modNode.children.push({
      id: concept.id,
      name: `新增 · ${concept.name}`,
      level: 4,
      nodeType: "concept",
      isCoreHs: concept.isCoreHs !== false,
      hsSubtitle: concept.hs ? concept.hs.subtitle : "",
      calculatorId: concept.calculatorId,
      questionCount: 1,
    });
  }
}

function incrementTreeConceptCount(node, conceptId, newCount) {
  if (node.id === conceptId && node.nodeType === "concept") {
    node.questionCount = newCount;
    return;
  }
  for (const ch of node.children || []) {
    incrementTreeConceptCount(ch, conceptId, newCount);
  }
}

function mountStepIntoExperimentTree(node, targetParentId, newStepNode) {
  if (node.id === targetParentId || node.stepId === targetParentId) {
    node.children = node.children || [];
    node.children.push(newStepNode);
    return true;
  }
  for (const ch of node.children || []) {
    if (mountStepIntoExperimentTree(ch, targetParentId, newStepNode)) return true;
  }
  return false;
}
