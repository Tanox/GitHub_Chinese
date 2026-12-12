/**
 * 清洗结果预览表
 * @file src/components/PreviewTable.tsx
 * @version 1.13.28
 */
import React from 'react';
import type { TermEntry, TermStatus } from '@/hooks/useCollector';

interface PreviewTableProps {
  terms: TermEntry[];
}

/** 词条状态的中文展示文案 */
const STATUS_LABELS: Record<TermStatus, string> = {
  untranslated: '待翻译',
  translated: '已翻译',
};

export default function PreviewTable({ terms }: PreviewTableProps) {
  // 空状态：保留卡片骨架并给出下一步指引，避免用户误以为表格渲染失败（同时保留空词数徽标）
  if (terms.length === 0) {
    return (
      <section id='preview-container' className='card' aria-labelledby='preview-empty-title'>
        <div className='card-head'>
          <h2 className='card-title' id='preview-empty-title'>
            清洗结果预览
          </h2>
          <span id='term-count' className='term-badge'>
            0 词条
          </span>
        </div>
        <p className='card-desc' id='preview-empty-hint'>
          暂无清洗结果。请先在「数据中心」粘贴探针文本或批量
          URL，再点击「开始智能清洗分析」，词条会实时显示在这里。
        </p>
      </section>
    );
  }

  return (
    <section id='preview-container' className='card' aria-labelledby='preview-title'>
      <div className='card-head'>
        <h2 className='card-title' id='preview-title'>
          清洗结果预览
        </h2>
        <span id='term-count' className='term-badge'>
          {terms.length} 词条
        </span>
      </div>
      <div className='preview'>
        <div className='preview-scroll scroll'>
          <table className='terms'>
            <caption className='sr-only'>清洗结果词条列表（序号 / 词条 / 状态）</caption>
            <thead>
              <tr>
                <th>序号</th>
                <th>采集词条</th>
                <th className='right'>状态</th>
              </tr>
            </thead>
            <tbody id='preview-body'>
              {terms.map((term, i) => (
                <tr key={`${term.text}-${i}`} id={`preview-row-${i + 1}`} className='term-row'>
                  <td className='term-index'>{i + 1}</td>
                  <td className='term-text'>{term.text}</td>
                  <td className='right'>
                    <span className={`badge ${term.status}`}>{STATUS_LABELS[term.status]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
