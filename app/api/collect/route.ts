import { mockArticles, sources } from '@/lib/data';
import { filterByKeywords } from '@/lib/matching';

export const runtime='nodejs';


function validDate(value:unknown):value is string {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+'T00:00:00Z');return Number.isFinite(+date)&&date.toISOString().slice(0,10)===value;
}
export async function POST(req:Request){
 try{
  const input=await req.json();if(!input||typeof input!=='object'||Array.isArray(input))return Response.json({error:'요청 형식을 확인해 주세요.'},{status:400});const {start,end,mode}=input;
  if(!validDate(start)||!validDate(end)||start>end)return Response.json({error:'올바른 수집 기간을 입력해 주세요.'},{status:400});
  if(!['mock','live'].includes(mode))return Response.json({error:'수집 모드를 확인해 주세요.'},{status:400});
  const chosen=sources.filter(([name])=>Array.isArray(input.sources)&&input.sources.includes(name));
  const terms:string[]=Array.isArray(input.keywords)?Array.from(new Set<string>(input.keywords.filter((s:unknown):s is string=>typeof s==='string'&&s.trim().length>0&&s.length<=80).map((s:string)=>s.trim()))):[];
  if(terms.length>40)return Response.json({error:'관심 키워드는 최대 40개까지 선택할 수 있습니다.'},{status:400});
  if(!chosen.length||!terms.length)return Response.json({error:'매체와 키워드를 하나 이상 선택해 주세요.'},{status:400});
  // Legacy live requests also use local samples; no external collection is reachable.
  const articles=filterByKeywords(mockArticles(end).filter(a=>chosen.some(([s])=>s===a.source)),terms);
  return Response.json({mode:'mock',articles,appliedKeywords:terms,statuses:chosen.map(([source])=>({source,status:'sample',count:articles.filter(a=>a.source===source).length})),collectedAt:new Date().toISOString()});
 }catch(e){console.error('Collection failed',e);return Response.json({error:'수집 요청을 처리하지 못했습니다.'},{status:400})}
}
