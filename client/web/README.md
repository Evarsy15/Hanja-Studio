# Hanja Studio 웹 시안

Node.js 22.12 이상과 npm을 설치한 뒤 이 디렉터리에서 실행한다. 첫 설치에는 인터넷 연결이 필요하다.

```sh
npm ci
npm test
npm run build
```

Electron의 기본 샌드박스를 지원하는 데스크톱 환경에서 실행한다. 브라우저에서 `dist/index.html`을 연다. 기존 Electron 시안은 `npm start`로 실행한다. 빌드 결과에는 화면, 예시 자료와 Lucide 아이콘이 포함된다. 외부 서버가 필요 없다. 브라우저와 Electron은 저장 공간을 공유하지 않는다. HTML을 옮기거나 브라우저 데이터를 지우면 이전 기록을 읽지 못할 수 있다.

## 화면 수정

- app.js에서 메뉴, 학습 세션과 결과 처리를 바꾼다. style.css는 공통 색상과 배치를, landscape.js는 홈의 산수화를 그린다.
- 연습용 카드는 `data/samples.json`에서 데스크톱과 공유한다. data.js는 가져오기 검사를 담당한다. 설정에서 JSON 배열을 추가한다. 예시는 공식 급수 배정표가 아니다. 전신의 hanja, sound, meaning 및 opposite 배열을 지원한다. grade는 저장하지 않는다. 반대어 파일은 전신 예시가 비어 있어 다글자 반대 쌍으로 가정했다.
- pen.js가 필기 좌표를 [진단 계약](../../docs/INTERFACE.md)에 맞춘다. 기본값은 직접 비교다. 개발용 연결 지점은 비동기 함수 `window.hanjaCore.diagnose(request)`다. 실제 Python 연결과 응답 스키마 검증은 구현 전이다. 원본 필기는 기록하지 않는다.
- 단일 한자 필기와 퀴즈는 10문제 단위다. 사전의 검색 결과, 북마크, 복습 노트는 목록 암기로 연습한다. 학습 기록에서 추첨한 한자를 다시 볼 수 있다.
