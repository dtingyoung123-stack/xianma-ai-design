import test from "node:test"
import assert from "node:assert/strict"
import { getTextEdit } from "../src/app/image-tools/text-edit/text-edit-preview.mjs"

const layer = { sourceText: "主文案", replacement: "新文案" }

test("仅切换加粗可提交，关闭样式修改忽略字重", () => {
  const original = { ...layer, editContent: false, editStyle: true }
  for (const bold of [true, false]) {
    const edit = getTextEdit({ ...original, bold })
    assert.equal(edit.styleChanged, true)
    assert.equal(edit.bold, bold)
    assert.equal(edit.text, "主文案")
  }
  const disabled = getTextEdit({ ...original, editStyle: false, bold: true })
  assert.equal(disabled.styleChanged, false)
  assert.equal(disabled.bold, undefined)
})

test("既有文字层默认只替换内容", () => {
  const edit = getTextEdit({ ...layer, font: "arial", color: "#bad" })
  assert.equal(edit.text, "新文案")
  assert.equal(edit.textChanged, true)
  assert.equal(edit.styleChanged, false)
  assert.equal(edit.error, "")
})

test("关闭内容修改时保留原文，单独设置字号默认沿用原字体与字色", () => {
  const edit = getTextEdit({ ...layer, editContent: false, editStyle: true, fontSize: "36" })
  assert.equal(edit.text, "主文案")
  assert.equal(edit.textChanged, false)
  assert.equal(edit.styleChanged, true)
  assert.equal(edit.size, "36")
  assert.equal(edit.font, undefined)
  assert.equal(edit.color, "")
})

test("同时修改内容和样式时保留两组有效设置", () => {
  const edit = getTextEdit({ ...layer, editStyle: true, font: "arial", color: "#aa22bb" })
  assert.equal(edit.text, "新文案")
  assert.equal(edit.font.label, "Arial")
  assert.equal(edit.color, "#AA22BB")
  assert.equal(edit.error, "")
})

test("相同文案和空样式不构成修改，非法设置返回校验提示", () => {
  const unchanged = getTextEdit({ ...layer, replacement: " 主文案 ", editStyle: true })
  assert.equal(unchanged.textChanged, false)
  assert.equal(unchanged.styleChanged, false)
  assert.match(getTextEdit({ ...layer, editStyle: true, color: "#abc" }).error, /6 位色号/)
  assert.match(getTextEdit({ ...layer, editStyle: true, fontSize: "0" }).error, /整数字号/)
  assert.match(getTextEdit({ sourceText: "", replacement: "", editStyle: true, fontSize: "24" }).error, /原文字/)
})
