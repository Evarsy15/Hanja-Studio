# Hanja Studio 프로젝트 규칙

## 커밋 메시지

커밋 제목의 맨 앞에 작업 영역을 나타내는 헤더를 적고 한 칸 띄운 뒤 변경 내용을 영어로 쓴다. 제목 전체는 영어로 작성한다. 한국어 설명이 필요하면 제목 아래 한 줄을 비우고 본문에만 적는다. 관련 문서와 테스트도 해당 영역의 헤더를 사용한다.

- `[Frontend]` 데스크톱·모바일 화면, 필기 입력, 사용자 상호작용 등 클라이언트 작업
- `[Core]` IDS, 자형 인식, 오류 진단, 모델, 서버 등 코어 작업

두 영역의 독립적인 변경은 커밋을 나눈다. 공통 문서처럼 나누기 어려운 변경은 두 헤더를 함께 쓸 수 있다.

### 예시

- `[Frontend] Add single-stroke undo to the writing canvas`
- `[Core] Validate IDS decomposition results`
- `[Frontend] [Core] Update the diagnosis response specification`

## 커밋과 푸시

사용자가 별도로 보류를 요청하지 않는 한, 작업을 검증하고 커밋한 뒤 같은 작업에서 현재 브랜치를 origin에 푸시한다. 원격 브랜치에 커밋이 반영됐는지 확인한다.
