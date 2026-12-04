// ============================================================================
// Khan Academy Style Detailed Concept Lessons — Part 1 (Concepts 1–20)
// Geometry & Wave Optics · Polarization States · Polarization Analysis · Crystal Optics
// All math uses genuine KaTeX LaTeX ($...$ inline, display latex strings).
// ============================================================================

const r = String.raw;

export const PART1_LESSONS = {
  wave: {
    lead: {
      hs: r`光本质上是一种向前高速传播的电磁波。**波长 $\lambda$** 就像波每走一个完整周期迈出的“步长”，**频率 $f$** 则是每秒钟振动的次数——两者相乘恰好等于光速。`,
      undergrad: r`单色平面电磁波在空间上以波数 $k = 2\pi/\lambda$ 周期分布，在时间上以角频率 $\omega = 2\pi f$ 周期振荡。区分**真空波长 $\lambda_0$**、**介质内波长 $\lambda$** 与跨界面守恒的**频率 $f$**，是一切波动光学定量分析的起点。`,
    },
    intuition: [
      r`想象你在操场上甩动一根长跳绳：如果手臂每秒上下甩动 $2$ 次，绳上就会出现规律前进的波峰。**频率 $f$** 就是你手每秒甩动的次数（单位 $\text{Hz}$），而相邻两个波峰之间的空间距离就是**波长 $\lambda$**。`,
      r`在真空中，所有颜色的光都以完全相同的速度 $c \approx 3.00 \times 10^8\text{ m/s}$ 奔跑。既然“每秒跑的总路程”固定，那么每秒振动的次数（$f$）越多，每一步的步长（$\lambda$）就必然越短——这就是为什么频率更高的紫光（$\lambda_0 \approx 405\text{ nm}$）比红光（$\lambda_0 \approx 650\text{ nm}$）波长短得多。`,
      r`当光从空气斜射或正射进玻璃、水或冰洲石时，介质中的电子会被光的电场“带着一起晃动”，重新辐射出的次波与原波叠加，使整体**相速度**变慢为 $v = c/n$。但界面两侧的电场必须时刻保持同步振动，所以**频率 $f$ 绝不改变**，真正变短的是介质内的波长 $\lambda = \lambda_0 / n$。`,
    ],
    formulas: [
      {
        title: "波速、波长与频率的基本关系",
        latex: r`c = \lambda_0 f, \qquad v = \frac{c}{n} = \lambda f \implies \lambda = \frac{\lambda_0}{n}`,
        symbols: [
          [r`c`, r`真空光速，精确值 $2.9979 \times 10^8\text{ m/s}$（估算常取 $3.0 \times 10^8\text{ m/s}$）`],
          [r`\lambda_0`, r`真空（近似空气）中的波长，可见光约为 $380\text{–}760\text{ nm}$`],
          [r`f`, r`光的频率（单位 $\text{Hz}$），由光源决定，跨静止介质界面保持不变`],
          [r`n`, r`介质的折射率（$n \ge 1$），例如水约 $1.33$、玻璃约 $1.50$`],
          [r`\lambda`, r`光进入折射率为 $n$ 的介质后的实际空间波长`],
        ],
        intuition: r`记住一句话：**颜色（更准确说是光子能量）跟着频率 $f$ 走，光路里的“步长”跟着介质波长 $\lambda = \lambda_0/n$ 走。**`,
      },
      {
        title: "单色平面波的电场表达式",
        latex: r`E(z,t) = A \cos(kz - \omega t + \varphi_0), \qquad k = \frac{2\pi}{\lambda}, \quad \omega = 2\pi f`,
        symbols: [
          [r`A`, r`电场振幅，光强满足 $I \propto A^2$`],
          [r`k`, r`空间角波数（单位 $\text{rad/m}$），表示每前进 $1\text{ m}$ 相位增加多少弧度`],
          [r`\omega`, r`时间角频率（单位 $\text{rad/s}$），表示每秒相位转过多少弧度`],
          [r`\varphi_0`, r`初相位，决定 $z=0, t=0$ 时波处于波峰、波谷还是零点`],
        ],
        intuition: r`这个式子把“空间分布”和“时间演化”合二为一：固定时刻 $t$ 看它是空间余弦波；固定位置 $z$ 看它是随时间简谐振动的电场。`,
      },
    ],
    steps: [
      { title: r`第一步：锁定光源的频率 $f$`, detail: r`激光笔标称的 $532\text{ nm}$ 指的是**真空/空气中的波长 $\lambda_0$**，由此可立刻算出固定不变的频率 $f = c/\lambda_0$。` },
      { title: "第二步：看光进入了什么介质", detail: r`只要介质静止且无非线性变频效应，光在玻璃、水或方解石里的频率依然是 $f$，但波速降为 $v = c/n$。` },
      { title: r`第三步：更新介质内的波长 $\lambda$`, detail: r`因为 $v = \lambda f$，波速缩小 $n$ 倍，波峰间距就同步压缩为 $\lambda = \lambda_0 / n$——相同厚度的介质里能塞进更多个波长！` },
      { title: "第四步：将振幅与波长彻底分开", detail: r`光强 $I \propto A^2$ 只由振幅 $A$ 决定，而颜色/能量由频率 $f$ 决定，偏振由电场矢量方向决定——三者是完全独立的自由度。` },
    ],
    workedExample: {
      title: "绿光激光进入冰洲石后，频率和波长各是多少？",
      problem: r`实验中常用真空波长 $\lambda_0 = 532\text{ nm}$ 的绿光激光笔照射冰洲石晶体。已知冰洲石寻常光（$o$ 光）折射率 $n_o = 1.658$，求：（1）这束绿光的频率 $f$；（2）它在冰洲石内部传播时的实际波长 $\lambda_o$。`,
      steps: [
        r`**求频率 $f$**：利用真空波速关系 $f = \dfrac{c}{\lambda_0}$，将 $\lambda_0 = 532 \times 10^{-9}\text{ m}$ 代入：$$f = \frac{3.00 \times 10^8\text{ m/s}}{532 \times 10^{-9}\text{ m}} \approx 5.64 \times 10^{14}\text{ Hz}$$`,
        r`**判断进入晶体后的频率**：光穿过空气—冰洲石静止界面时，频率保持不变，仍为 $5.64 \times 10^{14}\text{ Hz}$。`,
        r`**求晶体内波长 $\lambda_o$**：由于波速降低为 $c/n_o$，波长同比例缩短：$$\lambda_o = \frac{\lambda_0}{n_o} = \frac{532\text{ nm}}{1.658} \approx 321\text{ nm}$$`,
      ],
      answer: r`频率 $f \approx 5.64 \times 10^{14}\text{ Hz}$（不变），冰洲石内部 $o$ 光波长缩短至 $\lambda_o \approx 321\text{ nm}$。`,
    },
    misconceptions: [
      {
        wrong: r`“正弦波图画得上上下下，说明光线是在空气里像蛇一样弯弯曲曲前进的。”`,
        right: r`光束在均匀介质中严格沿直线传播！波形图的纵轴画的是**空间某一点电场强度 $E$ 的大小与方向**，绝不是光子飞行的几何轨道。`,
      },
      {
        wrong: r`“绿光进入冰洲石后波长变成 $321\text{ nm}$，所以它变成了紫外光。”`,
        right: r`人眼和分子能级响应的是光子能量 $E = hf$（由频率决定）。光从晶体出来进入眼睛后波长恢复 $532\text{ nm}$，它自始至终都是绿光。`,
      },
    ],
    labApplication: r`在 PolariScope 实验中，你会反复切换 $650\text{ nm}$ 红光、$532\text{ nm}$ 绿光和 $405\text{ nm}$ 紫光：判断是“换波长引起折射/旋光/激发差异”还是“调光强引起亮暗变化”，第一步就是把 $A$、$\lambda_0$ 与介质内的 $\lambda_0/n$ 分清。`,
  },

  phase: {
    lead: {
      hs: r`**相位 $\varphi$** 告诉你一列波此刻正好走到周期的哪一步（波峰、波谷还是半路）；**光程（$\text{OPL}$）**则是把“在介质里走得慢、步子密”折算成等效真空路程的尺子。`,
      undergrad: r`两列相干波叠加后的强弱与合成偏振态，完全取决于它们的**相位差 $\Delta\varphi$**。通过引入**光程 $\mathrm{OPL} = \int n\,\mathrm{d}s$**，就能把不同折射率介质中的几何路径统一换算为相位积累 $\Delta\varphi = \frac{2\pi}{\lambda_0}\Delta\mathrm{OPL}$。`,
    },
    intuition: [
      r`把一列光波想象成一圈不停转动的时钟指针：每走过一个完整波长 $\lambda$，指针正好转完一整圈 $2\pi$（$360^\circ$）。如果两列波到达屏幕时指针指向完全一致（相位差为 $0, 2\pi, 4\pi,\dots$），它们就“步调一致”彼此加强；如果正好反着指（相位差为 $\pi, 3\pi,\dots$），波峰撞波谷，彼此抵消！`,
      r`可是，当两束光穿过厚度相同、折射率不同的材料（比如波片里的快轴分量 $n_1$ 和慢轴分量 $n_2$）时，它们的**几何路程 $d$ 明明完全一样**，为什么出来之后会错开步调呢？`,
      r`秘密就在介质波长 $\lambda = \lambda_0/n$ 上：折射率越大的方向，光波步长越短，走完同样厚度 $d$ 需要迈出**更多步**（更多个周期 $N = d/\lambda = nd/\lambda_0$）。我们把 $n \cdot d$ 叫做**光程（Optical Path Length, OPL）**——它代表“在相同时间内，光如果在真空里能跑多远”，也正比于波实际走过的周期数！`,
    ],
    formulas: [
      {
        title: "光程与光程差",
        latex: r`\mathrm{OPL} = \int n(s)\,\mathrm{d}s \;\xrightarrow{\text{均匀介质}}\; \mathrm{OPL} = n\,d`,
        symbols: [
          [r`\mathrm{OPL}`, r`光程（Optical Path Length），单位与长度相同（常以 $\text{nm}$ 或 $\mu\text{m}$ 计）`],
          [r`n`, r`介质对该偏振模式的折射率`],
          [r`d`, r`光在介质中经过的几何厚度/路程`],
        ],
        intuition: r`折射率 $n$ 相当于“路程放大系数”：在 $n=1.5$ 的玻璃里走 $1\text{ mm}$，波经历的周期数等同于在真空里走了 $1.5\text{ mm}$。`,
      },
      {
        title: r`光程差 $\Delta\mathrm{OPL}$ 与相位差 $\Delta\varphi$ 的换算`,
        latex: r`\Delta\varphi = \frac{2\pi}{\lambda_0}\,\Delta\mathrm{OPL} = \frac{2\pi}{\lambda_0}(n_2 - n_1)\,d`,
        symbols: [
          [r`\Delta\varphi`, r`两束波之间的相位差（单位：弧度 $\text{rad}$）`],
          [r`\lambda_0`, r`光在真空中的波长`],
          [r`\Delta\mathrm{OPL}`, r`两束波的光程差，对双折射薄片即为 $\Gamma = |n_2 - n_1|d$`],
        ],
        intuition: r`每当光程差 $\Delta\mathrm{OPL}$ 恰好等于半个真空波长 $\lambda_0/2$，相位差就是 $\pi$（半圈）；等于整波长 $\lambda_0$，相位差就是 $2\pi$（整圈）。`,
      },
    ],
    steps: [
      { title: "第一步：分别计算两束光的光程", detail: r`对每一条光路或每一个偏振分量，用折射率乘以几何厚度得到 $\mathrm{OPL}_1 = n_1 d_1$ 与 $\mathrm{OPL}_2 = n_2 d_2$。` },
      { title: r`第二步：相减得到光程差 $\Delta\mathrm{OPL}$`, detail: r`即便两偏振分量沿同一路径穿过同一块晶体（$d_1 = d_2 = d$），只要折射率不同，就有 $\Delta\mathrm{OPL} = (n_2 - n_1)d \neq 0$。` },
      { title: r`第三步：除以真空波长 $\lambda_0$ 换算成周期数`, detail: r`比值 $\Delta\mathrm{OPL}/\lambda_0$ 告诉你两列波互相错开了“几个完整波长”，再乘以 $2\pi$ 即得弧度制相位差 $\Delta\varphi$。` },
    ],
    workedExample: {
      title: "透明胶带为何能让绿光错开半个周期？",
      problem: r`一条透明双折射胶带厚度 $d = 50\,\mu\text{m}$，沿两个垂直主轴的折射率差 $\Delta n = n_2 - n_1 = 0.00532$。当真空波长 $\lambda_0 = 532\text{ nm}$ 的绿光垂直穿过它时，两偏振分量之间积累了多少光程差和相位差？`,
      steps: [
        r`**统一单位**：厚度 $d = 50\,\mu\text{m} = 5.0 \times 10^4\text{ nm}$，波长 $\lambda_0 = 532\text{ nm}$。`,
        r`**计算光程差**：$$\Delta\mathrm{OPL} = \Delta n \cdot d = 0.00532 \times 5.0 \times 10^4\text{ nm} = 266\text{ nm}$$`,
        r`**换算相位差**：$$\Delta\varphi = \frac{2\pi}{\lambda_0}\Delta\mathrm{OPL} = \frac{2\pi}{532\text{ nm}} \times 266\text{ nm} = \pi\text{ rad}\; (180^\circ)$$`,
      ],
      answer: r`光程差 $\Delta\mathrm{OPL} = 266\text{ nm} = \lambda_0/2$，相位差恰好为 $\pi$，这块胶带对绿光而言正好是一块**半波片**！`,
    },
    misconceptions: [
      {
        wrong: r`“两束光走了完全一样的几何距离 $d$，所以它们之间没有相位差。”`,
        right: r`相位差看的是**光程差** $\Delta(nd)$ 而不是几何路程差 $\Delta d$！波片、色偏振胶带和应力玻璃正是靠 $n_1 \neq n_2$ 在相同厚度下制造相位差。`,
      },
      {
        wrong: r`“算相位差 $\Delta\varphi = 2\pi\Delta\mathrm{OPL}/\lambda$ 时，分母要代入介质内波长。”`,
        right: r`因为折射率 $n$ 已经乘进光程 $\mathrm{OPL} = nd$ 里了，所以分母必须用**真空波长 $\lambda_0$**，否则会把 $n$ 重复计算两次！`,
      },
    ],
    labApplication: r`在色偏振实验（C1）中，透明胶带本身无色透明，却在两片偏振片之间显出绚丽色彩——根源正是同一光程差 $\Delta\mathrm{OPL}$ 对不同波长 $\lambda_0$ 产生了不同的相位差 $\Delta\varphi(\lambda_0)$。`,
  },

  snell: {
    lead: {
      hs: r`光从空气斜着射入水或玻璃时为什么会突然“拐弯”？因为光进入更密介质后速度变慢，就像斜着开进泥地的汽车，先触泥的轮子减速，整辆车自然向法线方向偏转。`,
      undergrad: r`在均匀、各向同性介质的平面分界面上，电磁场切向分量的相位连续性要求波矢切向分量守恒，由此直接导出**斯涅尔折射定律 $n_1 \sin i = n_2 \sin r$**，并可精确求解厚玻璃平行板的侧向平移。`,
    },
    intuition: [
      r`想象一队士兵排成齐整的横排，斜着从平坦柏油路（空气，跑得快）冲进松软沙滩（玻璃，跑得慢）。右侧的士兵先踩进沙滩、步幅立刻缩小，而左侧的士兵还在柏油路上大步快跑——于是整条波前（横排）自动发生偏转，前进方向向**法线**靠拢！`,
      r`如果光正对着界面垂直入射（入射角 $i = 0^\circ$），所有士兵同时踩进沙滩、同时减速，波前方向不变，因此**普通各向同性玻璃在正入射时绝不会偏折**。`,
      r`这一点在冰洲石实验中格外关键：当你把普通厚玻璃平板压在文字上，正看只有一个像，斜看文字整体平移；而冰洲石即使在正入射时也有一束光（$e$ 光）发生偏移——这立刻告诉你，冰洲石打破了各向同性的简单折射定律！`,
    ],
    formulas: [
      {
        title: "斯涅尔折射定律（Snell's Law）",
        latex: r`n_1 \sin i = n_2 \sin r`,
        symbols: [
          [r`n_1, n_2`, r`入射介质与折射介质的折射率`],
          [r`i`, r`入射角：入射光线与**界面法线**的夹角（不是与界面的夹角！）`],
          [r`r`, r`折射角：折射光线与**界面法线**的夹角`],
        ],
        intuition: r`波速越慢（$n$ 越大）的一侧，光线离法线越近（$\sin$ 值越小）。两边的 $n\sin\theta$ 始终严格相等。`,
      },
      {
        title: "厚平行玻璃板的侧向平移量",
        latex: r`s = d\,\frac{\sin(i - r)}{\cos r}`,
        symbols: [
          [r`s`, r`出射光线相对原入射延长线的垂直侧移距离`],
          [r`d`, r`平行平板沿法线方向的厚度`],
          [r`i - r`, r`光线在平板内部偏折的角度`],
        ],
        intuition: r`光线进玻璃弯向法线，出玻璃又弯回原方向，因此出射光与入射光平行但错开一段距离 $s$；当 $i=0^\circ$ 时 $r=0^\circ$，侧移 $s=0$。`,
      },
    ],
    steps: [
      { title: "第一步：画出法线并量对角度", detail: r`先过入射点作垂直于分界面的法线，所有入射角 $i$、折射角 $r$ 一律从法线量起。` },
      { title: r`第二步：由 $n_1 \sin i = n_2 \sin r$ 解出折射角 $r$`, detail: r`算出 $\sin r = \frac{n_1}{n_2}\sin i$，再用反正弦求出 $r$。若从光密到光疏且 $\frac{n_1}{n_2}\sin i > 1$，则发生全反射。` },
      { title: "第三步：用几何三角形求平板侧移", detail: r`光线在板内走过的斜边长度为 $L = d / \cos r$，该斜边偏离原方向的角度为 $i - r$，故垂直侧移 $s = L\sin(i-r) = d\frac{\sin(i-r)}{\cos r}$。` },
    ],
    workedExample: {
      title: r`斜看 $10\text{ mm}$ 厚玻璃板，字会偏移多远？`,
      problem: r`一束激光以入射角 $i = 30^\circ$ 从空气（$n_1 = 1.00$）射入一块厚度 $d = 10.0\text{ mm}$、折射率 $n_2 = 1.50$ 的平行玻璃板，求折射角 $r$ 和出射光线的侧向平移距离 $s$。`,
      steps: [
        r`**应用折射定律求 $r$**：$$\sin r = \frac{n_1 \sin i}{n_2} = \frac{1.00 \times \sin 30^\circ}{1.50} = \frac{0.50}{1.50} = \frac{1}{3} \approx 0.3333$$取反正弦得 $r = \arcsin(1/3) \approx 19.47^\circ$。`,
        r`**代入平行板侧移公式**：$$s = d\,\frac{\sin(i - r)}{\cos r} = 10.0 \times \frac{\sin(30^\circ - 19.47^\circ)}{\cos 19.47^\circ} = 10.0 \times \frac{\sin 10.53^\circ}{0.9428} \approx 1.94\text{ mm}$$`,
      ],
      answer: r`折射角 $r \approx 19.5^\circ$，出射光束平行侧移 $s \approx 1.94\text{ mm}$。`,
    },
    misconceptions: [
      {
        wrong: r`“冰洲石里的 $e$ 光也只要换一个固定折射率 $n_e$ 代入 $n_1 \sin i = n_e \sin r$ 就行。”`,
        right: r`不行！各向异性晶体中 $e$ 光的有效折射率随传播方向改变，而且能量（光线）方向与波法线方向分离，因此垂直入射时 $e$ 光也会跑偏——这正是双折射与普通玻璃的本质差别。`,
      },
    ],
    labApplication: r`在实验 I1 及模拟器 **C01** 中，厚玻璃板是极佳的对照样本：把厚玻璃板和冰洲石并排放在字上旋转，能一眼看出普通折射的“单像随视角平移”与双折射的“正入射双像且一像绕转”之别。`,
  },

  interference: {
    lead: {
      hs: r`当两列步调稳定的光波在同一位置相遇并沿同一方向振动时，波峰叠波峰会变得格外亮，波峰撞波谷则会互相抵消变暗——这种**光加光可能变暗**的现象就是干涉。`,
      undergrad: r`干涉源于电磁场的线性叠加原理与光强对总场幅平方的响应。只有当两列波满足**频率相同、振动方向不垂直、相位差恒定**（相干条件）时，交叉干涉项 $2\sqrt{I_1 I_2}\cos\Delta\varphi$ 才不会在时间平均下消失。`,
    },
    intuition: [
      r`如果打开房间里的两盏台灯，桌面只是单纯变亮，并不会出现明暗条纹——这是因为两盏独立灯泡发出的光波相位每秒钟杂乱跳变上亿次，时间平均后增强和抵消完全扯平了。`,
      r`但如果你把**同一束光**拆成两路（比如穿过双折射胶带的快轴和慢轴），再让它们通过同一片检偏器投影到同一方向上，这两路光来自同一波列，步伐严格同步！它们只是错开了一个稳定的相位差 $\Delta\varphi$。`,
      r`根据三角恒等式，合成电场振幅的平方不仅包含 $I_1 + I_2$，还多出一个关键的**交叉项 $2\sqrt{I_1 I_2}\cos\Delta\varphi$**。正是这个可正可负的交叉项，把能量从暗区“搬运”到了亮区，使总能量依然严格守恒！`,
    ],
    formulas: [
      {
        title: "双光束相干叠加的光强公式",
        latex: r`I = I_1 + I_2 + 2\sqrt{I_1 I_2}\cos\Delta\varphi`,
        symbols: [
          [r`I_1, I_2`, r`两束相干光单独存在时在检偏方向上的光强`],
          [r`\Delta\varphi`, r`两束光相遇时的稳定相位差`],
          [r`2\sqrt{I_1 I_2}\cos\Delta\varphi`, r`干涉交叉项：$\Delta\varphi = 2m\pi$ 时取最大相长；$\Delta\varphi = (2m+1)\pi$ 时相消`],
        ],
        intuition: r`当 $I_1 = I_2 = I_0$ 时，公式简化为 $I = 4I_0 \cos^2(\Delta\varphi/2)$：最亮处是单束光的 $4$ 倍，最暗处直接归零！`,
      },
    ],
    steps: [
      { title: "第一步：检查相干三条件", detail: r`两束波必须同频、存在恒定相位差，且电场振动方向**不能相互垂直**（正交偏振光直接相遇不会产生光强干涉条纹，必须先经检偏器投影到同一轴上！）。` },
      { title: r`第二步：求出两路相位差 $\Delta\varphi$`, detail: r`由光程差 $\Delta\mathrm{OPL}$ 和反射半波损失等算出总相位差 $\Delta\varphi$。` },
      { title: "第三步：判断相长还是相消", detail: r`若 $\Delta\varphi = 2m\pi$（整数个周期），$\cos\Delta\varphi = +1$，光强极大；若 $\Delta\varphi = (2m+1)\pi$（半奇数个周期），$\cos\Delta\varphi = -1$，光强极小。` },
    ],
    workedExample: {
      title: r`两束等强相干光错开 $1/3$ 个周期，合光强是多少？`,
      problem: r`两束完全相干、偏振方向平行的光波单独照射屏幕时强度均为 $I_0 = 10\text{ mW/cm}^2$，相遇时光程差为 $\Delta\mathrm{OPL} = \lambda_0 / 3$。求叠加后的合光强 $I$。`,
      steps: [
        r`**将光程差转为相位差**：$$\Delta\varphi = \frac{2\pi}{\lambda_0}\cdot\frac{\lambda_0}{3} = \frac{2\pi}{3}\; (120^\circ)$$`,
        r`**代入双光束干涉公式**：$$I = I_0 + I_0 + 2\sqrt{I_0 \cdot I_0}\cos\frac{2\pi}{3} = 2I_0 + 2I_0\left(-\frac{1}{2}\right) = I_0$$`,
      ],
      answer: r`合光强恰好等于单束光强 $I = 10\text{ mW/cm}^2$——两束光加在一起反而不如非相干相加（$20\text{ mW/cm}^2$）亮！`,
    },
    misconceptions: [
      {
        wrong: r`“正交偏振的 $o$ 光和 $e$ 光从冰洲石或胶带出来后，它们自己就会直接发生光强干涉变色。”`,
        right: r`彼此垂直的电场分量点积为零（$\mathbf{E}_o \cdot \mathbf{E}_e = 0$），交叉项恒为零！必须再放一片**检偏器**把两个分量投影到同一偏振方向上，才能把相位差变成可见的明暗与色彩干涉。`,
      },
    ],
    labApplication: r`这就是偏振干涉（色偏振）的秘密：透明塑料尺或胶带之所以单独看透明、放进两片偏振片之间就变彩色，全靠起偏器保证相干、样本制造相位差、检偏器把两路正交场投影回同一方向完成干涉。`,
  },

  diffraction: {
    lead: {
      hs: r`光并不是在任何尺度下都严丝合缝地走直线：当光穿过极窄的狭缝、细丝或小孔时，会绕过障碍物边缘向外散开并形成明暗相间的条纹，这就是**衍射**。`,
      undergrad: r`衍射是波前受有限孔径截断后，孔径内所有子波相干叠加的结果（惠更斯-菲涅尔原理）。在远场（夫琅禾费）近似下，衍射振幅分布正是孔径函数的空间傅里叶变换。`,
    },
    intuition: [
      r`试着把两根手指并拢留一条头发丝那么细的缝，对着远处一盏小灯看：你不仅会看到光斑拉长，还能隐约看到细密的暗线。这是因为穿过狭缝的波前不再无限宽广，缝内每一小段都像新波源向各个方向发散子波。`,
      r`在正前方 $\theta = 0^\circ$ 处，所有子波走的路程完全一样，全部相长叠加形成最亮、最宽的**中央主极大**。当你把视线稍微偏离中心某个角度 $\theta$，缝上半部分和下半部分的子波正好一一错开半个波长互相抵消，于是出现了第一条暗纹！`,
      r`有趣的是：**狭缝越窄，衍射光斑反而展得越宽**（$\sin\theta \propto \lambda/b$）。这也解释了为什么显微镜和望远镜的分辨率存在不可突破的衍射极限。`,
    ],
    formulas: [
      {
        title: "远场单缝衍射暗纹条件（夫琅禾费衍射）",
        latex: r`b\sin\theta = m\lambda \qquad (m = \pm 1, \pm 2, \pm 3, \dots)`,
        symbols: [
          [r`b`, r`单缝的几何宽度`],
          [r`\theta`, r`第 $m$ 级暗纹相对光轴的衍射偏角`],
          [r`\lambda`, r`光在当前传播介质中的波长`],
          [r`m`, r`暗纹级次（非零整数；$m=0$ 对应中央亮纹中心）`],
        ],
        intuition: r`当缝宽 $b$ 与波长 $\lambda$ 越接近，第一级暗纹角 $\theta_1 \approx \lambda/b$ 越大，光束发散越剧烈；若 $b \gg \lambda$，衍射角极小，几何光学直线传播近似就非常好。`,
      },
      {
        title: "单缝衍射光强角分布",
        latex: r`I(\theta) = I_0 \left(\frac{\sin u}{u}\right)^2, \qquad u = \frac{\pi b \sin\theta}{\lambda}`,
        symbols: [
          [r`I_0`, r`中央极大（$\theta = 0$）处的峰值光强`],
          [r`u`, r`缝边缘到中心子波的相位差，当 $u = m\pi$ 时 $I(\theta)=0$`],
        ],
        intuition: r`中央亮纹聚集了约 $90\%$ 的光能量，两侧次极大亮度迅速衰减（第一旁瓣只有中央的 $4.7\%$）。`,
      },
    ],
    steps: [
      { title: r`第一步：比较孔径尺寸 $b$ 与波长 $\lambda$`, detail: r`计算比值 $b/\lambda$：若 $b$ 在微米至亚毫米级，可见光衍射展宽肉眼可见；若 $b$ 为几厘米，衍射角几乎为零。` },
      { title: "第二步：区分近场与远场", detail: r`当观察屏距离 $L \gg b^2/\lambda$ 时满足夫琅禾费远场条件，可直接套用 $b\sin\theta = m\lambda$。` },
      { title: "第三步：用小角近似快速估算条纹位置", detail: r`通常 $\theta$ 很小，$\sin\theta \approx \tan\theta = y/L$，故第一暗纹距中心距离 $y_1 \approx \lambda L / b$，中央亮纹总宽为 $2y_1$。` },
    ],
    workedExample: {
      title: r`$0.10\text{ mm}$ 窄缝在 $1\text{ m}$ 外屏幕上打出多宽的中央亮斑？`,
      problem: r`用波长 $\lambda = 550\text{ nm}$ 的光垂直照射宽度 $b = 0.10\text{ mm}$ 的单缝，在距离 $L = 1.0\text{ m}$ 的屏幕上观察远场衍射，求第一级暗纹角度 $\theta_1$ 与中央亮纹总宽度 $W$。`,
      steps: [
        r`**求第一暗纹衍射角**：代入 $m = 1$、$\lambda = 5.50 \times 10^{-7}\text{ m}$、$b = 1.0 \times 10^{-4}\text{ m}$：$$\sin\theta_1 = \frac{\lambda}{b} = \frac{5.50 \times 10^{-7}}{1.0 \times 10^{-4}} = 5.50 \times 10^{-3}$$`,
        r`**换算为角度**：$$\theta_1 \approx 5.50 \times 10^{-3}\text{ rad} \times \frac{180^\circ}{\pi} \approx 0.315^\circ$$`,
        r`**求中央亮纹总宽 $W$**：从 $-1$ 级到 $+1$ 级暗纹跨度为 $2 y_1$：$$W = 2 L \tan\theta_1 \approx 2 \times 1.0\text{ m} \times 5.50 \times 10^{-3} = 11.0\text{ mm}$$`,
      ],
      answer: r`第一暗纹偏角约 $0.315^\circ$，仅 $0.1\text{ mm}$ 宽的细缝竟在 $1\text{ m}$ 外展宽成 $11\text{ mm}$ 宽的中央亮带！`,
    },
    misconceptions: [
      {
        wrong: r`“光斑边缘有一圈淡淡的彩色亮边，一定是偏振色散或双折射。”`,
        right: r`激光或白光擦过狭缝、小孔、光阑边缘时都会发生衍射展宽！实验中要把窄缝/小孔衍射伪影与真实的晶体双折射或散射区分开。`,
      },
    ],
    labApplication: r`在搭建激光光路或使用小孔光阑滤除杂散光时，如果光阑缩得过小，衍射会让光斑周围出现同心亮环，干扰双像光强与轮廓测量。`,
  },

  transverse: {
    lead: {
      hs: r`声波是前后推挤的**纵波**，没有左右之分；而光波是垂直于前进方向上下或左右摇摆的**横波**——正是这种“横向振动”，才让光拥有了**偏振**这一神奇属性！`,
      undergrad: r`在均匀、无源、各向同性介质中，麦克斯韦方程组 $\nabla \cdot \mathbf{E} = 0$ 导出平面波满足 $\mathbf{k}\cdot\mathbf{E} = 0$ 与 $\mathbf{k}\cdot\mathbf{B} = 0$：电场 $\mathbf{E}$、磁场 $\mathbf{B}$ 与波矢 $\mathbf{k}$ 互相垂直，构成右手正交三元组。`,
    },
    intuition: [
      r`想象一根穿过竖直木栅栏缝隙的抖动绳子：如果你**上下**抖动绳子，横波能顺畅穿过竖缝；如果你改成**左右**抖动，波立刻被栅栏挡得死死的！相反，如果是前后压缩的弹簧纵波（就像声波），不管栅栏横放还是竖放，它都照穿不误。`,
      r`偏振片就是光波的“光学栅栏”。当我们把两片偏振片叠在一起，把第二片旋转 $90^\circ$ 时，原本明亮的光束竟然几乎完全熄灭——这一简单实验给出了光具有**横向方向自由度**的最直观证据。`,
      r`既然光沿 $z$ 轴前进，它的电场矢量 $\mathbf{E}$ 就被限制在与传播方向垂直的 $xy$ 横平面内。横平面是一个二维平面，因此任何偏振态都可以拆成水平 $E_x$ 和竖直 $E_y$ 两个互相垂直的分量来描述！`,
    ],
    formulas: [
      {
        title: "各向同性介质平面电磁波的横波条件",
        latex: r`\mathbf{k} \cdot \mathbf{E} = 0, \qquad \mathbf{k} \cdot \mathbf{B} = 0, \qquad \mathbf{B} = \frac{1}{\omega}\,\mathbf{k} \times \mathbf{E}`,
        symbols: [
          [r`\mathbf{k}`, r`波矢，指向波前法线（各向同性介质中即光传播方向）`],
          [r`\mathbf{E}`, r`光波的电场矢量，常规光学中用 $\mathbf{E}$ 的方向定义偏振方向`],
          [r`\mathbf{B}`, r`光波的磁场矢量，与 $\mathbf{E}$ 和 $\mathbf{k}$ 同时垂直`],
        ],
        intuition: r`在均匀各向同性介质里，$\mathbf{E}$、$\mathbf{B}$、$\mathbf{k}$ 像墙角的三条棱一样两两垂直；而在各向异性晶体中，严格垂直于 $\mathbf{k}$ 的是电位移矢量 $\mathbf{D}$，$\mathbf{E}$ 与 $\mathbf{k}$ 可能不再严格垂直！`,
      },
    ],
    steps: [
      { title: r`第一步：确定传播方向（$z$ 轴）`, detail: r`先明确光线朝哪个方向前进，横波的振动只发生在垂直于传播方向的二维横平面内。` },
      { title: "第二步：在横平面建立正交基", detail: r`选定互相垂直的 $\hat{x}$ 与 $\hat{y}$ 方向，把任意横向电场写成 $\mathbf{E} = E_x\hat{x} + E_y\hat{y}$。` },
      { title: "第三步：认准光学偏振的定义主体", detail: r`光与物质（眼睛、相机传感器、偏振片电子）相互作用主要由电场主导，因此国际惯例以**电场矢量 $\mathbf{E}$** 的振动规律定义偏振态。` },
    ],
    workedExample: {
      title: "判断电磁波电场与磁场方向",
      problem: r`一束线偏振光在真空中沿 $+z$ 方向传播，某一时刻某点处电场 $\mathbf{E}$ 指向 $+x$ 方向，大小为 $E_0 = 600\text{ V/m}$。求该点磁感应强度 $\mathbf{B}$ 的方向和大小。`,
      steps: [
        r`**判断方向**：按右手定则 $\mathbf{k} \times \mathbf{E} \parallel \mathbf{B}$，单位矢量 $\hat{z} \times \hat{x} = \hat{y}$，故 $\mathbf{B}$ 指向 $+y$ 方向。`,
        r`**计算大小**：真空中磁场振幅与电场振幅满足 $B_0 = E_0 / c$：$$B_0 = \frac{600\text{ V/m}}{3.00 \times 10^8\text{ m/s}} = 2.00 \times 10^{-6}\text{ T} = 2.0\,\mu\text{T}$$`,
      ],
      answer: r`磁感应强度指向 $+y$ 方向，大小为 $2.0\,\mu\text{T}$，与 $\mathbf{E}$、$\mathbf{k}$ 互相垂直。`,
    },
    misconceptions: [
      {
        wrong: r`“在晶体（如冰洲石）里，$\mathbf{E}$ 也永远严格垂直于波矢 $\mathbf{k}$。”`,
        right: r`在各向异性晶体里，麦克斯韦方程 $\nabla \cdot \mathbf{D} = 0$ 保证的是 $\mathbf{k} \cdot \mathbf{D} = 0$；对 $e$ 光而言，$\mathbf{E}$ 与 $\mathbf{D}$ 存在一个小夹角（正是走离角 $\rho$！），从而使能流 $\mathbf{S} = \mathbf{E} \times \mathbf{H}$ 偏离波矢 $\mathbf{k}$。`,
      },
    ],
    labApplication: r`正因为光是横波，旋转偏振片、透过冰洲石看双像、在侧面看糖水散射条纹才会出现显著的角度依赖——如果没有横向自由度，偏振光学的所有奇观都不会存在。`,
  },

  linear: {
    lead: {
      hs: r`普通太阳光和灯光里的电场向四面八方胡乱振动（自然光）；如果所有电场都被“梳理”成只沿着**某一条固定直线**来回振动，这就是**线偏振光**。`,
      undergrad: r`线偏振态对应横平面内两个正交分量 $(E_x, E_y)$ 同相或反相（相位差 $\delta = 0$ 或 $\pi$）的特殊相干叠加，电场矢量端点在固定方位角 $\alpha \pmod{180^\circ}$ 的直线上做简谐振动。`,
    },
    intuition: [
      r`把自然光想象成一群在广场上朝各个方向随机挥舞手臂的观众；而线偏振光则是整齐划一的仪仗队，所有人只沿着同一角度（比如水平 $0^\circ$ 或竖直 $90^\circ$）整齐摆动。`,
      r`人眼天生对偏振方向几乎“盲区”——一束水平线偏振光和一束亮度相同的自然光，裸眼看起来一模一样。要“看见”线偏振，必须请出**检偏片**：缓慢转动它，如果光强能周期性地出现明显极亮与接近全黑的**完全消光**，就说明光里有强烈的线偏振成分！`,
      r`注意一个小细节：把偏振方向旋转 $180^\circ$ 后，电场仍在同一条直线上来回振动，因此线偏振方位角以 **$180^\circ$ 为周期**（而不是 $360^\circ$）。`,
    ],
    formulas: [
      {
        title: r`方位角为 $\alpha$ 的线偏振光电场`,
        latex: r`\mathbf{E}(z,t) = E_0 \begin{pmatrix} \cos\alpha \\ \sin\alpha \end{pmatrix} \cos(kz - \omega t)`,
        symbols: [
          [r`E_0`, r`总电场振幅`],
          [r`\alpha`, r`偏振方向相对 $x$ 轴的方位角，物理上 $\alpha$ 与 $\alpha + 180^\circ$ 表示同一偏振方向`],
        ],
        intuition: r`无论时间 $t$ 怎么变化，$E_y / E_x = \tan\alpha$ 永远保持常数，说明电场末端始终在线段上往复滑动。`,
      },
      {
        title: "自然光穿过理想起偏器后的光强",
        latex: r`I_{\text{out}} = \frac{1}{2}\,I_{\text{unpol}}`,
        symbols: [
          [r`I_{\text{unpol}}`, r`入射非偏振（自然）光的总光强`],
          [r`I_{\text{out}}`, r`透射出的线偏振光光强`],
        ],
        intuition: r`自然光在所有方向均匀分布，$\cos^2\theta$ 在 $0^\circ\text{–}360^\circ$ 上的平均值恰好是 $\frac{1}{2}$，所以理想起偏器会滤掉恰好一半光强。`,
      },
    ],
    steps: [
      { title: "第一步：区分起偏与检偏", detail: r`把自然光变成线偏振光的过程叫**起偏**；用另一片偏振片探测未知光偏振方向的过程叫**检偏**，二者使用的物理器件可以是同一类偏振片。` },
      { title: "第二步：用正交消光法定位偏振轴", detail: r`人眼对“完全变暗”比对“稍微更亮”敏感得多！转动检偏片找到最暗位置 $\beta_{\min}$，那么待测线偏振光的真实偏振方向就是 $\beta_{\min} \pm 90^\circ$。` },
      { title: "第三步：验证并非部分偏振或椭圆偏振", detail: r`只有当消光极小值接近背景底噪（对比度极高）时，才能确认是高纯度线偏振光；若旋转一圈亮度起伏不大，可能是椭圆偏振或部分偏振光。` },
    ],
    workedExample: {
      title: r`自然光依次穿过两片夹角 $45^\circ$ 的理想偏振片`,
      problem: r`一束强度为 $I_{\text{in}} = 80\text{ mW}$ 的自然光，依次通过两片理想线偏振片 $P_1$ 和 $P_2$，已知 $P_1$ 与 $P_2$ 的透光轴夹角为 $45^\circ$。求透过 $P_1$ 和透过 $P_2$ 后的光强。`,
      steps: [
        r`**经过第一片偏振片 $P_1$**（自然光起偏，光强减半）：$$I_1 = \frac{1}{2} I_{\text{in}} = \frac{1}{2} \times 80\text{ mW} = 40\text{ mW}$$此时光已变为沿 $P_1$ 透光轴方向的线偏振光。`,
        r`**经过第二片偏振片 $P_2$**（按马吕斯定律投影）：$$I_2 = I_1 \cos^2 45^\circ = 40 \times \left(\frac{\sqrt{2}}{2}\right)^2 = 40 \times \frac{1}{2} = 20\text{ mW}$$`,
      ],
      answer: r`透过 $P_1$ 后为 $40\text{ mW}$，再透过 $P_2$ 后为 $20\text{ mW}$（原入射光的 $1/4$）。`,
    },
    misconceptions: [
      {
        wrong: r`“自然光经过第一片偏振片也用 $\cos^2\theta$ 来算。”`,
        right: r`$\cos^2\theta$ 只适用于**已经是线偏振光**的入射光！非偏振自然光没有固定夹角 $\theta$，过第一片理想偏振片一律减半为 $I_{\text{in}}/2$。`,
      },
    ],
    labApplication: r`在冰洲石检偏实验（I2）中，转动一片偏振片观察两个字像，你会发现一个字最亮时另一个几乎全暗，再转 $90^\circ$ 二者完美互换——直接证明 $o$ 光与 $e$ 光是一对相互正交的线偏振光。`,
  },

  elliptic: {
    lead: {
      hs: r`如果一束光拆成的水平波和竖直波**步调错开了**（不再同时到波峰），合成电场的箭头就不再走直线，而是会在横平面里**画圆圈或画椭圆**——这就是圆偏振光和椭圆偏振光！`,
      undergrad: r`两个同频正交线偏振分量 $E_x = A_x\cos(\tau)$ 与 $E_y = A_y\cos(\tau + \delta)$ 叠加时，电场矢量端点的轨迹一般为椭圆。线偏振（$\delta = 0, \pi$）与圆偏振（$A_x = A_y$ 且 $\delta = \pm\pi/2$）都是椭圆偏振的特例。`,
    },
    intuition: [
      r`想象你在空中同时做两个动作：水平方向左右摆手，竖直方向上下摆手。如果左右和上下**同时到达最大幅度**（相位差 $\delta = 0$），你的手划出的是一条斜直线（线偏振）。`,
      r`现在让上下摆动比左右摆动**慢四分之一拍**（相位差 $\delta = \pi/2$）：当你手摆到最右边时，竖直方向正好在中间准备往上；当你水平回到中间时，手正好到达最高点——连起来一看，你的手竟然在空中画出一个完美的**圆**！`,
      r`如果左右和上下幅度不相等，或者错开的拍子不是正好四分之一拍，画出来的就是**椭圆偏振**。更神奇的是，当你只拿一片普通线偏振片去测**圆偏振光**时，无论你怎么旋转偏振片，亮度竟然**完全不变**——看起来和自然光一模一样！`,
    ],
    formulas: [
      {
        title: r`一般椭圆偏振的轨迹方程（消去时间 $t$）`,
        latex: r`\left(\frac{E_x}{A_x}\right)^2 + \left(\frac{E_y}{A_y}\right)^2 - 2\frac{E_x E_y}{A_x A_y}\cos\delta = \sin^2\delta`,
        symbols: [
          [r`A_x, A_y`, r`水平与竖直两个正交电场分量的振幅`],
          [r`\delta = \varphi_y - \varphi_x`, r`两分量之间的相对相位差`],
        ],
        intuition: r`代入两个特例立刻秒懂：$\delta = 0$ 时方程缩成直线 $E_y/A_y = E_x/A_x$；$\delta = \pm\pi/2$ 且 $A_x=A_y=A$ 时，$\cos\delta=0$，方程变成标准圆 $E_x^2 + E_y^2 = A^2$！`,
      },
      {
        title: "理想波片对复振幅（琼斯矢量）的作用",
        latex: r`\begin{pmatrix} E_x' \\ E_y' \end{pmatrix} = \begin{pmatrix} 1 & 0 \\ 0 & e^{i\delta} \end{pmatrix} \begin{pmatrix} E_x \\ E_y \end{pmatrix}, \qquad \delta = \frac{2\pi\Delta n\,d}{\lambda_0}`,
        symbols: [
          [r`e^{i\delta}`, r`慢轴分量相对快轴分量附加的相位延迟因子`],
          [r`\delta = \pi/2`, r`四分之一波片（QWP）：$45^\circ$ 线偏振 $\leftrightarrow$ 圆偏振`],
          [r`\delta = \pi`, r`半波片（HWP）：线偏振方位角 $\alpha \to 2\theta - \alpha$（关于快轴对称翻转）`],
        ],
        intuition: r`波片不吸收光强，它只把两个正交分量“拉开拍子”，从而让线偏振、椭圆偏振与圆偏振相互转化。`,
      },
    ],
    steps: [
      { title: r`第一步：看振幅比 $A_y/A_x$ 与相位差 $\delta$`, detail: r`线偏振看的是 $\delta = 0, \pi$；圆偏振必须同时满足**等幅**（$A_x = A_y$）和**正交相位**（$\delta = \pm\pi/2$）。` },
      { title: "第二步：识别旋向（左旋 vs 右旋）", detail: r`相位差 $+\pi/2$ 与 $-\pi/2$ 对应相反的旋转方向（顺时针或逆时针）。发表或记录数据时必须明确注明“迎着光看”还是“顺着光看”的旋向约定。` },
      { title: "第三步：如何区分圆偏振光与自然光？", detail: r`单独转线偏振片二者亮度都不变！只需在检偏片前**加一片四分之一波片（QWP）**：圆偏振光会被还原成线偏振光，再转检偏片就能完全消光；自然光过 QWP 后仍是自然光，亮度依旧不变！` },
    ],
    workedExample: {
      title: "如何用四分之一波片把线偏振光变成圆偏振光？",
      problem: r`一束水平线偏振光 $\mathbf{E}_{\text{in}} = E_0 \begin{pmatrix}1\\0\end{pmatrix}$ 射向一块四分之一波片（$\delta = \pi/2$）。为了得到圆偏振光，波片快轴与水平方向的夹角 $\theta$ 应调为多少？写出在波片主轴坐标系下的出射态。`,
      steps: [
        r`**将入射场投影到波片快轴 $f$ 与慢轴 $s$**：$$E_f = E_0 \cos\theta, \qquad E_s = E_0 \sin\theta$$`,
        r`**施加等幅条件**：圆偏振要求 $|E_f| = |E_s|$，因此 $|\cos\theta| = |\sin\theta|$，解得 $\theta = \pm 45^\circ$。`,
        r`**加上 $\pi/2$ 相位延迟**：慢轴乘以 $e^{i\pi/2} = i$，出射复振幅为：$$\mathbf{E}_{\text{out}} = \frac{E_0}{\sqrt{2}}\begin{pmatrix}1 \\ i\end{pmatrix}$$两分量等幅且相位差为 $\pi/2$，正是标准圆偏振光！`,
      ],
      answer: r`将四分之一波片快轴调至与入射偏振成 $\pm 45^\circ$，出射光即为圆偏振光（$+45^\circ$ 与 $-45^\circ$ 旋向相反）。`,
    },
    misconceptions: [
      {
        wrong: r`“转检偏片发现亮度一直不变，说明这束光一定是非偏振自然光。”`,
        right: r`大错特错！**完全圆偏振光**单独过线检偏片时亮度也处处相等！必须加入 $\lambda/4$ 波片测量圆偏振分量（即 Stokes 参数 $S_3$）才能把圆偏振与自然光彻底区分开。`,
      },
    ],
    labApplication: r`电影院的 RealD 3D 眼镜就是一对左旋与右旋圆偏振滤光片（线偏振片 + $45^\circ$ 四分之一波片）：即使你歪着头看银幕，画面也不会像线偏振 3D 那样串影变暗。`,
  },

  stokes: {
    lead: {
      hs: r`只测“亮不亮”看不到偏振，只转一片线偏振片又分不清“圆偏振”和“自然光”。**Stokes 参数 $(S_0, S_1, S_2, S_3)$** 用四个最直接的光强加减数，把任意一束光的完整偏振身份彻底写清楚！`,
      undergrad: r`Stokes 矢量 $\mathbf{S} = (S_0, S_1, S_2, S_3)^\top$ 是基于**可观测量（光强）**建立的完备偏振描述框架，能够统一表征完全偏振光、部分偏振光与非偏振光，并与 $4\times 4$ 穆勒矩阵（Mueller Matrix）直接对接。`,
    },
    intuition: [
      r`电场振幅和相位变化太快（每秒 $10^{14}$ 次），任何相机或光电二极管都直接测不到电场本身，只能测到**平均光强**。1852 年斯托克斯想出了一个绝妙的办法：用 6 个标准滤波通道测光强，做 4 组极其简单的加减法，就能给出偏振态的全部信息！`,
      r`你可以把 $(S_0, S_1, S_2, S_3)$ 理解成一束光的“四项体检指标”：
- **$S_0$**：总光强有多亮？
- **$S_1$**：更偏向水平（$0^\circ$）还是竖直（$90^\circ$）？
- **$S_2$**：更偏向 $+45^\circ$ 还是 $135^\circ$？
- **$S_3$**：更偏向右旋圆偏振还是左旋圆偏振？`,
      r`有了这四个数，不管是一束纯激光、混着杂散光的实验光斑，还是透过云层的部分偏振天空光，我们都能一眼算出它的**总偏振度 $\mathrm{DoP}$**、**线偏振度 $\mathrm{DoLP}$** 和偏振方位角！`,
    ],
    formulas: [
      {
        title: "六通道光强定义 Stokes 四参数",
        latex: r`\begin{aligned} S_0 &= I_H + I_V \\ S_1 &= I_H - I_V \\ S_2 &= I_{45^\circ} - I_{135^\circ} \\ S_3 &= I_R - I_L \end{aligned}`,
        symbols: [
          [r`I_H, I_V`, r`水平（$0^\circ$）与竖直（$90^\circ$）线检偏通道测得的光强`],
          [r`I_{45^\circ}, I_{135^\circ}`, r`$+45^\circ$ 与 $135^\circ$（$-45^\circ$）线检偏通道测得的光强`],
          [r`I_R, I_L`, r`右旋与左旋圆检偏通道（需配合 $\lambda/4$ 波片）测得的光强`],
        ],
        intuition: r`每一项差值都在回答“天平往哪一端倾斜”：例如纯水平光 $I_V=0$，归一化后 $(S_1/S_0, S_2/S_0, S_3/S_0) = (1, 0, 0)$；完全自然光三个差值全为 $0$，即 $(0, 0, 0)$。`,
      },
      {
        title: "偏振度（DoP）与线偏振度（DoLP）",
        latex: r`\mathrm{DoP} = \frac{\sqrt{S_1^2 + S_2^2 + S_3^2}}{S_0} \le 1, \qquad \mathrm{DoLP} = \frac{\sqrt{S_1^2 + S_2^2}}{S_0}`,
        symbols: [
          [r`\mathrm{DoP}`, r`总偏振度：$1$ 为完全偏振，$0$ 为完全自然光，$0<\mathrm{DoP}<1$ 为部分偏振`],
          [r`\mathrm{DoLP}`, r`线偏振度：仅衡量线偏振分量占比，不含圆偏振信息 $S_3$`],
        ],
        intuition: r`物理可实现的光必须满足 $S_1^2 + S_2^2 + S_3^2 \le S_0^2$，超出这个不等式说明你的实验通道标定或背景扣除出了偏差！`,
      },
    ],
    steps: [
      { title: "第一步：固定坐标并测前 4 个线偏振通道", detail: r`用线偏振片依次在 $0^\circ, 90^\circ, 45^\circ, 135^\circ$ 测光强，检查 $I_H + I_V \approx I_{45} + I_{135}$ 是否一致（用来核验光源是否漂移！）。` },
      { title: r`第二步：加入四分之一波片测 $I_R, I_L$`, detail: r`在检偏片前放入快轴已知的 $\lambda/4$ 波片，旋转检偏片至 $\pm 45^\circ$ 测得两路圆偏振光强，求出 $S_3$。` },
      { title: "第三步：归一化并验证物理边界", detail: r`全部除以 $S_0$ 得到 $(s_1, s_2, s_3)$，计算 $\mathrm{DoP}$ 和方位角 $\psi = \frac{1}{2}\operatorname{atan2}(S_2, S_1)$。` },
    ],
    workedExample: {
      title: "由 6 通道读数反推未知光束的偏振态",
      problem: r`某实验测得六通道净光强为：$I_H = 65$，$I_V = 35$，$I_{45} = 70$，$I_{135} = 30$，$I_R = 50$，$I_L = 50$（任意单位）。求 Stokes 矢量、总偏振度 $\mathrm{DoP}$ 与线偏振主轴方位角 $\psi$。`,
      steps: [
        r`**计算四参数**：$$S_0 = 65 + 35 = 100, \quad S_1 = 65 - 35 = 30, \quad S_2 = 70 - 30 = 40, \quad S_3 = 50 - 50 = 0$$`,
        r`**计算总偏振度 $\mathrm{DoP}$**：$$\mathrm{DoP} = \frac{\sqrt{30^2 + 40^2 + 0^2}}{100} = \frac{50}{100} = 0.50\; (50\%)$$`,
        r`**计算主轴方位角 $\psi$**：$$\psi = \frac{1}{2}\arctan\left(\frac{S_2}{S_1}\right) = \frac{1}{2}\arctan\left(\frac{40}{30}\right) \approx \frac{1}{2}(53.1^\circ) \approx 26.6^\circ$$`,
      ],
      answer: r`$\mathbf{S} = (100, 30, 40, 0)^\top$，这是一束无圆偏振成分、偏振度为 $50\%$、主轴在 $26.6^\circ$ 的部分线偏振光。`,
    },
    misconceptions: [
      {
        wrong: r`“只要用一片线偏振片测出 $\mathrm{DoLP} = 0$，就可以断定这束光完全非偏振。”`,
        right: r`$\mathrm{DoLP}$ 漏掉了 $S_3$！纯圆偏振光的 $S_1 = S_2 = 0$，因此 $\mathrm{DoLP} = 0$，但它的总偏振度 $\mathrm{DoP} = |S_3|/S_0 = 1$！`,
      },
    ],
    labApplication: r`打开交互模拟器 **C03**，拖动六个通道的滑块，就能实时看见 Stokes 参数如何映射到庞加莱球上，并理解实验 I2、S2 与前沿偏振显微镜（A1）为何需要多通道测态。`,
  },

  projection: {
    lead: {
      hs: r`线偏振片就像一个严格的“方向筛子”：无论射进来的电场斜着指向哪里，它只放行**沿着透光轴方向的分量**，把垂直于透光轴的分量全部吸收掉。`,
      undergrad: r`理想线检偏器对入射横向电场执行正交矢量投影 $\mathbf{E}_{\text{out}} = (\mathbf{E}_{\text{in}}\cdot\hat{\mathbf{p}})\,\hat{\mathbf{p}}$。电场按 $\cos\theta$ 缩放，而探测器响应的坡印廷能流正比于 $|\mathbf{E}|^2$，这正是光学中众多 $\cos^2$ 关系的根源。`,
    },
    intuition: [
      r`回忆你在力学里做过的“力的分解”：一个斜着拉箱子的力 $F$，沿水平地面方向的有效分量是 $F\cos\theta$，垂直方向的分量是 $F\sin\theta$。`,
      r`光的电场 $\mathbf{E}$ 也是一个不折不扣的矢量！当线偏振光遇到透光轴偏转角度为 $\theta$ 的偏振片时，偏振片把 $\mathbf{E}$ 拆成“平行于透光轴”和“垂直于透光轴”两份：垂直那份被内部定向高分子链吸收变成微弱热量，平行那份 $E_\parallel = E_0 \cos\theta$ 则顺利透出！`,
      r`特别注意两个神奇推论：**（1）透出的光已经改成了沿偏振片的新方向振动**；**（2）能量按振幅的平方算**，所以透出光强不是按 $\cos\theta$，而是按 $\cos^2\theta$ 变化！`,
    ],
    formulas: [
      {
        title: "电场的矢量投影与光强平方律",
        latex: r`E_{\text{out}} = E_0 \cos\theta, \qquad I_{\text{out}} \propto |E_{\text{out}}|^2 = |E_0|^2 \cos^2\theta`,
        symbols: [
          [r`E_0`, r`入射到检偏器前的线偏振电场振幅`],
          [r`\theta`, r`入射偏振方向与检偏器透光轴之间的夹角`],
          [r`E_{\text{out}}`, r`透射出的电场振幅，方向已转为沿检偏器透光轴`],
        ],
        intuition: r`记住“**场投影一次方（$\cos\theta$），光强平方两次方（$\cos^2\theta$）**”。这也解释了为什么把一片 $45^\circ$ 偏振片插进两片正交偏振片中间，原本全黑的光路反而神奇地重新透出光来！`,
      },
    ],
    steps: [
      { title: "第一步：画出入射电场方向与透光轴", detail: r`在横平面画两条线，标出二者的锐角夹角 $\theta$。` },
      { title: "第二步：做垂直投影求透射电场", detail: r`透射振幅缩小为 $E_{\text{out}} = E_0 \cos\theta$，且振动方向**旋转对齐**到当前偏振片的透光轴。` },
      { title: "第三步：对振幅取平方得透射光强", detail: r`由于 $I \propto E^2$，每经过一次夹角为 $\theta_k$ 的投影，光强就乘以 $\cos^2\theta_k$。` },
    ],
    workedExample: {
      title: r`三偏振片魔术：在两片正交偏振片中间插一片 $45^\circ$ 偏振片`,
      problem: r`两片偏振片 $P_1$（$0^\circ$）与 $P_3$（$90^\circ$）正交放置，入射到 $P_1$ 后已是强度 $I_1$ 的水平线偏振光，此时透过 $P_3$ 光强为 $0$。若在两者正中间插入一片透光轴在 $45^\circ$ 的理想偏振片 $P_2$，最终透过 $P_3$ 的光强是多少？`,
      steps: [
        r`**从 $P_1$ ($0^\circ$) 投影到 $P_2$ ($45^\circ$)**：夹角 $45^\circ$，电场变为 $E_2 = E_1 \cos 45^\circ$，方向转为 $45^\circ$，光强为：$$I_2 = I_1 \cos^2 45^\circ = \frac{1}{2} I_1$$`,
        r`**从 $P_2$ ($45^\circ$) 投影到 $P_3$ ($90^\circ$)**：因为 $P_2$ 已经把偏振方向转到了 $45^\circ$，与 $P_3$ 的夹角不再是 $90^\circ$ 而是 $45^\circ$！因此：$$I_3 = I_2 \cos^2 45^\circ = \frac{1}{2} I_1 \times \frac{1}{2} = \frac{1}{4} I_1$$`,
      ],
      answer: r`插入第三片偏振片后，原本全黑的光路反而透出了 $I_3 = \dfrac{1}{4}I_1$ 的光强！`,
    },
    misconceptions: [
      {
        wrong: r`“偏振片只是把不符合方向的光挡住，透过去的光还保持原来的偏振方向。”`,
        right: r`不对！只要夹角不是 $90^\circ$，透射出的电场只剩下沿透光轴的分量，因此出射光的偏振方向已经**完全变成当前偏振片的透光轴方向**——正是这一点让“三偏振片魔术”和色偏振成为可能。`,
      },
    ],
    labApplication: r`在色偏振（C1）与冰洲石检偏（I2）中，你看到的每一次光强变化，本质上都是把晶体里的正交偏振分量重新投影到检偏片轴上再取平方的结果。`,
  },

  malus: {
    lead: {
      hs: r`把一片检偏片放在线偏振光前面慢慢转动，你会看到亮度平滑地一明一暗：它遵循简洁优雅的**马吕斯定律**——透射光强与夹角余弦的平方成正比，即 $I = I_0 \cos^2\theta$。`,
      undergrad: r`马吕斯定律 $I(\beta) = I_0 \cos^2(\beta - \beta_0)$ 是电场矢量投影与光强平方律的直接定量推论。在实际实验数据拟合中，必须计入杂散背景、暗电流与有限消光比，采用 $I(\beta) = A\cos^2(\beta - \beta_0) + B$ 进行全局扫描拟合。`,
    },
    intuition: [
      r`想象把检偏片从与入射偏振完全平行（$\theta = 0^\circ$）开始匀速旋转一整圈 $360^\circ$：
- $\theta = 0^\circ$ 时，$\cos^2 0^\circ = 1$，全部通过（最亮）；
- $\theta = 45^\circ$ 时，$\cos^2 45^\circ = 0.5$，刚好一半亮度；
- $\theta = 60^\circ$ 时，$\cos 60^\circ = 0.5$，平方后光强只剩 $1/4$！
- $\theta = 90^\circ$ 时，$\cos^2 90^\circ = 0$，完全消光变黑！`,
      r`继续转到 $180^\circ$ 又回到最亮，$270^\circ$ 再次全暗——因此旋转 $360^\circ$ 会出现**两次最亮、两次最暗**，光强曲线的周期是 $180^\circ$，也可以写成二倍角形式 $I(\theta) = \frac{I_0}{2}(1 + \cos 2\theta)$。`,
      r`在冰洲石双像实验中，因为 $o$ 光和 $e$ 光偏振互相垂直（相差 $90^\circ$），它们随检偏角 $\beta$ 的光强恰好是互补的 $\cos^2\beta$ 与 $\sin^2\beta$——**总亮度 $I_o + I_e = I_0(\cos^2\beta + \sin^2\beta) = I_0$ 始终守恒**，视觉上就是两个像此消彼长地交替亮暗！`,
    ],
    formulas: [
      {
        title: "理想马吕斯定律与冰洲石双像互补关系",
        latex: r`I(\beta) = I_0 \cos^2(\beta - \beta_0), \qquad \begin{cases} I_o(\beta) = I_0\cos^2(\beta - \alpha) \\ I_e(\beta) = I_0\sin^2(\beta - \alpha) \end{cases}`,
        symbols: [
          [r`I_0`, r`入射理想线偏振光的光强（不含偏振片自身吸收损耗时）`],
          [r`\beta`, r`检偏片透光轴在实验室坐标系中的刻度角`],
          [r`\beta_0` , r`待测线偏振光的真实偏振方位角（使透射最强时的角度）`],
        ],
        intuition: r`余弦平方曲线在极值附近非常平坦、在 $45^\circ$ 附近最陡峭；用二倍角形式看，它其实就是一条以 $180^\circ$ 为周期的纯粹正弦波！`,
      },
      {
        title: "真实实验扫描拟合模型（含背景偏置）",
        latex: r`I_{\text{meas}}(\beta) = A\cos^2(\beta - \beta_0) + B, \qquad V = \frac{I_{\max} - I_{\min}}{I_{\max} + I_{\min}} = \frac{A}{A + 2B}`,
        symbols: [
          [r`A`, r`调制振幅（峰值与谷值之差 $I_{\max} - I_{\min}$）`],
          [r`B`, r`最小底值（可能混合了环境杂散光、相机暗电平、偏振片漏光与非偏振成分）`],
          [r`V`, r`条纹对比度（Visibility），理想纯线偏振且无背景时 $V = 1$`],
        ],
        intuition: r`千万别把实测的底值 $B$ 直接等同于“非偏振光比例”——必须先做遮光背景扣减，再评估消光比与部分偏振。`,
      },
    ],
    steps: [
      { title: "第一步：锁定相机曝光与白平衡", detail: r`用手机拍检偏过程时，如果不锁定 AE/AWB，相机在变暗时会自动提亮 ISO，把原本优美的 $\cos^2$ 曲线彻底拍平！` },
      { title: r`第二步：在 $0^\circ\text{–}180^\circ$ 等间隔采样`, detail: r`每隔 $10^\circ$ 或 $15^\circ$ 测一次两个像的灰度值（避开过曝饱和区），不要只测最亮和最暗两点。` },
      { title: "第三步：同步拟合双像相位差", detail: r`分别用 $A\cos^2(\beta-\beta_0)+B$ 拟合 $o$ 像与 $e$ 像，检验两者的相位差 $|\beta_{0,o} - \beta_{0,e}|$ 是否在误差范围内等于 $90^\circ$。` },
    ],
    workedExample: {
      title: r`转到 $60^\circ$ 与含背景漏光时的对比度计算`,
      problem: r`某冰洲石单像的实测马吕斯拟合曲线为 $I(\beta) = 80\cos^2(\beta - 15^\circ) + 10$（任意单位）。求：（1）该束光的偏振方位角 $\beta_0$；（2）当检偏片转到 $\beta = 75^\circ$ 时的读数；（3）该曲线的亮暗对比度 $V$。`,
      steps: [
        r`**读取偏振方位角**：当 $\beta - 15^\circ = 0^\circ$ 时光强最大，故 $\beta_0 = 15^\circ$。`,
        r`**计算 $\beta = 75^\circ$ 时的光强**：夹角为 $75^\circ - 15^\circ = 60^\circ$，$\cos 60^\circ = \frac{1}{2}$，因此：$$I(75^\circ) = 80 \times \left(\frac{1}{2}\right)^2 + 10 = 80 \times 0.25 + 10 = 30$$`,
        r`**计算对比度 $V$**：$I_{\max} = 80 + 10 = 90$，$I_{\min} = 10$，代入：$$V = \frac{90 - 10}{90 + 10} = \frac{80}{100} = 0.80$$`,
      ],
      answer: r`偏振角 $\beta_0 = 15^\circ$，$\beta = 75^\circ$ 时光强为 $30$，对比度 $V = 0.80$。`,
    },
    misconceptions: [
      {
        wrong: r`“转到 $60^\circ$ 时 $\cos 60^\circ = 1/2$，所以光强减半。”`,
        right: r`光强减半的角度是 **$45^\circ$**（$\cos^2 45^\circ = 1/2$）！$60^\circ$ 时光强已经降到原来的 **$(1/2)^2 = 1/4$**。`,
      },
      {
        wrong: r`“实测最暗处不是零（$B > 0$），一定证明这束光含非偏振光。”`,
        right: r`不一定！环境杂散光、相机黑电平、廉价偏振膜在某波段的漏光，以及椭圆偏振成分都会贡献 $B > 0$，必须做空白遮光对照和波片检验才能区分。`,
      },
    ],
    labApplication: r`在模拟器 **C02** 中调节背景偏置 $b$ 与角度 $\beta$，你可以直观看到背景抬升如何压缩对比度，以及为何冰洲石双像（I2）必须同时扫描两条曲线来交叉核验正交性。`,
  },

  retarder: {
    lead: {
      hs: r`**波片**是一块精心切好的透明双折射薄片：它内部有“快车道（快轴）”和“慢车道（慢轴）”。光穿过后，慢轴分量被故意拖慢半拍或四分之一拍，出射光的偏振态就被巧妙重塑了！`,
      undergrad: r`波片（相位延迟器）利用单轴晶体的线性双折射，在两正交本征轴之间引入确定的相对相位延迟 $\delta = \frac{2\pi}{\lambda_0}|n_e - n_o|d$。它不消耗能量，本质上是偏振态在庞加莱球面上绕快轴方向的刚体旋转。`,
    },
    intuition: [
      r`想象两位原本并肩起跑的运动员（水平分量与竖直分量）跑进了一条特殊跑道：左侧是硬质塑胶（**快轴**，折射率小，光速快），右侧是软沙地（**慢轴**，折射率大，光速慢）。跑完同样长度 $d$ 出来时，慢道运动员落后了一小段距离——这就是**相位延迟 $\delta$**！`,
      r`光学实验室最常用的两种“明星波片”是：
- **四分之一波片（$\lambda/4$ 波片，$\delta = \pi/2$）**：把 $45^\circ$ 线偏振光变成圆偏振光，也能把圆偏振光变回线偏振光；
- **半波片（$\lambda/2$ 波片，$\delta = \pi$）**：让慢轴分量刚好反相（乘 $-1$），相当于把线偏振方向以快轴为镜面做一次**镜像翻转**，轻轻松松把偏振方向旋转任意角度而几乎不损失光强！`,
      r`因为 $\delta = \frac{2\pi\Delta n\,d}{\lambda_0}$ 分母里有波长 $\lambda_0$，所以一块波片通常只对某个**设计波长**（如 $532\text{ nm}$）严格是 $\lambda/4$ 或 $\lambda/2$；换另一种颜色的光，延迟量就会跟着变！`,
    ],
    formulas: [
      {
        title: "波片的相位延迟量",
        latex: r`\delta = \frac{2\pi}{\lambda_0}\,\Delta n\, d = \frac{2\pi\Gamma}{\lambda_0}`,
        symbols: [
          [r`\delta`, r`快、慢轴分量之间积累的相对相位差（弧度）`],
          [r`\Delta n = |n_s - n_f|`, r`慢轴与快轴的折射率差（双折射率）`],
          [r`d`, r`波片的物理厚度`],
          [r`\Gamma = \Delta n\, d`, r`光程差（Retardance），常以 $\text{nm}$ 标定`],
        ],
        intuition: r`设计零级 $\lambda/4$ 波片就是把 $\Delta n \cdot d$ 精确磨到 $\lambda_0/4$；零级 $\lambda/2$ 波片则磨到 $\lambda_0/2$。`,
      },
      {
        title: r`半波片（$\delta = \pi$）旋转线偏振方向的规律`,
        latex: r`\alpha_{\text{out}} = 2\theta - \alpha_{\text{in}}`,
        symbols: [
          [r`\alpha_{\text{in}}`, r`入射纯线偏振光的方位角`],
          [r`\theta`, r`半波片快轴的方位角`],
          [r`\alpha_{\text{out}}`, r`出射线偏振光的方位角（当波片转过 $\Delta\theta$，偏振方向转过 $2\Delta\theta$！）`],
        ],
        intuition: r`把入射偏振沿快轴和慢轴分解：快轴分量不变，慢轴分量翻成负号——几何上就是关于快轴做镜面对称，所以快轴每转 $1^\circ$，出射偏振方向转 $2^\circ$！`,
      },
    ],
    steps: [
      { title: "第一步：查明波片的设计波长与快轴方向", detail: r`确认所用激光波长是否匹配波片标称值，并找到波片外壳上刻画的快轴（Fast Axis）标记。` },
      { title: "第二步：将入射场分解到快、慢轴", detail: r`不管入射光什么角度，永远先投影到波片的快轴 $\hat{f}$ 和慢轴 $\hat{s}$ 上。` },
      { title: r`第三步：只给慢轴分量乘上相位因子 $e^{i\delta}$`, detail: r`快轴分量保持不变，慢轴分量滞后 $\delta$，再重新合成即可得到任意出射偏振态。` },
    ],
    workedExample: {
      title: "用半波片把水平线偏振光无损旋转为竖直线偏振光",
      problem: r`一束水平线偏振光（$\alpha_{\text{in}} = 0^\circ$）需要变为竖直线偏振光（$\alpha_{\text{out}} = 90^\circ$）。（1）如果直接用一片 $90^\circ$ 偏振片行不行？（2）用半波片时，快轴角度 $\theta$ 应调为多少？`,
      steps: [
        r`**检验直接用偏振片**：水平光遇到 $90^\circ$ 偏振片会完全消光（$I = I_0\cos^2 90^\circ = 0$），行不通！`,
        r`**使用半波片旋转公式**：代入 $\alpha_{\text{in}} = 0^\circ$、$\alpha_{\text{out}} = 90^\circ$：$$90^\circ = 2\theta - 0^\circ \implies \theta = 45^\circ$$`,
        r`**验算能量损耗**：波片仅改变相对相位而不吸收分量，理想透射率接近 $100\%$！`,
      ],
      answer: r`将半波片快轴置于 $45^\circ$，即可几乎无损地把水平线偏振光转为竖直线偏振光。`,
    },
    misconceptions: [
      {
        wrong: r`“把一块针对 $532\text{ nm}$ 绿光的四分之一波片拿去照 $650\text{ nm}$ 红光，它照样能产生标准圆偏振。”`,
        right: r`不对！对 $650\text{ nm}$ 红光，该波片延迟量变为 $\delta = \frac{532}{650}\cdot\frac{\pi}{2} \approx 0.41\pi \neq \frac{\pi}{2}$，出射的是椭圆偏振光而非纯圆偏振光（除非专门购买消色差波片）。`,
      },
    ],
    labApplication: r`透明胶带、拉伸塑料膜、云母片和压应力玻璃本质上都是“天然波片”！理解波片的延迟原理，你就同时打通了圆偏振测量（I2）、色偏振（C1）和电控液晶（L1）。`,
  },

  poincare: {
    lead: {
      hs: r`把地球仪想象成一张“偏振态地图”：**赤道**上住着所有角度的线偏振光，**北极和南极**住着右旋和左旋圆偏振光，南北半球之间是各种椭圆偏振光，**球心**则是完全非偏振的自然光！`,
      undergrad: r`庞加莱球（Poincaré Sphere）是以归一化 Stokes 参数 $(s_1, s_2, s_3) = (S_1/S_0, S_2/S_0, S_3/S_0)$ 为三维直角坐标构建的单位球状态空间。球面半径 $r = \mathrm{DoP} \le 1$，波片作用等价于球面绕赤道快轴的 $\mathrm{SO}(3)$ 旋转。`,
    },
    intuition: [
      r`偏振态有很多种——水平、竖直、$45^\circ$、椭圆、左旋圆、部分偏振——如果只看公式很容易眼花。庞加莱在 1892 年把它们全部装进了一个直观的三维单位球里：
- **赤道（$s_3 = 0$）**：全是线偏振光！经度 $2\psi$ 绕赤道一圈（$360^\circ$）正好对应物理偏振角 $\psi$ 转半圈（$180^\circ$），因此互相正交的水平（$0^\circ$）与竖直（$90^\circ$）线偏振正好位于赤道**正对面**（$(+1,0,0)$ 与 $(-1,0,0)$）！
- **北极 $(0,0,+1)$ 与南极 $(0,0,-1)$**：分别是右旋与左旋纯圆偏振光；
- **中纬度球面**：不同扁率与倾角的椭圆偏振光；
- **球内部（$r < 1$）**：部分偏振光，离球心越近偏振度 $\mathrm{DoP}$ 越低，正球心 $(0,0,0)$ 就是自然光！`,
      r`最美妙的地方在于几何直觉：**一块无损波片对偏振态的改变，在庞加莱球上就是绕着快轴对应的直径旋转一个角度 $\delta$！** 比如 $45^\circ$ 的 $\lambda/4$ 波片把水平光 $(1,0,0)$ 绕 $s_2$ 轴转 $90^\circ$，一秒转到北极 $(0,0,1)$ 变成圆偏振！`,
    ],
    formulas: [
      {
        title: "庞加莱球坐标与球面角度映射",
        latex: r`\begin{pmatrix} s_1 \\ s_2 \\ s_3 \end{pmatrix} = \frac{1}{S_0}\begin{pmatrix} S_1 \\ S_2 \\ S_3 \end{pmatrix} = \mathrm{DoP}\begin{pmatrix} \cos 2\chi \cos 2\psi \\ \cos 2\chi \sin 2\psi \\ \sin 2\chi \end{pmatrix}`,
        symbols: [
          [r`2\psi`, r`球面经度，其中 $\psi \in [0, \pi)$ 是偏振椭圆长轴的物理方位角`],
          [r`2\chi`, r`球面纬度，其中 $\tan\chi = \pm b/a$ 刻画椭圆短长轴比（椭圆率）`],
          [r`\mathrm{DoP} = \sqrt{s_1^2+s_2^2+s_3^2}`, r`状态点到球心的径向距离（$0 \le r \le 1$）`],
        ],
        intuition: r`球上任意一对**对径点（关于球心对称的两点）**都代表一对互相正交的偏振态：$H \leftrightarrow V$、$45^\circ \leftrightarrow 135^\circ$、$R \leftrightarrow L$。`,
      },
    ],
    steps: [
      { title: r`第一步：先算归一化 Stokes 坐标 $(s_1, s_2, s_3)$`, detail: r`用 $S_1/S_0, S_2/S_0, S_3/S_0$ 直接确定状态点在球内的三维坐标。` },
      { title: r`第二步：看高度 $s_3$ 判断圆/椭圆程度`, detail: r`$s_3 = 0$ 在赤道（线偏振）；$|s_3| = 1$ 在两极（圆偏振）；介于其间是椭圆偏振。` },
      { title: r`第三步：看距球心的长度 $r$ 判断纯度`, detail: r`完全偏振光贴在球面上（$r=1$）；掺了非偏振背景后点会缩进球壳内部（$r < 1$）。` },
    ],
    workedExample: {
      title: r`在庞加莱球上定位 $+45^\circ$ 线偏振光过水平 $\lambda/4$ 波片后的去向`,
      problem: r`一束完全偏振的 $+45^\circ$ 线偏振光射入快轴沿水平方向（$0^\circ$）的理想四分之一波片（$\delta = 90^\circ$）。请在庞加莱球上追踪它的起点与终点坐标。`,
      steps: [
        r`**确定起点**：$+45^\circ$ 线偏振光满足 $2\psi = 90^\circ, 2\chi = 0^\circ$，位于球面坐标 $(s_1, s_2, s_3) = (0, 1, 0)$。`,
        r`**确定旋转轴与转角**：快轴沿水平方向（$0^\circ$），对应的转轴是 $+s_1$ 轴；四分之一波片对应旋转角 $\delta = 90^\circ$。`,
        r`**执行球面旋转**：点 $(0, 1, 0)$ 绕 $+s_1$ 轴旋转 $90^\circ$，从赤道沿经线直奔极点，落到 $(0, 0, \pm 1)$（具体北极或南极取决于相位符号约定），成为纯圆偏振光！`,
      ],
      answer: r`状态点从赤道 $(0, 1, 0)$ 旋转 $90^\circ$ 抵达极点 $(0, 0, \pm 1)$，无需繁琐复数运算即可直观看出线偏振变成了圆偏振！`,
    },
    misconceptions: [
      {
        wrong: r`“庞加莱球上的曲线是光线在真实三维空间中拐弯走出来的轨迹。”`,
        right: r`绝对不是！庞加莱球是抽象的**偏振状态空间**（类似色彩空间），球上的每一个点代表一种偏振态，光线本身仍在实验室里笔直前进。`,
      },
    ],
    labApplication: r`在模拟器 **C03** 中调节六通道读数，右侧的庞加莱球投影会实时移动：你可以直观看到增加杂散光如何把点从球面拉向球心。`,
  },

  anisotropy: {
    lead: {
      hs: r`玻璃和水从哪个方向看性质都一样（**各向同性**）；而冰洲石、石英、拉伸塑料内部原子排布有方向性，光沿不同方向振动感受到的“阻力”不同——这就是**光学各向异性**。`,
      undergrad: r`各向异性介质中，微观晶格对称性较低，使介电响应不再是标量 $\varepsilon$ 而成为二阶对称张量 $\boldsymbol{\varepsilon}$：$\mathbf{D} = \boldsymbol{\varepsilon}\mathbf{E}$。因此电位移 $\mathbf{D}$ 与电场 $\mathbf{E}$ 一般不再共线，折射率随偏振与传播方向改变。`,
    },
    intuition: [
      r`拿一块普通玻璃和一块天然木头做对比：玻璃内部原子杂乱均匀，沿横着切还是竖着切手感都差不多（各向同性）；木头有清晰木纹，顺着纹路劈很容易，横着纹路掰却很费劲（各向异性）。`,
      r`在冰洲石（方解石 $\mathrm{CaCO_3}$）晶体里，扁平三角形的碳酸根离子 $\mathrm{CO_3^{2-}}$ 像一叠整齐平放的煎饼那样层层排列！当光的电场**平行于“煎饼平面”**振动时，电子特别容易被拉动，极化强、折射率大（$n_o = 1.658$）；当电场**垂直于“煎饼平面”**（沿光轴）振动时，电子被束缚得更紧，极化弱、折射率小（$n_e = 1.486$）！`,
      r`就这么一个微观排布的不对称，直接催生了双折射、波片、色偏振、液晶显示等半壁偏振光学江山！`,
    ],
    formulas: [
      {
        title: "各向异性介质的介电张量本构关系（主轴坐标系）",
        latex: r`\begin{pmatrix} D_x \\ D_y \\ D_z \end{pmatrix} = \varepsilon_0 \begin{pmatrix} n_x^2 & 0 & 0 \\ 0 & n_y^2 & 0 \\ 0 & 0 & n_z^2 \end{pmatrix} \begin{pmatrix} E_x \\ E_y \\ E_z \end{pmatrix}`,
        symbols: [
          [r`\mathbf{D}`, r`电位移矢量（在晶体中严格满足 $\mathbf{k}\cdot\mathbf{D} = 0$）`],
          [r`\mathbf{E}`, r`光波电场矢量`],
          [r`n_x, n_y, n_z`, r`沿三个光学主轴的主折射率；单轴晶体有 $n_x = n_y = n_o, \; n_z = n_e$`],
        ],
        intuition: r`当 $n_x = n_y = n_z$ 时矩阵退化成常数，就是玻璃/水；当 $n_o \neq n_e$ 时，若 $\mathbf{E}$ 同时有横向和 $z$ 向分量，乘完矩阵后 $\mathbf{D}$ 的方向就偏离了 $\mathbf{E}$！`,
      },
    ],
    steps: [
      { title: "第一步：看晶格或分子排布对称性", detail: r`非晶（玻璃）、液体（无外场）及立方晶系（食盐、金刚石）光学各向同性；三方/四方/六方晶系（冰洲石、石英）为**单轴晶体**；更低对称性（云母）为**双轴晶体**。` },
      { title: "第二步：区分正单轴与负单轴晶体", detail: r`若 $n_e > n_o$（如石英），称**正单轴晶体**；若 $n_e < n_o$（如冰洲石 $1.486 < 1.658$），称**负单轴晶体**。` },
      { title: "第三步：明确人工各向异性来源", detail: r`本来各向同性的玻璃或塑料，只要受到**机械应力（光弹性）**、**单向拉伸（塑料膜/胶带）**或**外加电场（液晶/克尔效应）**，就会立刻变成各向异性材料！` },
    ],
    workedExample: {
      title: "为何方解石的各向异性比石英强烈近 20 倍？",
      problem: r`已知在钠黄光（$589\text{ nm}$）下，石英主折射率为 $n_o = 1.544, n_e = 1.553$；冰洲石主折射率为 $n_o = 1.658, n_e = 1.486$。计算二者的双折射强度 $|\Delta n| = |n_e - n_o|$ 并比较大小与正负性。`,
      steps: [
        r`**石英**：$\Delta n_{\text{quartz}} = n_e - n_o = 1.553 - 1.544 = +0.009 > 0$（正单轴晶体）。`,
        r`**冰洲石**：$\Delta n_{\text{calcite}} = n_e - n_o = 1.486 - 1.658 = -0.172 < 0$（负单轴晶体）。`,
        r`**强度对比**：$$\frac{|\Delta n_{\text{calcite}}|}{|\Delta n_{\text{quartz}}|} = \frac{0.172}{0.009} \approx 19.1$$`,
      ],
      answer: r`冰洲石是负单轴晶体，双折射强度 $|\Delta n| = 0.172$ 约为石英的 $19$ 倍，因此短短 $1\text{ cm}$ 厚的冰洲石就能产生肉眼清晰可辨的双像！`,
    },
    misconceptions: [
      {
        wrong: r`“晶体只要不是透明玻璃，就一定有各向异性和双折射。”`,
        right: r`并非所有晶体都双折射！高度对称的立方晶系晶体（如食盐 $\mathrm{NaCl}$、萤石 $\mathrm{CaF_2}$、无应力金刚石）在光学上依然是各向同性的。`,
      },
    ],
    labApplication: r`在 PolariScope 全部实验中，各向异性是共同的底层主角：天然晶格对称破缺带来冰洲石双折射（I1），机械拉伸带来胶带色偏振（C1），淬火内应力带来鲁伯特之泪彩色条纹（C2）。`,
  },

  birefringence: {
    lead: {
      hs: r`把一块天然冰洲石压在纸上的字上，一个字瞬间变成了两个清晰的重影！这是因为光进入双折射晶体后，被自动拆成**偏振方向互相垂直、走得一快一慢的两束光**。`,
      undergrad: r`双折射（Birefringence）是指单束入射光在各向异性介质中分解为两个具有正交本征偏振态与不同相速度的传播模式。在斜切或斜入射的单轴晶体中，两模式不仅积累相位差，还会在空间上发生光线分离（双像）。`,
    },
    intuition: [
      r`如果让一束自然光射入冰洲石，晶体不会接受杂乱无章的振动——它只允许两个互相垂直的“合法偏振通道”在内部通行：一个叫**寻常光（$o$ 光）**，一个叫**非寻常光（$e$ 光）**。`,
      r`入射光被一分为二后，两束光感受到的折射率不一样：在冰洲石的天然菱面体解理块里，光轴与表面成约 $45^\circ$ 斜角。于是当你垂直往下看字时，$o$ 光直上直下穿过，$e$ 光却因为能量朝侧面“走离”而偏开了约 $1\text{ mm}$——于是你的眼睛看到了两个彼此错开、且偏振方向严格相差 $90^\circ$ 的字！`,
      r`但记住一个关键事实：**双折射不一定要出现“双像”**！比如胶带和波片也有双折射（两模式速度不同、积累相位差），只是因为太薄或者光轴平行于表面，$o$ 光和 $e$ 光在空间上没有分开而已。`,
    ],
    formulas: [
      {
        title: "双折射强度与正入射光程差",
        latex: r`\Delta n = n_e - n_o, \qquad \Gamma = |n_{\mathrm{eff}}(\theta) - n_o|\,d`,
        symbols: [
          [r`n_o`, r`寻常光主折射率（方解石 $1.658$）`],
          [r`n_e`, r`非寻常光主折射率（方解石 $1.486$）`],
          [r`n_{\mathrm{eff}}(\theta)`, r`波矢与光轴夹角为 $\theta$ 时，$e$ 光实际感受到的有效折射率`],
        ],
        intuition: r`主值差 $|n_e - n_o|$ 给出该晶体所能达到的**最大**双折射；实际传播方向与光轴成角 $\theta$ 时，有效双折射介于 $0$（沿光轴）和 $|n_e - n_o|$（垂直光轴）之间。`,
      },
    ],
    steps: [
      { title: "第一步：入射光按晶体主截面分解", detail: r`任意入射光在界面处拆为垂直于主截面的 $o$ 光分量和位于主截面内的 $e$ 光分量。` },
      { title: "第二步：两分量按各自色散规律独立传播", detail: r`$o$ 光在所有方向折射率恒为 $n_o$；$e$ 光的折射率与能流方向随相对光轴的夹角改变。` },
      { title: "第三步：出射后出现空间分离或相位差", detail: r`厚斜切冰洲石表现为肉眼可见的**双像分离**；薄平行切波片则表现为两重叠分量的**相位延迟**。` },
    ],
    workedExample: {
      title: "旋转冰洲石时为什么一像不动、一像绕它转圈？",
      problem: r`将一块厚度 $d = 10\text{ mm}$ 的天然冰洲石（光轴与法线夹角约 $45^\circ$）平放在印有黑点的纸上，从正上方垂直观察。已知此时 $e$ 光相对 $o$ 光的内部走离角约为 $\rho \approx 6.2^\circ$，估算两个黑点之间的横向间距 $\Delta x$。`,
      steps: [
        r`**$o$ 光路径**：垂直入射时 $o$ 光满足普通折射定律，不发生偏折，$x_o = 0$，因此无论怎么绕竖直轴旋转晶体，$o$ 像都稳稳停在原地。`,
        r`**$e$ 光走离偏移**：$e$ 光能量沿偏离法线约 $6.2^\circ$ 的方向斜行穿过 $d = 10\text{ mm}$ 厚度：$$\Delta x \approx d \tan 6.2^\circ \approx 10.0 \times 0.1086 \approx 1.09\text{ mm}$$`,
        r`**旋转晶体**：主截面跟着晶体旋转，$e$ 像就以半径约 $1.09\text{ mm}$ 绕着静止的 $o$ 像画圆！`,
      ],
      answer: r`两像间距约 $1.09\text{ mm}$，清晰可辨；绕法线旋转晶体时 $e$ 像绕 $o$ 像旋转一周。`,
    },
    misconceptions: [
      {
        wrong: r`“只有看到双像才叫双折射，看不出两个重影就没有双折射。”`,
        right: r`双折射的本质是存在两个折射率不同的本征偏振模式！当光垂直光轴入射薄片（如波片、胶带）时，两束光严格重合不出现双像，但依然积累显著相位差，在正交偏振片下会大放异彩。`,
      },
    ],
    labApplication: r`在实验 I1 和冰洲石交互沙盘 **C04** 中，你可以亲手改变光轴倾角、晶体厚度和入射角，亲眼验证何时两像分离最大、何时合并成单像。`,
  },

  oe: {
    lead: {
      hs: r`光进单轴晶体后分成的“双胞胎”个性截然不同：**寻常光（$o$ 光）**规规矩矩遵守初中折射定律；**非寻常光（$e$ 光）**却叛逆不羁，连垂直射入都会自己跑偏！`,
      undergrad: r`在单轴晶体中，$o$ 波的电位移 $\mathbf{D}_o$ 始终垂直于波矢与光轴构成的主截面，因而折射率恒为常数 $n_o$、能流与波矢共线；$e$ 波的 $\mathbf{D}_e$ 位于主截面内，其相折射率 $n_{\mathrm{eff}}(\theta)$ 依赖波矢与光轴夹角 $\theta$，且一般存在能流走离。`,
    },
    intuition: [
      r`为什么叫 **ordinary（寻常）** 和 **extraordinary（非寻常）**？因为 1669 年巴托林发现冰洲石双像时，惊奇地看到一束光老老实实听斯涅尔定律的话（垂直进就垂直出），另一束光却仿佛“不讲规矩”，垂直射进晶体也会斜着走出来！`,
      r`其实 $e$ 光并非破坏物理定律，背后原因极美：在方解石里，$o$ 光的电场永远平行于扁平碳酸根离子的层平面，不管光朝哪个方向飞，它感受到的电子阻力永远一样（$n_o = 1.658$）；而 $e$ 光的电场在主截面内，传播方向一变，电场与层平面的夹角就变，折射率自然跟着在 $n_o$ 和 $n_e$ 之间平滑变化！`,
      r`而且，**$o$ 光与 $e$ 光的偏振方向永远互相垂直**——这让你只需拿一片检偏片旋转 $90^\circ$，就能像开关一样轮流关掉其中一束！`,
    ],
    formulas: [
      {
        title: "寻常光与非寻常光的相折射率对比",
        latex: r`n_o(\theta) \equiv n_o, \qquad \frac{1}{n_{\mathrm{eff}}^2(\theta)} = \frac{\cos^2\theta}{n_o^2} + \frac{\sin^2\theta}{n_e^2}`,
        symbols: [
          [r`\theta`, r`波矢 $\mathbf{k}$ 与晶体光轴 $\hat{\mathbf{c}}$ 之间的夹角`],
          [r`n_o`, r`寻常光主折射率，与方向 $\theta$ 完全无关`],
          [r`n_{\mathrm{eff}}(\theta)`, r`非寻常光在 $\theta$ 方向的有效相折射率`],
        ],
        intuition: r`检查两个端点：沿光轴传播（$\theta=0^\circ$）时 $n_{\mathrm{eff}} = n_o$，两光合并；垂直光轴传播（$\theta=90^\circ$）时 $n_{\mathrm{eff}} = n_e$，双折射最强！`,
      },
    ],
    steps: [
      { title: "第一步：确定主截面", detail: r`由波矢 $\mathbf{k}$ 和晶体光轴 $\hat{\mathbf{c}}$ 唯一确定的平面叫**主截面**。` },
      { title: r`第二步：按偏振方向指认 $o$ 与 $e$`, detail: r`$\mathbf{D}_o \perp$ 主截面（永远垂直于光轴）；$\mathbf{D}_e \parallel$ 主截面。这是区分 $o$ 光和 $e$ 光的**根本定义**！` },
      { title: "第三步：用检偏片与旋转晶体双重验证", detail: r`正视平放晶体并绕视线旋转时，$o$ 像静止、$e$ 像公转；但若斜入射或晶体切面不同，仍须以偏振方向和主截面为准。` },
    ],
    workedExample: {
      title: r`计算冰洲石中 $\theta = 45^\circ$ 时 $e$ 光的有效折射率`,
      problem: r`已知冰洲石 $n_o = 1.658$，$n_e = 1.486$。当光波波矢与光轴成 $\theta = 45^\circ$ 时，求 $e$ 光的有效折射率 $n_{\mathrm{eff}}(45^\circ)$。`,
      steps: [
        r`**代入有效折射率公式**（注意 $\cos^2 45^\circ = \sin^2 45^\circ = 0.5$）：$$\frac{1}{n_{\mathrm{eff}}^2} = \frac{0.5}{1.658^2} + \frac{0.5}{1.486^2} = \frac{0.5}{2.7490} + \frac{0.5}{2.2082} \approx 0.1819 + 0.2264 = 0.4083$$`,
        r`**取倒数再开方**：$$n_{\mathrm{eff}}(45^\circ) = \frac{1}{\sqrt{0.4083}} \approx 1.565$$`,
      ],
      answer: r`$n_{\mathrm{eff}}(45^\circ) \approx 1.565$，正好介于 $n_e = 1.486$ 与 $n_o = 1.658$ 之间（绝不是直接等于 $n_e$！）。`,
    },
    misconceptions: [
      {
        wrong: r`“只要转晶体，不动的那个像在任何观察方式下都一定是 $o$ 光。”`,
        right: r`“静止像 = $o$ 光”仅在**垂直入射并绕表面法线旋转平行板**时成立！一旦斜入射，连 $o$ 光也会按斯涅尔定律侧移；最牢靠的定义始终是**偏振垂直于主截面为 $o$ 光、在主截面内为 $e$ 光**。`,
      },
    ],
    labApplication: r`实验 I1、I3（水浸对比）以及 I4（绿光打冰洲石出四束红光）都依赖 $o$/$e$ 分离机制：不仅入射绿光分成 $o, e$ 两束，连晶体内部发出的红光荧光在往外走时也会再次被分成 $o, e$，最终变成四束偏振红光！`,
  },

  axis: {
    lead: {
      hs: r`单轴晶体里藏着一条特殊的“秘密方向”——**光轴**：只要光沿着这个方向传播，晶体的左右上下完全对称，$o$ 光和 $e$ 光速度变得一样，双折射竟然消失了！`,
      undergrad: r`光轴（Optic Axis）是单轴晶体高对称轴（如方解石的 $c$ 轴）所定义的一个**内部方向（而非单一几何直线）**。沿光轴传播时，折射率椭球的法截面退化为半径 $n_o$ 的圆，两本征模式简并，$n_{\mathrm{eff}}(0) = n_o$。`,
    },
    intuition: [
      r`拿一摞整齐平放的圆盘（类比方解石的碳酸根离子）：如果你**从正上方俯视圆盘**（沿光轴看），朝任何水平方向画线看到的都一样对称！所以沿着这个方向前进的光波，不管它的横向电场指向哪一边，感受到的折射率全是 $n_o$，完全分不出 $o$ 和 $e$！`,
      r`但记住：**光轴是一个方向，不是画在晶体中心的一条线！** 晶体内部每一个点、每一条平行于这个方向的直线，都是光轴方向。就像“正北方”是整个地球上的一个方向，而不是某一条具体的马路。`,
      r`在天然菱面体冰洲石上，找到那两个由**三个钝角（约 $102^\circ$）相交而成的顶点**，连接这两个钝角顶点的内部等分方向就是光轴方向（它与天然解理面法线成约 $45^\circ$ 夹角）！`,
    ],
    formulas: [
      {
        title: "光轴方向的简并条件",
        latex: r`\mathbf{k} \parallel \hat{\mathbf{c}} \implies \theta = 0 \implies n_{\mathrm{eff}}(0) = n_o, \quad \Delta n_{\mathrm{eff}} = 0`,
        symbols: [
          [r`\hat{\mathbf{c}}`, r`晶体的单位光轴方向矢量`],
          [r`\theta`, r`波矢 $\mathbf{k}$ 与光轴 $\hat{\mathbf{c}}$ 的夹角`],
        ],
        intuition: r`沿光轴传播时线性双折射归零；垂直于光轴传播（$\theta = 90^\circ$）时线性双折射达到极大值 $|n_e - n_o|$。`,
      },
    ],
    steps: [
      { title: "第一步：别把光轴和晶体外形棱边混为一谈", detail: r`天然冰洲石是斜菱面体，光轴穿过两个三钝角顶点，既不垂直于任何表面，也不平行于任何一条外部棱边！` },
      { title: "第二步：看切割方式决定光学功能", detail: r`平行光轴切割的薄片（光垂直光轴入射）可做**波片**；斜切（如天然解理面 $\sim 45^\circ$）产生最大**双像走离**；垂直光轴切割的圆片在正入射时不双折射，但斜锥光束下会出现经典的**马耳他十字干涉图**。` },
    ],
    workedExample: {
      title: r`为何天然冰洲石斜着把视角抬到约 $45^\circ$ 时，双影会重合消失？`,
      problem: r`天然冰洲石的光轴与表面法线成 $\alpha \approx 45^\circ$ 夹角。若你在空气中斜视晶体，当眼睛沿着晶体内折射光线恰好平行于光轴的方向看去时，双像会怎样变化？`,
      steps: [
        r`**满足沿光轴条件**：当晶体内波矢方向与光轴平行（$\theta = 0^\circ$）时，$n_{\mathrm{eff}}(0^\circ) = n_o$ 且走离角 $\rho = 0^\circ$。`,
        r`**物理结果**：此时 $o$ 光与 $e$ 光速度完全相等、传播路径完全重合，原本一分为二的两个字像神奇地合二为一！`,
      ],
      answer: r`当晶体内传播方向对准光轴方向时，$o$ 光与 $e$ 光简并，双像彻底合并为单像。`,
    },
    misconceptions: [
      {
        wrong: r`“光轴是穿过晶体正中央的一条轴线，光从旁边射进去就不算沿光轴。”`,
        right: r`光轴是晶体内部的**方向向量**，不是某一条特定位置线！只要传播方向平行于 $\hat{\mathbf{c}}$，从晶体左边、中间还是右边射入，都是沿光轴传播。`,
      },
    ],
    labApplication: r`在冰洲石沙盘 **C04** 中，把「光轴倾角」滑块拖到 $0^\circ$ 或 $90^\circ$，观察走离角立刻归零、两束光完全重合，而调到 $45^\circ$ 左右时双像分离达到最大！`,
  },

  indicatrix: {
    lead: {
      hs: r`想知道光朝晶体里**任意一个歪斜方向**射进去时会分成哪两束偏振光、各自折射率多大？只要在晶体中心放一个橄榄球或扁桃子形状的**折射率椭球**，垂直光方向“切一刀”，切出来的椭圆长短轴立刻告诉你全部答案！`,
      undergrad: r`折射率椭球（光学指示体，Optical Indicatrix）是在主轴坐标下表示介电能量常面的几何工具：$\frac{x^2+y^2}{n_o^2} + \frac{z^2}{n_e^2} = 1$。过原点作垂直于波法线 $\hat{\mathbf{k}}$ 的平面，截交椭圆的两条半轴方向与长度分别直接给出两本征模式的 $\mathbf{D}$ 偏振方向与相折射率。`,
    },
    intuition: [
      r`各向同性玻璃的折射率在所有方向都一样，所以它的“折射率图形”是一个圆滚滚的**球体**（无论怎么切，截面都是半径 $n$ 的圆）。`,
      r`单轴晶体就像把球体沿着光轴（$z$ 轴）压扁（负晶体冰洲石，$n_e < n_o$，像扁圆的南瓜）或拉长（正晶体石英，$n_e > n_o$，像橄榄球）。现在给任意波传播方向 $\hat{\mathbf{k}}$：
1. 拿一把刀，**垂直于 $\hat{\mathbf{k}}$** 从椭球正中心切下去；
2. 切口一定是一个**椭圆**；
3. 这个椭圆的**两条半轴方向**，就是晶体允许通过的两个正交偏振方向（$\mathbf{D}_o$ 与 $\mathbf{D}_e$）；两条半轴的**长度**，就恰好等于它们的折射率 $n_o$ 和 $n_{\mathrm{eff}}(\theta)$！`,
      r`是不是比背诵一堆张量公式直观一万倍？一个“切椭圆”动作，直接把偏振方向和两个折射率一网打尽！`,
    ],
    formulas: [
      {
        title: "单轴晶体的折射率椭球方程",
        latex: r`\frac{x^2 + y^2}{n_o^2} + \frac{z^2}{n_e^2} = 1`,
        symbols: [
          [r`z`, r`沿晶体光轴 $\hat{\mathbf{c}}$ 的主轴坐标`],
          [r`n_o`, r`赤道圆半径（寻常光主折射率）`],
          [r`n_e`, r`极半轴长度（非寻常光主折射率）`],
        ],
        intuition: r`如果波沿 $z$ 轴传播，垂直切面是 $xy$ 平面，截出半径 $n_o$ 的正圆——任意偏振折射率都是 $n_o$！如果波沿 $x$ 轴传播，切面是 $yz$ 椭圆，两半轴恰好是 $n_o$ 与 $n_e$。`,
      },
      {
        title: "法截面半轴导出有效折射率",
        latex: r`\frac{1}{n_{\mathrm{eff}}^2(\theta)} = \frac{\cos^2\theta}{n_o^2} + \frac{\sin^2\theta}{n_e^2}`,
        symbols: [
          [r`\theta`, r`波法线 $\hat{\mathbf{k}}$ 与光轴 $z$ 的夹角（截椭圆长/短轴在 $xz$ 面内与 $z$ 轴夹角为 $90^\circ - \theta$）`],
        ],
        intuition: r`在截面上，一条半轴永远在 $xy$ 赤道上，长度恒为 $n_o$（对应 $o$ 光）；另一条半轴斜着切进椭球，长度恰好就是上面的 $n_{\mathrm{eff}}(\theta)$（对应 $e$ 光）。`,
      },
    ],
    steps: [
      { title: r`第一步：画椭球并标定光轴 $z$`, detail: r`负单轴（冰洲石 $n_e < n_o$）画扁椭球；正单轴（石英 $n_e > n_o$）画长椭球。` },
      { title: r`第二步：过中心作垂直于波矢 $\mathbf{k}$ 的截面`, detail: r`该平面内的所有矢量都满足 $\mathbf{k}\cdot\mathbf{D} = 0$，因此截面椭圆自然选出了所有合法的 $\mathbf{D}$ 方向。` },
      { title: "第三步：读取椭圆两主半轴", detail: r`两主轴分别给出 $o$、$e$ 光的 $\mathbf{D}$ 偏振方向和相折射率 $n_o, n_{\mathrm{eff}}(\theta)$。` },
    ],
    workedExample: {
      title: r`用折射率椭球求波沿与光轴成 $30^\circ$ 传播时的双折射差`,
      problem: r`在冰洲石（$n_o = 1.658, n_e = 1.486$）中，一束平面波的波法线与光轴夹角 $\theta = 30^\circ$。利用折射率椭球法截面公式求两本征模式折射率之差 $|n_{\mathrm{eff}} - n_o|$。`,
      steps: [
        r`**代入 $\theta = 30^\circ$**（$\cos^2 30^\circ = \frac{3}{4}$，$\sin^2 30^\circ = \frac{1}{4}$）：$$\frac{1}{n_{\mathrm{eff}}^2} = \frac{0.75}{1.658^2} + \frac{0.25}{1.486^2} \approx 0.2728 + 0.1132 = 0.3860$$`,
        r`**求解 $n_{\mathrm{eff}}$ 与差值**：$$n_{\mathrm{eff}} = \frac{1}{\sqrt{0.3860}} \approx 1.609, \qquad |n_{\mathrm{eff}} - n_o| = |1.609 - 1.658| = 0.049$$`,
      ],
      answer: r`此时两模式折射率分别为 $1.658$ 与 $1.609$，有效双折射差为 $0.049$（仅为最大值的 $28\%$）。`,
    },
    misconceptions: [
      {
        wrong: r`“折射率椭球就是光在晶体里走出来的波面（光线面）。”`,
        right: r`千万别混淆三个不同的几何曲面！**折射率椭球**用于垂直 $\mathbf{k}$ 截出偏振与 $n_{\mathrm{eff}}$；**波矢面（色散面）**用于求法线梯度定能流方向 $\mathbf{S}$；**光线面（惠更斯子波面）**才是点光源在单位时间内能量扩散到的真实空间包络。`,
      },
    ],
    labApplication: r`结合交互沙盘 **C04**，你可以在界面中直接对照折射率椭球公式与真实晶体中的 $o$/$e$ 传播路径，把抽象几何曲面和实验双像打通。`,
  },

  walkoff: {
    lead: {
      hs: r`为什么光垂直射入冰洲石后，$e$ 光的“波峰排”明明还是水平向前推，光斑的能量却斜着溜向了旁边？这种“波前朝前推、能量往边溜”的错位现象，就叫**走离（Walk-off）**！`,
      undergrad: r`在各向异性晶体中，由于 $\mathbf{E}$ 与 $\mathbf{D}$ 不再共线，描述相位传播的**波矢 $\mathbf{k}$**（垂直于 $\mathbf{D}, \mathbf{H}$）与描述能量传播的**坡印廷矢量 $\mathbf{S} = \mathbf{E}\times\mathbf{H}$**（垂直于 $\mathbf{E}, \mathbf{H}$）之间存在**走离角 $\rho$**。$\mathbf{S}$ 始终沿波矢色散面 $F(\mathbf{k}) = 0$ 的外法线方向。`,
    },
    intuition: [
      r`想象一队滑冰选手横排手拉手向前滑（波前一直水平朝前），但冰面微微向右侧倾斜，每个人在往前滑的同时脚下都在向右侧漂移！于是虽然横排本身始终朝正前方（**波矢 $\mathbf{k}$**），队伍整条能量轨迹却斜着滑向了右前方（**能流 $\mathbf{S}$**）！`,
      r`这就是 $e$ 光垂直入射冰洲石时发生的事情：因为界面相位连续，$e$ 光的波矢 $\mathbf{k}$ 必须乖乖沿法线直直向下；可是在晶体内部，色散面是一个椭圆，能流方向 $\mathbf{S}$ 垂直于色散面切线，所以斜着偏出了一个**走离角 $\rho$**！`,
      r`当这束 $e$ 光到达晶体下表面走出空气时，空气是各向同性的，波矢和能流重新合一，出射光立刻恢复垂直向下——但它的位置已经被永久地横向“搬家”了一段距离 $\Delta x = d\tan\rho$！`,
    ],
    formulas: [
      {
        title: "非寻常波的色散面与能流方向（梯度法则）",
        latex: r`F(\mathbf{k}) = \frac{k_x^2 + k_y^2}{n_e^2} + \frac{k_z^2}{n_o^2} - k_0^2 = 0, \qquad \mathbf{S} \parallel \nabla_{\mathbf{k}} F`,
        symbols: [
          [r`\mathbf{k}`, r`波矢，方向垂直于等相位面（波前）`],
          [r`\mathbf{S} = \mathbf{E}\times\mathbf{H}`, r`坡印廷能流矢量，代表细激光束实际走出的光线轨迹`],
          [r`k_0 = 2\pi/\lambda_0`, r`真空波数`],
        ],
        intuition: r`波矢色散面是圆（$o$ 光）时，法线永远指向圆心方向，$\mathbf{S} \parallel \mathbf{k}$ 无走离；色散面是椭圆（$e$ 光）时，法线偏离径向，产生走离角！`,
      },
      {
        title: r`能流角 $\theta_S$ 与走离角 $\rho$ 的精确公式`,
        latex: r`\tan\theta_S = \frac{n_o^2}{n_e^2}\tan\theta, \qquad \rho = \theta_S - \theta`,
        symbols: [
          [r`\theta`, r`波矢 $\mathbf{k}$ 与光轴的夹角`],
          [r`\theta_S`, r`能流光线 $\mathbf{S}$ 与光轴的夹角`],
          [r`\rho`, r`内部走离角：负单轴晶体（$n_o > n_e$）中 $\theta_S > \theta$，能流背离光轴偏转`],
        ],
        intuition: r`当 $\theta = 0^\circ$（沿光轴）或 $\theta = 90^\circ$（垂直光轴）时，$\rho = 0^\circ$；在 $\theta \approx 45^\circ$ 附近走离角达到极大（冰洲石最大约 $6.2^\circ$）！`,
      },
    ],
    steps: [
      { title: r`第一步：求界面折射后的波矢 $\mathbf{k}$`, detail: r`所有边界相位匹配条件（斯涅尔定律的普遍形式 $k_{\parallel,1} = k_{\parallel,2}$）针对的都是**波矢 $\mathbf{k}$**，而非光线 $\mathbf{S}$！` },
      { title: r`第二步：由波矢与光轴夹角 $\theta$ 算能流角 $\theta_S$`, detail: r`代入 $\tan\theta_S = (n_o^2/n_e^2)\tan\theta$，得到能流与光轴夹角及走离角 $\rho = \theta_S - \theta$。` },
      { title: "第三步：用能流方向追踪激光光斑落点", detail: r`实验上激光束在晶体里画出的那条亮线、最终打在屏幕上的光点偏移量，全由**能流 $\mathbf{S}$** 决定。` },
    ],
    workedExample: {
      title: r`计算冰洲石中 $\theta = 45^\circ$ 时的精确走离角 $\rho$`,
      problem: r`冰洲石主折射率 $n_o = 1.658$，$n_e = 1.486$。当激光垂直入射天然解理面（此时波矢与光轴夹角 $\theta = 45^\circ$）时，求 $e$ 光的能流角 $\theta_S$ 与走离角 $\rho$。`,
      steps: [
        r`**计算主折射率平方比**：$$\frac{n_o^2}{n_e^2} = \frac{1.658^2}{1.486^2} = \frac{2.7490}{2.2082} \approx 1.2449$$`,
        r`**求能流与光轴夹角 $\theta_S$**：$$\tan\theta_S = 1.2449 \times \tan 45^\circ = 1.2449 \implies \theta_S = \arctan(1.2449) \approx 51.23^\circ$$`,
        r`**求走离角 $\rho$**：$$\rho = \theta_S - \theta = 51.23^\circ - 45.00^\circ = 6.23^\circ$$`,
      ],
      answer: r`冰洲石内部 $e$ 光走离角为 $\rho \approx 6.23^\circ$——这就是垂直打激光却能走出两条相距逾 $1\text{ mm}$ 平行光束的秘密！`,
    },
    misconceptions: [
      {
        wrong: r`“晶体内部 $e$ 光歪了 $6.2^\circ$，所以它从平行冰洲石背面穿出空气后也会斜着飞出去。”`,
        right: r`不对！平行板正入射时，$e$ 光的波矢 $\mathbf{k}$ 始终垂直于上下表面；一离开晶体回到各向同性空气，能流立刻重新对齐波矢，因此出射的 $o$ 光与 $e$ 光是**严格平行的两束光**，只是横向平移错开了！`,
      },
    ],
    labApplication: r`沙盘 **C04** 正是严格按色散梯度法 $\mathbf{S} \parallel \nabla_{\mathbf{q}}F$ 实时求解的：你可以把冰洲石放进空气和水中（I3），看看为什么浸水虽然改变了外部折射与反光，却依然保留了晶体内部的走离！`,
  },

  ps: {
    lead: {
      hs: r`光斜着打在玻璃或水面上时，不能笼统说“水平”还是“竖直”，必须以**入射面**（入射光线与法线所在的平面）为基准，把偏振分成**面内振动的 $p$ 光**和**垂直面振动的 $s$ 光**。`,
      undergrad: r`界面电磁边值问题具有关于**入射面（Plane of Incidence）**的镜像对称性。将任意入射偏振分解为平行于入射面的 **$p$ 分量（TM 波）**与垂直于入射面的 **$s$ 分量（TE 波）**后，两者在各向同性界面反射与透射中完全解耦。`,
    },
    intuition: [
      r`想象一束阳光斜照在平静的湖面上：入射光线、法线和反射光线共同躺在一个竖直的“纸面”里，这个纸面就是**入射面**。
- **$p$ 光（parallel，平行）**：电场就在这个竖直“纸面”里来回振动；
- **$s$ 光（德语 senkrecht，垂直）**：电场垂直扎进/扎出这个纸面，正好**平行于湖面水平方向**振动！`,
      r`为什么要费心记 $p$ 和 $s$，不直接说“水平/竖直”呢？假设你现在看的不是水平湖面，而是一扇竖直的玻璃橱窗！这时入射面变成了水平面——垂直于入射面的 **$s$ 光反而是竖直振动的**！`,
      r`所以牢记：**$p$ 和 $s$ 永远绑在“入射面”上，跟着镜面和光线一起转**。偏光太阳镜之所以竖直透光能过滤湖面炫光，是因为湖面反射的强炫光是水平振动的 $s$ 光！`,
    ],
    formulas: [
      {
        title: r`任意线偏振光按入射面分解为 $p$/$s$ 分量`,
        latex: r`\mathbf{E} = E_p\,\hat{\mathbf{e}}_p + E_s\,\hat{\mathbf{e}}_s, \qquad I = I_p + I_s`,
        symbols: [
          [r`\hat{\mathbf{e}}_s`, r`垂直于入射面的单位矢量（永远平行于反射界面本身）`],
          [r`\hat{\mathbf{e}}_p`, r`位于入射面内且垂直于传播方向的单位矢量`],
          [r`I_p, I_s`, r`$p$ 分量与 $s$ 分量各自携带的光强，满足反射率 $R_s \ge R_p$`],
        ],
        intuition: r`在非磁性透明介质界面上，无论入射角多大，$s$ 分量的反射率永远大于或等于 $p$ 分量，所以在斜射反光里总是 **$s$ 光占主导**！`,
      },
    ],
    steps: [
      { title: r`第一步：先找出界面法线 $\hat{\mathbf{n}}$ 与入射方向 $\hat{\mathbf{k}}_i$`, detail: r`这两个矢量张成的平面就是唯一的入射面（正入射时任意过法线的平面都是入射面，$p$ 与 $s$ 退化无区别）。` },
      { title: r`第二步：判定 $s$ 方向（始终平贴界面）`, detail: r`垂直于入射面的方向 $\hat{\mathbf{e}}_s \propto \hat{\mathbf{k}}_i \times \hat{\mathbf{n}}$ 一定严格躺在反射界面内。` },
      { title: "第三步：分别应用菲涅尔公式再合成", detail: r`$p$ 光和 $s$ 光在反射时不互相串扰，各自乘以反射系数 $r_p, r_s$ 后再合成为反射光。` },
    ],
    workedExample: {
      title: "判断公路反光与大楼玻璃幕墙反光的优势偏振方向",
      problem: r`你站在平地上观察两处斜射强反光：（1）前方水平柏油路面上的水洼反光；（2）右侧竖直玻璃橱窗的反光。请分别指出哪一种反光的优势偏振是水平的，哪一种是竖直的？`,
      steps: [
        r`**水平水洼**：法线竖直向上，入射面是竖直平面。垂直于入射面的 $s$ 分量是**水平方向**，因此水洼炫光主要是水平偏振光（戴透光轴竖直的偏光镜即可滤除！）。`,
        r`**竖直玻璃橱窗**：法线水平指向你，入射面是水平面。垂直于入射面的 $s$ 分量是**竖直方向**，因此橱窗反光主要是竖直偏振光！`,
      ],
      answer: r`水洼反光以水平偏振为主，竖直橱窗反光以竖直偏振为主——二者本质上都是反射界面上的 **$s$ 分量**。`,
    },
    misconceptions: [
      {
        wrong: r`“$s$ 光永远代表水平偏振，$p$ 光永远代表竖直偏振。”`,
        right: r`不对！只有当反射面水平（如水面、桌面）时 $s$ 才是水平的；如果反射面竖直（如玻璃窗、黑板），$s$ 光反而是竖直的。必须每次先确定**入射面**！`,
      },
    ],
    labApplication: r`在反射偏振实验（R1）中，当你把玻璃板从水平摆改成竖直摆，检偏片消光角度会立刻旋转 $90^\circ$——这正是检验你是否真正掌握 $p$/$s$ 坐标系的最佳实战。`,
  },
};
