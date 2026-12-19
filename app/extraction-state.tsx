'use client';
import type { Article } from '@/lib/data';
import { ArrowUpRight, Check, ClipboardPaste, CircleAlert } from 'lucide-react';

export function ExtractionState({article,onPaste}:{article:Article;onPaste:()=>void}){
 if(article.sample)return null;
 if(article.extractionStatus==='ok')return <div className="extraction-state ok"><Check size={14}/><span>본문 추출 완료</span><span className="body-length">{article.body.length.toLocaleString()}자</span></div>;
 if(article.extractionStatus==='manual')return <div className="extraction-state manual"><Check size={14}/>직접 입력한 본문 · 미리보기 반영됨</div>;
 const failed=article.extractionStatus==='failed';
 return <div className="extraction-fallback"><div className="extraction-state failed"><CircleAlert size={14}/><strong>{failed?'본문 추출 실패':'이전 수집 기사 · 본문 확인 필요'}</strong></div><p>{article.extractionError||'원문을 열어 본문을 확인한 뒤 붙여넣어 주세요.'}</p><div className="fallback-actions">{article.url&&<a href={article.url} target="_blank" rel="noreferrer">원문 열기<ArrowUpRight size={14}/></a>}<button onClick={onPaste}><ClipboardPaste size={14}/>본문 붙여넣기</button></div></div>;
}
