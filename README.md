# InsightClip

[Live Demo](https://news-clipping-demo.vercel.app) · [제품 기획서: docs/PRD.md](docs/PRD.md)

![InsightClip BRIEFING STUDIO](docs/images/briefing-studio.png)

반복적인 산업 뉴스 정리와 문서 편집을 줄이는 뉴스 클리핑 포트폴리오 데모입니다. 로그인이나 수집 대기 없이 가상 기사 4건으로 선택 → 편집 → A4 미리보기 → PDF 저장을 체험할 수 있습니다.

## 해결하려는 문제

비개발자가 매일 기사 검색, 중복 확인, 본문 복사, 문서 양식 맞추기에 쓰는 60분 이상의 반복 업무를 10분 이내로 줄이는 것이 목표입니다. 기사 선택, 순서 변경, 제목·부제·본문 편집과 발행일 설정을 한 화면에 모았습니다. 이 수치는 문제 정의 및 목표치(실측 아님)이며 공개 데모의 측정 성과를 뜻하지 않습니다.

## 핵심 기술 결정

- Next.js App Router, React, TypeScript, Tailwind CSS로 편집기와 문서 미리보기를 구성했습니다.
- BRIEFING STUDIO는 좌측 편집 패널과 우측 A4 미리보기의 2단 화면입니다. 화면 폭 850px 이하에서는 편집/미리보기 탭으로 전환합니다. 상단 툴바에서 발행일 설정과 인쇄/PDF 출력을 실행합니다.
- 브라우저의 `window.print()`를 사용하며 미리보기와 인쇄가 같은 문서 HTML과 CSS를 공유합니다. PDF 저장은 사용자가 브라우저 인쇄 창에서 선택합니다.
- A4 규격, 여백, 테두리, 맑은 고딕·돋움 및 영문 Times New Roman 폰트 규칙을 유지합니다. 긴 기사는 실제 렌더링 높이를 측정해 문단과 페이지를 나눕니다.
- 기사 텍스트는 HTML 이스케이프 처리하고 편집 내용은 브라우저 localStorage에 저장합니다.
- `/api/collect`는 가상 매체·키워드 필터링만 수행합니다. 기존 `live` 요청도 샘플로 처리하며 외부 매체로 요청하지 않습니다. `lib/server`의 추출 모듈은 과거 기술 구현을 설명하는 비연결 코드이며 공개 API에서 호출하지 않습니다.

## 실행 방법

Node.js 24.x를 설치한 뒤 프로젝트 루트에서 실행합니다.

```sh
npm ci
npx playwright install chromium
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다. 기본 기사 4건을 편집하거나, 관심 키워드와 가상 매체를 고른 뒤 **데모 프리셋 불러오기**를 누릅니다. 이 버튼은 기존 편집 내용을 샘플로 교체합니다.

**PDF 저장**을 누르면 브라우저 인쇄 창이 열립니다. 대상을 **PDF로 저장**, 용지를 **A4**, 배율을 **100%**로 설정하고 머리글·바닥글을 해제합니다. Windows에 맑은 고딕·돋움·Times New Roman이 설치된 환경이 기준입니다. 다른 운영체제에서는 대체 글꼴에 따라 줄바꿈이 달라질 수 있습니다.

## 검증 및 배포

```sh
npm run check
npm test
npm run build
npm start
```

`npm test`는 별도 로컬 테스트 서버를 시작하고 종료합니다. 초기 샘플, 편집, 필터, 재접속 복원, 긴 본문 분할, A4 PDF와 인쇄 호출을 검사합니다. 검증용 PDF·스크린샷은 테스트별로 `test-results/` 또는 운영체제 임시 디렉터리에 생성되며 저장소에 포함하지 않습니다. 배포 방법은 [DEPLOYMENT.md](DEPLOYMENT.md)를 참고하세요.
