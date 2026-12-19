/*
 * x-spreadsheet
 * Copyright (c) 2017 myliang
 * https://github.com/myliang/x-spreadsheet
 *
 * Licensed under the MIT License.
 * Portions of this file were adapted for @ocean-office-viewer/core.
 */

/**
 * 换行与裁剪规则，对齐 Excel：
 * - 西文按单词断行，不会把单词从中间切开（单词本身比整列还宽时才硬断）；
 * - 中日韩字符可逐字断行；
 * - 不换行的文本按可用宽度裁剪，不加省略号（Excel 也不加）。
 */

/** 空白、西文词（含常见词内符号）、其余单字符 */
const TOKEN_RE = /[ \t\u3000]+|[A-Za-z0-9_'".,:;!?()[\]{}/@#$%&+=*<>|\\-]+|[\s\S]/g;
const SPACE_RE = /^[ \t\u3000]+$/;

function tokenize(text) {
  return text.match(TOKEN_RE) || [];
}

/**
 * 按宽度换行
 * @param {string} text 原始文本
 * @param {number} maxWidth 可用宽度（与 measure 同一单位）
 * @param {(text: string) => number} measure 文本宽度测量
 * @returns {string[]} 换行后的每一行
 */
export function wrapTextByWidth(text, maxWidth, measure) {
  const limit = Math.max(1, maxWidth);
  const lines = [];
  const paragraphs = String(text ?? '').split('\n');
  for (const paragraph of paragraphs) {
    let line = '';
    let lineWidth = 0;
    const tokens = tokenize(paragraph);
    for (const token of tokens) {
      if (SPACE_RE.test(token)) {
        if (!line) continue;
        const spaceWidth = measure(token);
        if (lineWidth + spaceWidth > limit) {
          lines.push(line);
          line = '';
          lineWidth = 0;
          continue;
        }
        line += token;
        lineWidth += spaceWidth;
        continue;
      }
      const tokenWidth = measure(token);
      if (lineWidth + tokenWidth <= limit) {
        line += token;
        lineWidth += tokenWidth;
        continue;
      }
      if (line) {
        lines.push(line);
        line = '';
        lineWidth = 0;
      }
      if (tokenWidth <= limit) {
        line = token;
        lineWidth = tokenWidth;
        continue;
      }
      // 单个词比整列还宽：按字符硬断
      let rest = token;
      while (rest.length > 0) {
        let chunk = '';
        let chunkWidth = 0;
        for (const ch of rest) {
          const charWidth = measure(ch);
          if (chunk && chunkWidth + charWidth > limit) break;
          chunk += ch;
          chunkWidth += charWidth;
        }
        if (!chunk) {
          chunk = rest[0];
          chunkWidth = measure(chunk);
        }
        lines.push(chunk);
        rest = rest.slice(chunk.length);
      }
    }
    lines.push(line);
  }
  return lines.length ? lines : [''];
}

/**
 * 按宽度裁剪文本，不加省略号
 * @param {string} text 原始文本
 * @param {number} maxWidth 可用宽度（与 measure 同一单位）
 * @param {(text: string) => number} measure 文本宽度测量
 * @returns {string} 裁剪后的文本
 */
export function clipTextByWidth(text, maxWidth, measure) {
  const limit = Math.max(1, maxWidth);
  const source = String(text ?? '');
  if (measure(source) <= limit) return source;
  let result = '';
  let width = 0;
  for (const ch of source) {
    const charWidth = measure(ch);
    if (width + charWidth > limit) break;
    result += ch;
    width += charWidth;
  }
  return result;
}

export default { wrapTextByWidth, clipTextByWidth };
