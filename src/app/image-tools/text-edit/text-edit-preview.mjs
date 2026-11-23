export const textFonts = [
  { value: "hei", label: "黑体", family: '"Microsoft YaHei", "SimHei", sans-serif', weight: 700 },
  { value: "yahei", label: "微软雅黑", family: '"Microsoft YaHei", sans-serif', weight: 400 },
  { value: "simhei", label: "中易黑体", family: "SimHei, sans-serif", weight: 400 },
  { value: "song", label: "宋体", family: 'SimSun, "Songti SC", serif', weight: 400 },
  { value: "kai", label: "楷体", family: 'KaiTi, "Kaiti SC", serif', weight: 400 },
  { value: "fangsong", label: "仿宋", family: "FangSong, serif", weight: 400 },
  { value: "dengxian", label: "等线", family: "DengXian, sans-serif", weight: 400 },
  { value: "arial", label: "Arial", family: "Arial, sans-serif", weight: 700 },
  { value: "georgia", label: "Georgia", family: "Georgia, serif", weight: 400 },
  { value: "times", label: "Times New Roman", family: '"Times New Roman", serif', weight: 400 },
  { value: "calibri", label: "Calibri", family: "Calibri, sans-serif", weight: 400 },
  { value: "verdana", label: "Verdana", family: "Verdana, sans-serif", weight: 400 },
  { value: "trebuchet", label: "Trebuchet MS", family: '"Trebuchet MS", sans-serif', weight: 400 },
  { value: "mono", label: "Courier New", family: '"Courier New", monospace', weight: 700 },
]

export const textSizes = [12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72, 96]

export function getTextEdit(layer) {
  const original = layer.sourceText.trim()
  const replacement = layer.replacement.trim()
  const textChanged = layer.editContent !== false && replacement !== "" && replacement !== original
  const font = layer.editStyle ? textFonts.find((item) => item.value === layer.font) : undefined
  const size = layer.editStyle ? (layer.fontSize || "").trim() : ""
  const color = layer.editStyle ? (layer.color || "").trim().toUpperCase() : ""
  const bold = layer.editStyle && typeof layer.bold === "boolean" ? layer.bold : undefined
  const styleChanged = Boolean(font || size || color || bold !== undefined)
  let error = ""
  if (size && (!/^\d+$/.test(size) || Number(size) < 1 || Number(size) > 512)) error = "请输入 1～512 的整数字号"
  if (color && !/^#[0-9A-F]{6}$/.test(color)) error = "请输入 6 位色号，例如 #D9353F"
  const text = textChanged ? replacement : original
  if (styleChanged && !text) error = "请先填写该区域的原文字或替换文字"
  return { text, textChanged, styleChanged, font, size, color, bold, error }
}

export async function loadTextEditImage(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export function createTextEditCanvas(image) {
  const canvas = document.createElement("canvas")
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) throw new Error("Canvas unavailable")
  context.drawImage(image, 0, 0)
  return { canvas, context }
}

export async function renderTextEditPreview(src, layers) {
  const image = await loadTextEditImage(src)
  const { canvas, context } = createTextEditCanvas(image)
  const { width, height } = canvas
  for (const layer of layers) {
    const edit = getTextEdit(layer)
    const left = Math.round(layer.x * width / 100)
    const top = Math.round(layer.y * height / 100)
    const right = Math.min(width, Math.ceil((layer.x + layer.width) * width / 100))
    const bottom = Math.min(height, Math.ceil((layer.y + layer.height) * height / 100))
    const boxWidth = right - left
    const boxHeight = bottom - top
    if (boxWidth <= 0 || boxHeight <= 0) continue

    // The prototype fills the selected region using adjacent pixels from the original.
    // The generation service will handle real background repair and original font matching.
    for (let y = top; y < bottom; y++) {
      const sampleY = top > 0 ? top - 1 : Math.min(height - 1, bottom)
      const sampleLeft = left > 0 ? left - 1 : left
      const sampleRight = right < width ? right : right - 1
      const start = context.getImageData(left > 0 ? sampleLeft : left, left > 0 ? y : sampleY, 1, 1).data
      const end = context.getImageData(sampleRight, right < width ? y : sampleY, 1, 1).data
      const fill = context.createLinearGradient(left, 0, right, 0)
      fill.addColorStop(0, `rgb(${start[0]}, ${start[1]}, ${start[2]})`)
      fill.addColorStop(1, `rgb(${end[0]}, ${end[1]}, ${end[2]})`)
      context.fillStyle = fill
      context.fillRect(left, y, boxWidth, 1)
    }

    const size = Number(edit.size || layer.demoFontSize || Math.round(boxHeight * 0.76))
    const family = edit.font?.family || layer.demoFontFamily || 'Arial, "Microsoft YaHei", sans-serif'
    const fontWeight = edit.styleChanged ? (edit.bold ? 700 : 400) : 700
    context.font = `${fontWeight} ${Math.max(1, size)}px ${family}`
    context.fillStyle = edit.color || layer.demoColor || "#FFFFFF"
    context.textAlign = "center"
    context.textBaseline = "middle"
    const centerX = (left + right) / 2
    const lines = edit.text.split(/\r?\n/)
    const maxWidth = Math.max(1, 2 * Math.min(centerX, width - centerX))
    lines.forEach((line, index) => {
      context.fillText(line, centerX, (top + bottom) / 2 + (index - (lines.length - 1) / 2) * size * 1.15, maxWidth)
    })
  }
  return canvas.toDataURL("image/png")
}
