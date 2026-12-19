let activeCleanup:(()=>void)|undefined;

/** Print the same locally paginated document as the preview, without app controls. */
export async function printClipping(html:string,date:string):Promise<void>{
 activeCleanup?.();
 const frame=document.createElement('iframe');
 frame.className='print-document-frame print:hidden';
 frame.title='클리핑 인쇄 문서';
 frame.setAttribute('aria-hidden','true');
 frame.tabIndex=-1;
 // Generated HTML escapes all article content. This frame needs same-origin
 // access and modal permission so the parent can invoke the browser print UI.
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-modals');
 const previousTitle=document.title;
 let poll:ReturnType<typeof setInterval>|undefined;
 let timeout:ReturnType<typeof setTimeout>|undefined;
 const cleanup=()=>{
  clearInterval(poll);clearTimeout(timeout);
  document.title=previousTitle;
  frame.remove();
  if(activeCleanup===cleanup)activeCleanup=undefined;
 };
 activeCleanup=cleanup;
 try{
  await new Promise<void>((resolve,reject)=>{
   frame.onload=()=>{
    poll=setInterval(()=>{
     if((frame.contentWindow as (Window & {__ready?:boolean})|null)?.__ready){clearInterval(poll);clearTimeout(timeout);resolve()}
    },50);
   };
   timeout=setTimeout(()=>reject(new Error('인쇄 문서 준비 시간이 초과되었습니다. 다시 시도해 주세요.')),15000);
   frame.srcdoc=html;
   document.body.append(frame);
  });
  const target=frame.contentWindow;
  if(!target)throw new Error('인쇄 문서를 열지 못했습니다.');
  const filename=`News Clipping_${date.replaceAll('-','')}`;
  document.title=filename;
  target.document.title=filename;
  target.addEventListener('afterprint',()=>{setTimeout(cleanup,0)},{once:true});
  target.focus();
  target.print();
 }catch(error){cleanup();throw error}
}
