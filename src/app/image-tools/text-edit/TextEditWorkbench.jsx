"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Popover } from "@base-ui/react/popover"
import {
  Check, ChevronDown, ChevronUp, Download, Eye, EyeOff, Pipette,
  Image as ImageIcon, LoaderCircle, PencilLine, Plus,
  Redo2, ScanText, Sparkles, Undo2,
} from "lucide-react"
import AssetPickerModal from "@/components/workbench/AssetPickerModal"
import ImageQueueModule from "@/components/workbench/ImageQueueModule"
import SafeImage from "@/components/SafeImage"
import ImagePreviewModal from "@/components/workbench/ImagePreviewModal"
import { downloadImage } from "@/lib/image-download"
import { backgroundColorFamilies, defaultBackgroundColors } from "@/data/demo/background-colors"
import {
  WorkbenchIconButton,
  WorkbenchModelSelect,
  WorkbenchParameterSelect,
  WorkbenchToast,
} from "@/components/workbench/WorkbenchControls"
import { formatImageSize, hasValidImageSize } from "@/lib/image-size"
import {
  WorkbenchButton, WorkbenchEmpty, WorkbenchFooter, WorkbenchModule,
  WorkbenchHistoryAction, WorkbenchPanel, WorkbenchPanelHead, WorkbenchScroll, WorkbenchShell,
} from "@/components/workbench/Workbench"
import {
  textEditModels,
  textEditPersonalAssets, textEditPublicAssets, textEditTeamAssets,
} from "@/data/demo/text-edit"
import { createTextEditCanvas, getTextEdit, renderTextEditPreview, textFonts, textSizes } from "./text-edit-preview.mjs"

const DEFAULT_PROMPT = "只修改指定文字区域。文字或样式未指定时沿用原图，保持商品、背景、版式、Logo 和其他未选区域不变。"

export default function TextEditWorkbench() {
  const [image, setImage] = useState(null)
  const [imageRatio, setImageRatio] = useState(1)
  const [layers, setLayers] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [history, setHistory] = useState([])
  const [future, setFuture] = useState([])
  const [recognizing, setRecognizing] = useState(false)
  const [manualMode, setManualMode] = useState(false)
  const [assetPickerOpen, setAssetPickerOpen] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [model, setModel] = useState("GPT Image 2")
  const [resolution, setResolution] = useState("2K")
  const [quality, setQuality] = useState("标准画质")
  const [ratio, setRatio] = useState("智能比例")
  const [customSize, setCustomSize] = useState({ width: "", height: "" })
  const [count, setCount] = useState("1")
  const [toast, setToast] = useState("")
  const [showBoxes, setShowBoxes] = useState(true)
  const [generationStatus, setGenerationStatus] = useState("idle")
  const [result, setResult] = useState(null)
  const [previewIndex, setPreviewIndex] = useState(null)
  const [samplingId, setSamplingId] = useState(null)
  const activeImage = useRef(null)
  const toastTimer = useRef(null)
  const selectedRow = useRef(null)

  useEffect(() => {
    selectedRow.current?.scrollIntoView({ block: "nearest" })
  }, [selectedId])

  useEffect(() => {
    if (!samplingId) return
    function cancelSampling(event) {
      if (event.key === "Escape") setSamplingId(null)
    }
    window.addEventListener("keydown", cancelSampling)
    return () => window.removeEventListener("keydown", cancelSampling)
  }, [samplingId])
  const edits = useMemo(() => layers.map((layer) => ({ ...getTextEdit(layer), layer })), [layers])
  const changedEdits = edits.filter((edit) => edit.textChanged || edit.styleChanged)
  const canSubmit = image && changedEdits.length > 0 && !edits.some((edit) => edit.error) && !recognizing && generationStatus !== "processing"
  const imageSize = formatImageSize(ratio, customSize)
  const changes = changedEdits.map((edit, index) => {
    const target = edit.layer.sourceText || "所选区域文字"
    const content = edit.textChanged ? `替换为“${edit.text}”` : "保留文字内容"
    const weight = edit.styleChanged ? (edit.bold ? "加粗" : "常规字重") : ""
    const style = [edit.font && `字体 ${edit.font.label}`, edit.size && `字号 ${edit.size} px`, edit.color && `颜色 ${edit.color}`, weight].filter(Boolean)
    return `${index + 1}. “${target}”：${[content, ...style].join("，")}。`
  })
  const generatedPrompt = changes.length ? `${DEFAULT_PROMPT}\n\n${changes.join("\n")}` : DEFAULT_PROMPT

  function notify(message) {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(""), 2600)
  }

  function loadImage(nextImage) {
    activeImage.current = nextImage
    setImage(nextImage)
    setImageRatio(1)
    setLayers([])
    setSelectedId(null)
    setHistory([])
    setFuture([])
    setManualMode(false)
    setRecognizing(false)
    setSamplingId(null)
    setResult(null)
    setPreviewIndex(null)
    setGenerationStatus("idle")
  }

  function recognizeText(target = image) {
    if (!target) return
    setRecognizing(true)
    window.setTimeout(() => {
      if (activeImage.current !== target) return
      if (target.demoTextLayers?.length) {
        const detected = target.demoTextLayers.map((item) => ({ ...item, manual: false }))
        setLayers(detected)
        setSelectedId(detected[0]?.id || null)
        notify(`已识别 ${detected.length} 处文字`)
      } else {
        notify("暂未识别到文字，可使用手动框选补充文字区域")
      }
      setRecognizing(false)
    }, 700)
  }

  function commit(nextLayers, nextSelectedId = selectedId, previousLayers = layers) {
    setHistory((items) => [...items.slice(-29), previousLayers.map((item) => ({ ...item }))])
    setLayers(nextLayers)
    setSelectedId(nextSelectedId)
    setFuture([])
  }

  function updateLayer(id, patch, saveHistory = true) {
    const next = layers.map((item) => item.id === id ? { ...item, ...patch } : item)
    if (saveHistory) commit(next, id)
    else setLayers(next)
  }

  function undo() {
    if (!history.length) return
    const previous = history[history.length - 1]
    setFuture((items) => [layers.map((item) => ({ ...item })), ...items].slice(0, 30))
    setHistory((items) => items.slice(0, -1))
    setLayers(previous)
    if (selectedId && !previous.some((item) => item.id === selectedId)) setSelectedId(previous[0]?.id || null)
  }

  function redo() {
    if (!future.length) return
    const next = future[0]
    setHistory((items) => [...items, layers.map((item) => ({ ...item }))].slice(-30))
    setFuture((items) => items.slice(1))
    setLayers(next)
  }

  function clearAll() {
    loadImage(null)
  }

  async function submitTask() {
    if (!canSubmit) return
    if (!hasValidImageSize(ratio, customSize)) { notify("请输入大于 0 的整数宽度"); return }
    setSamplingId(null)
    setGenerationStatus("processing")
    try {
      const src = await renderTextEditPreview(image.src || image.img, changedEdits.map(({ layer }) => layer))
      if (activeImage.current !== image) return
      setResult({ src, title: "改字结果.png" })
      setPreviewIndex(1)
      setGenerationStatus("completed")
      notify("改字完成，可查看对比结果")
    } catch {
      if (activeImage.current !== image) return
      setGenerationStatus("failed")
    }
  }

  function selectLayer(id) {
    setSamplingId(null)
    setSelectedId(id)
  }

  async function downloadResult() {
    try {
      await downloadImage({ src: result.src, name: result.title, mime: "image/png" })
      notify("图片已开始下载")
    } catch {
      notify("图片下载失败，请重试")
    }
  }

  return (
    <>
      <WorkbenchShell
        crumbs={[{ label: "首页" }, { label: "生图工具" }, { label: "一键改字" }]}
        status="原型验证中"
        title="一键改字"
        description="选择图片中的文字，逐项修改内容或文字样式。"
        columns="minmax(360px, 3fr) minmax(0, 7fr)"
        contentClassName="max-lg:grid-cols-1! max-lg:auto-rows-max max-lg:overflow-y-auto"
        actions={<><TopActions history={history} future={future} onUndo={undo} onRedo={redo} /><WorkbenchHistoryAction source="text-edit" sourceLabel="一键改字" params={{ model, resolution, quality, ratio: imageSize, count }} /></>}
      >
        <WorkbenchPanel>
          <WorkbenchScroll gap={12}>
            <ImageQueueModule
              title="图片队列"
              images={image ? [image] : []}
              max={1}
              limitText="单张 20MB 内"
              assetTitle="素材库选择"
              assetSub="个人/团体/公共素材库"
              uploadTitle="本地上传"
              uploadSub="电脑单图上传"
              emptyText="尚未添加待改字图片，请先从素材库选择或本地上传。"
              primaryTitle="待改字图片"
              accept="image/jpeg,image/png,image/webp"
              getSrc={(item) => item?.src || item?.img}
              getName={(item) => item?.name || item?.title || item?.filename}
              getSize={(item) => item?.size}
              onOpenAssetPicker={() => setAssetPickerOpen(true)}
              onLocalImages={(event) => {
                const file = event.target.files?.[0]
                if (file) loadImage({ id: `local-${file.lastModified}`, title: file.name, name: file.name, src: URL.createObjectURL(file) })
                event.target.value = ""
              }}
              onRemove={clearAll}
              onRefresh={() => setAssetPickerOpen(true)}
              onPreviewNotify={notify}
            />
            <WorkbenchModule title="文字识别" hint={image ? `${layers.length} 处文字` : "等待图片"}>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={!image || recognizing} onClick={() => recognizeText()} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border text-xs font-bold disabled:opacity-50" style={{ borderColor: "var(--brand-primary)", color: "var(--brand-primary)", background: "var(--brand-primary-soft)" }}>
                  {recognizing ? <LoaderCircle className="animate-spin" size={15} /> : <ScanText size={15} />}
                  {recognizing ? "识别中" : "识别全部文字"}
                </button>
                <button type="button" disabled={!image} onClick={() => { setSamplingId(null); setManualMode((value) => !value) }} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border text-xs font-bold disabled:opacity-50" style={manualMode ? { borderColor: "var(--brand-primary)", color: "var(--brand-on-primary)", background: "var(--brand-primary)" } : { borderColor: "var(--border-base)", color: "var(--text-body)", background: "var(--white)" }}>
                  <Plus size={15} />手动框选
                </button>
              </div>
              <p className="mb-0 mt-2 text-[11px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                识别遗漏时，可在图片上拖出文字区域进行补充。
              </p>
            </WorkbenchModule>

            <WorkbenchModule title="文字列表" hint={`${changedEdits.length} 项已修改`}>
              {layers.length ? (
                <div className="space-y-2">
                  {edits.map(({ layer: item, textChanged, styleChanged, text, error }, index) => (
                    <div key={item.id} ref={selectedId === item.id ? selectedRow : null}>
                    <button type="button" aria-expanded={selectedId === item.id} onClick={() => selectLayer(selectedId === item.id ? null : item.id)} className="flex w-full items-center gap-2 rounded-md border p-2 text-left transition-colors" style={selectedId === item.id ? { borderColor: "var(--brand-primary)", background: "var(--brand-primary-soft)" } : { borderColor: "var(--border-light)", background: "var(--white)" }}>
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[11px] font-black" style={{ background: selectedId === item.id ? "var(--brand-primary)" : "var(--gray-100)", color: selectedId === item.id ? "var(--white)" : "var(--text-secondary)" }}>{index + 1}</span>
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate text-xs" style={{ color: "var(--text-title)" }}>{item.sourceText || "手动选择区域"}</strong>
                        <span className="block truncate text-[11px] text-[var(--text-secondary)]">{error || [textChanged && text, styleChanged && "已选样式"].filter(Boolean).join(" · ") || "待编辑"}</span>
                      </span>
                      {selectedId === item.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                    {selectedId === item.id && <Inspector
                      layer={item}
                      onChange={updateLayer}
                      sampling={samplingId === item.id}
                      onSample={() => { setManualMode(false); setSamplingId(samplingId ? null : item.id) }}
                      onCancelSample={() => setSamplingId(null)}
                    />}
                    </div>
                  ))}
                </div>
              ) : <div className="rounded-md border border-dashed px-3 py-5 text-center text-xs" style={{ borderColor: "var(--border-base)", color: "var(--text-disabled)" }}>{image ? "识别或手动框选后，文字会显示在这里" : "请先添加一张图片"}</div>}
            </WorkbenchModule>

            <GenerationSettings model={model} setModel={setModel} resolution={resolution} setResolution={setResolution} quality={quality} setQuality={setQuality} ratio={ratio} setRatio={setRatio} customSize={customSize} setCustomSize={setCustomSize} imageSize={imageSize} count={count} setCount={setCount} advancedOpen={advancedOpen} setAdvancedOpen={setAdvancedOpen} prompt={generatedPrompt} />
          </WorkbenchScroll>
          <WorkbenchFooter>
            <span className="shrink-0 text-xs text-[var(--text-secondary)]">已修改 {changedEdits.length} 处</span>
            <WorkbenchButton disabled={!canSubmit} onClick={submitTask} className="h-[46px] flex-1 rounded-xl">
              {generationStatus === "processing" ? <LoaderCircle className="animate-spin" size={16} /> : <Sparkles size={16} />}
              {generationStatus === "processing" ? "改字处理中" : generationStatus === "failed" ? "重试改字" : "开始改字"}
            </WorkbenchButton>
            <WorkbenchButton variant="ghost" onClick={clearAll} className="h-[46px] w-[88px] rounded-xl">清空</WorkbenchButton>
          </WorkbenchFooter>
        </WorkbenchPanel>

        <WorkbenchPanel className="min-w-0">
          <WorkbenchPanelHead
            title="文字定位与编辑"
            description={samplingId ? "点击原图取色，按 Esc 取消。" : manualMode ? "在图片上按住并拖动，补充一个文字区域。" : "点击文字框选择文案，拖动可调整选框位置。"}
            meta={image && <button type="button" onClick={() => setShowBoxes((value) => !value)} className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold" style={{ borderColor: "var(--border-base)", color: "var(--text-body)", background: "var(--white)" }}>{showBoxes ? <Eye size={14} /> : <EyeOff size={14} />}{showBoxes ? "隐藏选框" : "显示选框"}</button>}
          />
          <div className="flex min-h-[360px] min-w-0 flex-1 items-center justify-center overflow-auto p-4" style={{ background: "var(--gray-100)" }}>
              {image ? (
                <TextCanvas key={image.id} image={image} imageRatio={imageRatio} setImageRatio={setImageRatio} layers={layers} setLayers={setLayers} selectedId={selectedId} setSelectedId={selectLayer} manualMode={manualMode} setManualMode={setManualMode} showBoxes={showBoxes} commit={commit} notify={notify} sampling={Boolean(samplingId)} onSample={(hex) => { updateLayer(samplingId, { color: hex }); setSamplingId(null) }} onCancelSample={() => setSamplingId(null)} />
              ) : (
                <WorkbenchEmpty title="添加图片后开始改字" description="选择素材或加载示例，识别到的文字会在画布上显示为可操作选框。" className="w-[min(420px,90%)]" />
              )}
          </div>
          <ResultStrip result={result} status={generationStatus} onPreview={() => setPreviewIndex(1)} onDownload={downloadResult} />
        </WorkbenchPanel>
      </WorkbenchShell>

      {assetPickerOpen && <AssetPickerModal title="选择待改字图片" description="当前一次处理一张图片。" max={1} personalAssets={textEditPersonalAssets} teamAssets={textEditTeamAssets} publicAssets={textEditPublicAssets} onClose={() => setAssetPickerOpen(false)} onConfirm={(assets) => { if (assets[0]) loadImage(assets[0]); setAssetPickerOpen(false) }} />}
      {previewIndex !== null && result && <ImagePreviewModal images={[{ ...image, title: "原图" }, result]} index={previewIndex} setIndex={setPreviewIndex} getSrc={(item) => item.src || item.img} getName={(item) => item.title} featureName="改字图片" onClose={() => setPreviewIndex(null)} onNotify={notify} />}
      <WorkbenchToast message={toast} />
    </>
  )
}

function TopActions({ history, future, onUndo, onRedo }) {
  return <><WorkbenchIconButton title="撤销" disabled={!history.length} onClick={onUndo}><Undo2 size={15} /></WorkbenchIconButton><WorkbenchIconButton title="恢复" disabled={!future.length} onClick={onRedo}><Redo2 size={15} /></WorkbenchIconButton></>
}

function TextCanvas({ image, imageRatio, setImageRatio, layers, setLayers, selectedId, setSelectedId, manualMode, setManualMode, showBoxes, commit, notify, sampling, onSample, onCancelSample }) {
  const stageRef = useRef(null)
  const imageRef = useRef(null)
  const pointerRef = useRef(null)
  const [draft, setDraft] = useState(null)

  function getPoint(event) {
    const rect = stageRef.current.getBoundingClientRect()
    return { x: Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100)), y: Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100)) }
  }

  function pointerDown(event) {
    if (event.button !== 0) return
    const point = getPoint(event)
    if (sampling) {
      try {
        const { canvas, context } = createTextEditCanvas(imageRef.current)
        const x = Math.min(canvas.width - 1, Math.floor(point.x * canvas.width / 100))
        const y = Math.min(canvas.height - 1, Math.floor(point.y * canvas.height / 100))
        const rgb = Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3))
        onSample(`#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("").toUpperCase()}`)
      } catch {
        notify("取色失败，请重试或输入色号")
        onCancelSample()
      }
      return
    }
    const layerId = event.target.closest("[data-layer-id]")?.dataset.layerId
    event.currentTarget.setPointerCapture?.(event.pointerId)
    if (layerId && !manualMode) {
      const layer = layers.find((item) => item.id === layerId)
      setSelectedId(layerId)
      pointerRef.current = { type: "move", id: layerId, start: point, original: { x: layer.x, y: layer.y }, before: layers.map((item) => ({ ...item })), moved: false }
      return
    }
    if (manualMode) {
      pointerRef.current = { type: "create", start: point }
      setDraft({ x: point.x, y: point.y, width: 0, height: 0 })
    }
  }

  function pointerMove(event) {
    const pointer = pointerRef.current
    if (!pointer) return
    const point = getPoint(event)
    if (pointer.type === "move") {
      const dx = point.x - pointer.start.x
      const dy = point.y - pointer.start.y
      pointer.moved = pointer.moved || Math.hypot(dx, dy) > 0.5
      setLayers((items) => items.map((item) => item.id === pointer.id ? { ...item, x: Math.max(0, Math.min(100 - item.width, pointer.original.x + dx)), y: Math.max(0, Math.min(100 - item.height, pointer.original.y + dy)) } : item))
    } else {
      setDraft({ x: Math.min(pointer.start.x, point.x), y: Math.min(pointer.start.y, point.y), width: Math.abs(point.x - pointer.start.x), height: Math.abs(point.y - pointer.start.y) })
    }
  }

  function pointerUp(event) {
    const pointer = pointerRef.current
    if (!pointer) return
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (pointer?.type === "move" && pointer.moved) {
      const current = layers.map((item) => ({ ...item }))
      commit(current, pointer.id, pointer.before)
    } else if (pointer?.type === "create" && draft?.width > 2 && draft?.height > 2) {
      const id = `manual-${Date.now()}`
      commit([...layers, { id, sourceText: "", replacement: "", manual: true, ...draft }], id)
      setManualMode(false)
      notify("已添加文字区域，请填写替换内容")
    }
    pointerRef.current = null
    setDraft(null)
  }

  return <div className="relative max-h-full max-w-full select-none shadow-lg" ref={stageRef} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} style={{ width: imageRatio >= 1 ? "min(100%, 660px)" : "auto", height: imageRatio < 1 ? "min(100%, 660px)" : "auto", aspectRatio: imageRatio, cursor: manualMode || sampling ? "crosshair" : "default", touchAction: "none", background: "var(--white)" }}>
    <SafeImage src={image.src || image.img} alt={image.title || image.name || "待改字图片"} draggable={false} onLoad={(event) => { const node = event.currentTarget; imageRef.current = node; if (node.naturalWidth && node.naturalHeight) setImageRatio(node.naturalWidth / node.naturalHeight) }} className="absolute inset-0 h-full w-full object-fill" />
    {showBoxes && !sampling && layers.map((item, index) => <div key={item.id} data-layer-id={item.id} className="absolute flex items-center justify-center border-2" style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.width}%`, height: `${item.height}%`, borderColor: selectedId === item.id ? "var(--annotation-accent)" : "var(--brand-primary)", background: selectedId === item.id ? "var(--annotation-accent-soft)" : "var(--brand-primary-soft)", boxShadow: selectedId === item.id ? "0 0 0 2px var(--white), 0 0 0 4px var(--annotation-accent)" : "none", cursor: "move" }}>
      <span className="absolute -left-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-black text-white" style={{ background: selectedId === item.id ? "var(--annotation-accent)" : "var(--brand-primary)" }}>{index + 1}</span>
      {getTextEdit(item).textChanged && <span className="max-w-full truncate rounded-sm px-1 text-[10px] font-black text-white" style={{ background: "var(--annotation-accent)" }}>{item.replacement}</span>}
    </div>)}
    {draft && <div className="absolute border-2 border-dashed" style={{ left: `${draft.x}%`, top: `${draft.y}%`, width: `${draft.width}%`, height: `${draft.height}%`, borderColor: "var(--annotation-accent)", background: "var(--annotation-accent-soft)" }} />}
  </div>
}

const fieldClass = "w-full min-w-0 rounded-md border border-[var(--border-base)] bg-[var(--white)] px-2.5 py-2 text-sm text-[var(--text-body)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"

function Inspector({ layer, onChange, sampling, onSample, onCancelSample }) {
  const edit = getTextEdit(layer)
  return <div className="mt-2 space-y-3 rounded-lg border border-[var(--border-light)] bg-[var(--white)] p-3">
      <Field label="识别到的原文字" hint={layer.manual ? "手动补选" : "OCR 结果"}><input value={layer.sourceText} onChange={(event) => onChange(layer.id, { sourceText: event.target.value })} placeholder="输入该区域原文字" className="h-10 w-full rounded-md border px-3 text-sm outline-none" style={{ borderColor: "var(--border-base)", color: "var(--text-body)" }} /></Field>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-1.5 text-xs font-bold text-[var(--text-title)]">修改方式</legend>
        <label className="flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--border-base)] px-2 text-xs font-semibold has-checked:border-[var(--brand-primary)] has-checked:bg-[var(--brand-primary-soft)]">
          <input type="checkbox" checked={layer.editContent !== false} onChange={(event) => onChange(layer.id, { editContent: event.target.checked })} className="accent-[var(--brand-primary)]" />修改内容
        </label>
        <label className="flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--border-base)] px-2 text-xs font-semibold has-checked:border-[var(--brand-primary)] has-checked:bg-[var(--brand-primary-soft)]">
          <input type="checkbox" checked={Boolean(layer.editStyle)} onChange={(event) => { onCancelSample(); onChange(layer.id, { editStyle: event.target.checked }) }} className="accent-[var(--brand-primary)]" />修改样式
        </label>
      </fieldset>
      {layer.editContent !== false && <Field label="替换为"><textarea value={layer.replacement} onChange={(event) => onChange(layer.id, { replacement: event.target.value })} rows={2} placeholder="输入新的文字内容" className={`${fieldClass} resize-y`} /></Field>}
      {layer.editStyle && <TextStyleFields layer={layer} edit={edit} onChange={(patch) => onChange(layer.id, patch)} sampling={sampling} onSample={onSample} onCancelSample={onCancelSample} />}
      <div className="rounded-md border p-3 text-xs leading-relaxed" style={{ borderColor: "var(--border-light)", background: "var(--gray-50)", color: "var(--text-secondary)" }}><strong className="mb-1 block" style={{ color: "var(--text-title)" }}>位置</strong>X {layer.x.toFixed(1)}% · Y {layer.y.toFixed(1)}%<br />按住画布中的文字框即可移动。</div>
  </div>
}

function TextStyleFields({ layer, edit, onChange, sampling, onSample, onCancelSample }) {
  const font = edit.font
  const fontSize = layer.fontSize || ""
  const color = layer.color || ""
  const [customSize, setCustomSize] = useState(() => Boolean(fontSize) && !textSizes.map(String).includes(fontSize))
  const [colorOpen, setColorOpen] = useState(false)

  function renderSwatch({ name, hex }) {
    const selected = edit.color === hex
    return (
      <button
        key={hex}
        type="button"
        title={`${name} ${hex}`}
        aria-label={`${name} ${hex}`}
        aria-pressed={selected}
        onClick={() => onChange({ color: hex })}
        className="grid aspect-square min-w-0 place-items-center rounded-sm border border-[var(--border-base)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--focus-ring)]"
        style={{ backgroundColor: hex }}
      >
        {selected && <Check aria-hidden="true" size={12} strokeWidth={3} className="rounded-full bg-[var(--white)] text-[var(--brand-primary)]" />}
      </button>
    )
  }

  const validColor = /^#[0-9A-F]{6}$/.test(edit.color)
  const luminance = validColor
    ? [0.299, 0.587, 0.114].reduce((total, weight, index) => total + weight * parseInt(edit.color.slice(index * 2 + 1, index * 2 + 3), 16), 0)
    : 0
  const toolbarButton = "inline-flex min-h-8 min-w-0 items-center gap-1.5 rounded-md border border-[var(--border-base)] bg-[var(--white)] px-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"

  return <div className="space-y-2 rounded-lg border border-[var(--border-light)] bg-[var(--gray-50)] p-2.5">
    <div className="grid grid-cols-2 items-end gap-2">
      <div className="min-w-0">
        <p className="mb-1.5 text-xs font-bold text-[var(--text-title)]">字体</p>
        <FontPicker font={font} onChange={(value) => onChange({ font: value })} buttonClass={toolbarButton} />
      </div>
      <Field label="字号">
        <select aria-label="字号" className={fieldClass} value={customSize ? "custom" : fontSize} onChange={(event) => {
          const size = event.target.value
          setCustomSize(size === "custom")
          if (size !== "custom") onChange({ fontSize: size })
        }}>
          <option value="">沿用原图</option>
          {textSizes.map((size) => <option key={size} value={size}>{size} px</option>)}
          <option value="custom">自定义</option>
        </select>
      </Field>
    </div>
    {customSize && <Field label="自定义 px"><input value={fontSize} inputMode="numeric" onChange={(event) => onChange({ fontSize: event.target.value })} className={fieldClass} /></Field>}
    <div aria-label="字形预览" className="whitespace-pre-wrap break-words rounded-md px-2 py-1.5 text-sm text-[var(--text-body)]"
      style={{ fontFamily: font?.family, fontWeight: edit.bold ? 700 : 400, color: validColor ? edit.color : undefined, background: luminance > 145 ? "var(--gray-900)" : "var(--white)" }}>
      {edit.text || "字体示例 Aa"}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <label className={toolbarButton}>
        <input type="checkbox" checked={Boolean(edit.bold)} onChange={(event) => onChange({ bold: event.target.checked })} className="accent-[var(--brand-primary)]" />
        <b aria-hidden="true">B</b> 加粗
      </label>
      <Popover.Root open={colorOpen} onOpenChange={setColorOpen}>
        <Popover.Trigger className={toolbarButton}>
          <b aria-hidden="true" className="border-b-[3px] leading-none" style={{ borderColor: validColor ? edit.color : "var(--text-secondary)" }}>A</b>
          <span>字色</span>
          <span className="text-[var(--text-secondary)]">{validColor ? edit.color : "沿用原图"}</span>
          <ChevronDown size={13} aria-hidden="true" />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="bottom" align="start" sideOffset={8} collisionPadding={12} className="z-[65]">
            <Popover.Popup className="w-[min(320px,calc(100vw-24px))] max-h-[var(--available-height)] space-y-3 overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-base)] bg-[var(--white)] p-3 shadow-lg">
              <Popover.Title className="text-sm font-bold text-[var(--text-title)]">字色</Popover.Title>
              <div className="space-y-1.5" role="group" aria-label="常规颜色">
                <p className="m-0 text-xs font-semibold text-[var(--text-secondary)]">常规颜色</p>
                <div className="grid grid-cols-10 gap-1">
                  {backgroundColorFamilies.map(({ name, colors }) => (
                    <div key={name} role="group" aria-label={name} className="grid min-w-0 gap-1">
                      {colors.map(renderSwatch)}
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5" role="group" aria-label="标准色">
                <p className="m-0 text-xs font-semibold text-[var(--text-secondary)]">标准色</p>
                <div className="grid grid-cols-7 gap-1.5">{defaultBackgroundColors.map(renderSwatch)}</div>
              </div>
              <Field label="HEX 色号">
                <input value={color} onChange={(event) => onChange({ color: event.target.value })} placeholder="#RRGGBB" spellCheck={false} className={fieldClass} />
              </Field>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={toolbarButton} onClick={() => { setColorOpen(false); onSample() }}><Pipette size={14} />从原图吸色</button>
                {color && <button type="button" className={toolbarButton} onClick={() => onChange({ color: "" })}>沿用原图</button>}
              </div>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      {sampling && <button type="button" className={toolbarButton} onClick={onCancelSample}>取消吸色</button>}
    </div>
    {edit.error && <p role="alert" className="m-0 text-xs text-[var(--danger)]">{edit.error}</p>}
  </div>
}

function FontPicker({ font, onChange, buttonClass }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const inputRef = useRef(null)
  const options = textFonts.filter((item) => item.label.toLowerCase().includes(search.trim().toLowerCase()))
  return <Popover.Root open={open} onOpenChange={(next) => { setOpen(next); if (next) setSearch("") }}>
    <Popover.Trigger aria-label={`字体：${font?.label || "沿用原图"}`} className={`${buttonClass} w-full justify-between`}>
      <span className="truncate" style={{ fontFamily: font?.family }}>{font?.label || "沿用原图"}</span>
      <ChevronDown className="shrink-0" size={13} aria-hidden="true" />
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={12} className="z-[65]">
        <Popover.Popup initialFocus={inputRef} className="w-[min(250px,calc(100vw-24px))] max-h-[var(--available-height)] overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-base)] bg-[var(--white)] p-2 shadow-lg">
          <Popover.Title className="sr-only">选择字体</Popover.Title>
          <input ref={inputRef} aria-label="搜索字体" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索字体" className={fieldClass} />
          <ul className="mt-1 space-y-0.5">
            {(search.trim() ? options : [{ value: "", label: "沿用原图" }, ...options]).map((item) => {
              const selected = (font?.value || "") === item.value
              return <li key={item.value}>
                <button type="button" aria-pressed={selected} onClick={() => { onChange(item.value); setOpen(false) }} className="flex min-h-8 w-full items-center justify-between rounded-md px-2 text-left text-sm text-[var(--text-body)] hover:bg-[var(--gray-50)] aria-pressed:bg-[var(--brand-primary-soft)]" style={{ fontFamily: item.family }}>
                  {item.label}{selected && <Check size={14} aria-hidden="true" />}
                </button>
              </li>
            })}
          </ul>
          {search.trim() && !options.length && <p className="p-2 text-xs text-[var(--text-secondary)]">未找到字体</p>}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  </Popover.Root>
}

function GenerationSettings({ model, setModel, resolution, setResolution, quality, setQuality, ratio, setRatio, customSize, setCustomSize, imageSize, count, setCount, advancedOpen, setAdvancedOpen, prompt }) {
  return <WorkbenchModule title="生成设置">
    <button type="button" onClick={() => setAdvancedOpen((value) => !value)} className="flex h-9 w-full items-center justify-between rounded-md px-2 text-xs font-bold" style={{ background: "var(--gray-50)", color: "var(--text-body)" }}><span className="inline-flex items-center gap-2"><PencilLine size={14} />高级提示词</span>{advancedOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
    {advancedOpen && <textarea value={prompt} readOnly rows={6} className="mt-2 w-full resize-none rounded-md border p-2.5 text-[11px] leading-relaxed" style={{ borderColor: "var(--border-base)", color: "var(--text-secondary)", background: "var(--gray-50)" }} />}
    <div className="mt-2 grid grid-cols-2 gap-2">
      <WorkbenchModelSelect value={model} onChange={setModel} options={textEditModels} />
      <WorkbenchParameterSelect
        summary={`${resolution} · ${imageSize} · ${quality} · ${count} 张`}
        sections={[
          { key: "resolution", label: "清晰度", value: resolution, options: ["1K", "2K", "4K"], onChange: setResolution },
          { key: "quality", label: "画质", value: quality, options: ["标准画质", "高画质"], onChange: setQuality },
          { key: "ratio", label: "图片尺寸", value: ratio, options: ["智能比例", "1:1", "3:2", "2:3", "16:9", "4:3", "3:4", "9:16"], onChange: setRatio, visual: "ratio", dimensions: { size: customSize, onChange: setCustomSize } },
          { key: "count", label: "图片张数", value: count, options: ["1", "2", "3", "4", "5", "6", "7", "8", "9"], onChange: setCount },
        ]}
      />
    </div>
  </WorkbenchModule>
}

function ResultStrip({ result, status, onPreview, onDownload }) {
  const statusText = { idle: "等待开始改字", processing: "正在处理文字", completed: "改字完成", failed: "出图失败，请重试" }[status]
  return <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--border-light)] bg-[var(--white)] px-4 py-3">
    <div className="flex items-center gap-2">
      {result
        ? <SafeImage src={result.src} alt="改字结果" className="h-11 w-11 rounded-md object-contain" />
        : <span className="grid h-11 w-11 place-items-center rounded-md bg-[var(--gray-100)] text-[var(--text-secondary)]">{status === "processing" ? <LoaderCircle className="animate-spin" size={18} /> : <ImageIcon size={18} />}</span>}
      <div>
        <strong className="block text-xs text-[var(--text-title)]">改字结果</strong>
        <span role="status" className="block text-[11px]" style={{ color: status === "failed" ? "var(--danger)" : "var(--text-secondary)" }}>{statusText}</span>
      </div>
    </div>
    {result && <div className="flex flex-wrap gap-2">
      <WorkbenchButton variant="ghost" onClick={onPreview}><Eye size={15} />{status === "completed" ? "对比原图" : "查看上次结果"}</WorkbenchButton>
      <WorkbenchButton variant="ghost" onClick={onDownload}><Download size={15} />下载结果</WorkbenchButton>
    </div>}
  </div>
}

function Field({ label, hint, children }) {
  return <label className="block"><span className="mb-1.5 flex items-center justify-between gap-2 text-xs font-bold" style={{ color: "var(--text-title)" }}>{label}{hint && <em className="not-italic font-normal" style={{ color: "var(--text-secondary)" }}>{hint}</em>}</span>{children}</label>
}
