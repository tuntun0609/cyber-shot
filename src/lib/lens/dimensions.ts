export interface LensColumn {
  key: string;
  label: string;
  // level 为 1-5 的强弱刻度，text 原样显示
  type: "level" | "text";
}

export interface LensOption {
  id: string;
  // R2 对象 key 或以 / 开头的站内图片路径；未填写时显示占位图
  image?: string;
  label: string;
  promptEn: string;
  promptZh: string;
  specs: Readonly<Record<string, number | string>>;
  summary: string;
  traits: readonly string[];
}

export interface LensDimension {
  baseline: readonly string[];
  columns: readonly LensColumn[];
  compareId: string;
  defaultId: string;
  description: string;
  key: string;
  label: string;
  note?: string;
  options: readonly LensOption[];
  tips: readonly string[];
}

export const LENS_DIMENSIONS = [
  {
    baseline: [
      "同一人物与姿势",
      "侧身看向镜头",
      "头部大小一致",
      "平视机位",
      "对焦近眼",
      "银杏老街",
      "金色时刻逆光",
      "f/2.8",
    ],
    columns: [
      { key: "fov", label: "对角视角", type: "text" },
      { key: "distance", label: "拍摄距离", type: "text" },
      { key: "distortion", label: "透视变形", type: "level" },
      { key: "compression", label: "背景压缩", type: "level" },
    ],
    compareId: "24mm",
    defaultId: "85mm",
    description:
      "为了让头部在画面中保持同样大小，广角要靠近拍，长焦要退远拍。近拍时鼻尖相对两颊更突出；退远后五官的远近差异减弱，身后的门窗相对人脸显得更大。",
    key: "focal",
    label: "焦段",
    note: "表中视角按未裁切的全画幅计算，距离为相机到近眼的约数。3:4 参考图以同一 AI 人像和街景为底图，按估计深度模拟透视与 f/2.8 虚化，并非镜头实拍。",
    options: [
      {
        id: "16mm",
        image: "cyber-shot/lens/focal-16mm-423df763.webp",
        label: "16mm",
        promptEn:
          "16mm ultra-wide lens, shot from very close, strong perspective distortion",
        promptZh: "16mm 超广角镜头，贴近面部拍摄，近大远小的透视明显",
        specs: {
          compression: 1,
          distance: "0.2 m",
          distortion: 5,
          fov: "107°",
        },
        summary:
          "贴近拍摄，鼻尖相对两颊和耳朵明显放大。两侧的树干、屋檐和脚下延伸的石板路都进入画面。",
        traits: ["视角极宽", "近大远小", "边缘拉伸"],
      },
      {
        id: "24mm",
        image: "cyber-shot/lens/focal-24mm-b1aa98df.webp",
        label: "24mm",
        promptEn: "24mm wide-angle lens, environmental portrait, shot up close",
        promptZh: "24mm 广角镜头，近距离拍摄环境人像",
        specs: { compression: 1, distance: "0.3 m", distortion: 4, fov: "84°" },
        summary:
          "鼻尖仍比远侧脸颊突出，但不如 16mm 夸张。树干和门面向街尾收拢，纵深感明显。",
        traits: ["环境感强", "纵深强", "轻微变形"],
      },
      {
        id: "35mm",
        image: "cyber-shot/lens/focal-35mm-14535452.webp",
        label: "35mm",
        promptEn: "35mm lens, documentary style portrait",
        promptZh: "35mm 镜头，纪实风格人像",
        specs: { compression: 2, distance: "0.5 m", distortion: 3, fov: "63°" },
        summary: "人文纪实视角，人物与环境兼顾，透视自然但仍有临场感。",
        traits: ["纪实感", "人景兼顾"],
      },
      {
        id: "50mm",
        image: "cyber-shot/lens/focal-50mm-21a38aa8.webp",
        label: "50mm",
        promptEn: "50mm lens, natural perspective",
        promptZh: "50mm 标准镜头，自然透视",
        specs: { compression: 2, distance: "0.7 m", distortion: 2, fov: "47°" },
        summary:
          "鼻子与两颊的比例更自然。街尾的门窗比广角画面中更大，仍能辨认建筑轮廓。",
        traits: ["接近人眼", "比例自然"],
      },
      {
        id: "85mm",
        image: "cyber-shot/lens/focal-85mm-7aff4f61.webp",
        label: "85mm",
        promptEn: "85mm portrait lens, flattering perspective",
        promptZh: "85mm 人像镜头，五官比例自然",
        specs: { compression: 3, distance: "1.2 m", distortion: 1, fov: "29°" },
        summary:
          "近拍时突出的鼻尖不再抢眼。取景只留下一小段门面，虚化的灯笼衬出脸部轮廓。",
        traits: ["经典人像", "比例自然", "背景压缩"],
      },
      {
        id: "135mm",
        image: "cyber-shot/lens/focal-135mm-6f29d1c8.webp",
        label: "135mm",
        promptEn: "135mm telephoto lens, compressed background",
        promptZh: "135mm 长焦镜头，背景呈现空间压缩感",
        specs: { compression: 4, distance: "1.9 m", distortion: 1, fov: "18°" },
        summary:
          "鼻尖、颧骨和耳朵之间的远近感减弱。远处墙面相对人脸显得更大，街道的纵深感变弱。",
        traits: ["脸部更平", "背景压缩", "画面简洁"],
      },
      {
        id: "200mm",
        image: "cyber-shot/lens/focal-200mm-ae2c4e03.webp",
        label: "200mm",
        promptEn:
          "200mm telephoto lens, shot from far away, heavily compressed background",
        promptZh: "200mm 长焦镜头，远距离拍摄，背景压缩感强烈",
        specs: { compression: 5, distance: "2.8 m", distortion: 1, fov: "12°" },
        summary:
          "脸部透视与 135mm 已很接近；更明显的差别在背景，门框和红灯笼进一步放大，虚化成大片色块。",
        traits: ["极强压缩", "抓拍感", "背景色块化"],
      },
    ],
    tips: [
      "透视取决于拍摄距离。提示词可补充“贴近拍摄”（shot up close）或“远距离拍摄”（shot from far away）。",
      "先比较鼻翼相对两颊的宽度，再看街尾门窗相对头部的大小。背景压缩看的是相对大小，不只是虚化程度。",
      "对比时固定景别，才能看出透视差异；固定距离则对比的是视角大小。",
    ],
  },
  {
    baseline: [
      "同一人物",
      "半身景别",
      "85mm",
      "对焦最近的眼睛",
      "夜景街道点光源",
    ],
    columns: [
      { key: "dof", label: "景深范围", type: "text" },
      { key: "stops", label: "进光量（相对 f/1.2）", type: "text" },
      { key: "blur", label: "背景虚化", type: "level" },
    ],
    compareId: "f8",
    defaultId: "f1.8",
    description:
      "光圈决定景深深浅和焦外虚化程度。光圈越大（f 值越小）焦平面越薄、背景越虚；光圈越小，人与环境越清晰。",
    key: "aperture",
    label: "光圈",
    note: "景深按全画幅 85mm、对焦距离 2 m、弥散圆 0.03 mm 估算。",
    options: [
      {
        id: "f1.2",
        label: "f/1.2",
        promptEn: "f/1.2, razor-thin depth of field, creamy bokeh",
        promptZh: "f/1.2，极浅景深，奶油般柔滑的焦外光斑",
        specs: { blur: 5, dof: "约 4 cm", stops: "基准" },
        summary: "焦平面极薄，睫毛清晰而耳朵已虚，背景化为奶油般的光斑。",
        traits: ["极浅景深", "奶油焦外", "梦幻感"],
      },
      {
        id: "f1.8",
        label: "f/1.8",
        promptEn: "f/1.8, shallow depth of field, soft bokeh",
        promptZh: "f/1.8，浅景深，柔和的焦外光斑",
        specs: { blur: 4, dof: "约 6 cm", stops: "−1.2 档" },
        summary: "主流大光圈人像，面部清晰，背景大幅虚化、主体突出。",
        traits: ["浅景深", "主体突出"],
      },
      {
        id: "f2.8",
        label: "f/2.8",
        promptEn: "f/2.8, moderately shallow depth of field",
        promptZh: "f/2.8，景深较浅",
        specs: { blur: 3, dof: "约 9 cm", stops: "−2.4 档" },
        summary: "面部整体清晰，背景虚化但仍能分辨轮廓。",
        traits: ["面部全清", "背景可辨"],
      },
      {
        id: "f4",
        label: "f/4",
        promptEn: "f/4, moderate depth of field",
        promptZh: "f/4，中等景深",
        specs: { blur: 2, dof: "约 13 cm", stops: "−3.5 档" },
        summary: "人物完整清晰，背景轻度虚化，保留环境信息。",
        traits: ["中等景深", "环境可读"],
      },
      {
        id: "f8",
        label: "f/8",
        promptEn: "f/8, deep focus, background in focus",
        promptZh: "f/8，大景深，背景也清晰",
        specs: { blur: 1, dof: "约 26 cm", stops: "−5.5 档" },
        summary: "人与环境都清晰，适合环境人像和多人合影。",
        traits: ["深景深", "人景同清"],
      },
      {
        id: "f16",
        label: "f/16",
        promptEn: "f/16, everything sharp, starburst light sources",
        promptZh: "f/16，前后景均清晰，点光源呈现星芒",
        specs: { blur: 1, dof: "约 52 cm", stops: "−7.5 档" },
        summary: "前后全部清晰，点光源出现星芒效果。",
        traits: ["全景深", "星芒"],
      },
    ],
    tips: [
      "除了 f 值，还可写明想要的效果，例如“浅景深”（shallow depth of field）或“焦外光斑”（bokeh）。",
      "纯色背景几乎看不出光圈差异，对比时请使用带点光源或细节的背景。",
      "与提示词构建中的“背景虚化”字段同时使用时注意避免矛盾，例如 f/8 配强烈虚化。",
    ],
  },
  {
    baseline: [
      "同一人物",
      "半身 3/4 侧脸",
      "85mm f/1.4",
      "前景手持花束",
      "街景背景",
    ],
    columns: [
      { key: "plane", label: "焦平面", type: "text" },
      { key: "guide", label: "视线引导", type: "text" },
      { key: "use", label: "适用场景", type: "text" },
    ],
    compareId: "background",
    defaultId: "near-eye",
    description:
      "在浅景深下，焦平面落在哪里决定了视线引导和画面情绪。对焦位置的变化能让同一张构图讲出完全不同的重点。",
    key: "focus",
    label: "对焦",
    options: [
      {
        id: "near-eye",
        label: "最近的眼睛",
        promptEn: "sharp focus on the nearest eye, shallow depth of field",
        promptZh: "对焦离镜头最近的眼睛，眼部锐利，浅景深",
        specs: { guide: "眼神", plane: "近侧眼睛", use: "标准人像" },
        summary: "人像标准做法，近侧眼睛锐利，眼神有力。",
        traits: ["标准人像", "眼神锐利"],
      },
      {
        id: "far-eye",
        label: "远侧眼睛",
        promptEn: "focus on the far eye, near eye slightly soft",
        promptZh: "对焦远侧眼睛，近侧眼睛轻微虚化",
        specs: { guide: "画面失衡", plane: "远侧眼睛", use: "反例对照" },
        summary: "近侧眼睛轻微失焦，画面略显失衡，可作为对照反例。",
        traits: ["反例对照", "略显失焦"],
      },
      {
        id: "foreground",
        label: "前景道具",
        promptEn:
          "focus on the flowers in the foreground, subject's face softly blurred",
        promptZh: "对焦前景花束，人物面部柔和虚化",
        specs: { guide: "道具", plane: "前景花束", use: "叙事、产品" },
        summary: "焦点落在手中花束，人物脸部柔化，视线被引向道具。",
        traits: ["叙事感", "道具突出"],
      },
      {
        id: "background",
        label: "背景",
        promptEn: "focus on the background, subject out of focus in foreground",
        promptZh: "对焦背景，前景人物失焦",
        specs: { guide: "环境", plane: "背景街景", use: "情绪、氛围" },
        summary: "人物整体虚化成剪影般的前景，强调环境与情绪。",
        traits: ["情绪化", "环境主导"],
      },
      {
        id: "soft",
        label: "故意跑焦",
        promptEn: "slightly out of focus, missed focus, candid snapshot",
        promptZh: "轻微跑焦，随手抓拍感",
        specs: { guide: "整体氛围", plane: "无明确焦点", use: "胶片随拍" },
        summary: "整体轻微失焦，模拟胶片随手拍的真实感。",
        traits: ["随手拍", "胶片感"],
      },
    ],
    tips: [
      "对焦对比需要浅景深前提，建议固定 f/1.4 或 f/1.8。",
      "想让枝叶成为虚化的前景，可写“透过枝叶拍摄”（shooting through foliage），并指定对焦人物。",
    ],
  },
] as const satisfies readonly LensDimension[];

export function findDimension(key: string | undefined): LensDimension {
  return (
    LENS_DIMENSIONS.find((dimension) => dimension.key === key) ??
    LENS_DIMENSIONS[0]
  );
}

export function findOption(
  dimension: LensDimension,
  id: string | undefined,
  fallbackId: string = dimension.defaultId
): LensOption {
  return (
    dimension.options.find((option) => option.id === id) ??
    dimension.options.find((option) => option.id === fallbackId) ??
    dimension.options[0]
  );
}

export function imageKey(dimension: string, option: string): string {
  return `${dimension}:${option}`;
}
