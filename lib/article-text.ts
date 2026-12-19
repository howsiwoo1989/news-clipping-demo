// Remove publisher bylines while keeping names mentioned in reporting intact.
export function withoutByline(value:string):string {
 return value.split('\n').map(line=>line
  .replace(/[\[(【][^\]\)】\n]{0,100}(?:기자|특파원|편집장)[^\]\)】\n]{0,60}[\])】]\s*[=：:]?\s*/g, '')
  .replace(/^\s*[\[(][^\]\)\n]{0,60}[=｜|]\s*[가-힣]{2,5}\s*(?:기자|특파원)[\])]\s*[=:：]?\s*/, '')
  .replace(/^\s*(?:[가-힣A-Za-z·]+\s*[=｜|]\s*)?[가-힣]{2,5}\s*(?:객원기자|기자|특파원|편집장)\s*[=：:]\s*/, '')
  .replace(/[\w.+-]+\s*[@＠]\s*[\w.-]+\.[A-Za-z]{2,}/g, '')
  .replace(/(?:[가-힣]{2,5}|[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\s*(?:수석\s*|선임\s*|객원\s*|인턴\s*|논설\s*)?(?:기자|특파원|편집장)(?:\s*[,·ㆍ/]\s*[가-힣]{2,5}\s*(?:기자|특파원)?)*/g, '')
  .replace(/^\s*(?:[가-힣A-Za-z·]+\s*[=｜|]\s*)+[=：:]?\s*/, '')
  .replace(/^\s*[=：:｜|/]+\s*|\s*[=：:｜|/]+\s*$/g, '')
  .trim()).filter(Boolean).join('\n');
}
