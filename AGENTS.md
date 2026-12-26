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

## 웹 배포

웹 화면이나 빌드에 포함되는 자료(예: `data/samples.json`)를 변경하면 아래 순서로 진행한다. 사용자가 배포 보류를 요청하면 그 지시를 우선한다.

1. `client/web`에서 `npm test`와 `npm run build`를 실행한다.
2. 검증한 변경을 GitHub에 푸시하고 원격 반영을 확인한다.
3. ChatGPT Sites에서 소유자의 기존 비공개 사이트 **Hanja Studio**(slug `hanja-studio`)를 확인하고 같은 사이트에 `client/web/dist` 정적 빌드를 배포한다. 소유자 전용 접근 권한을 유지한다.
4. 배포 성공 상태와 URL을 확인한다. 사이트에 접근할 수 없거나 배포가 실패하면 GitHub 반영 여부와 별개로 보고한다.

GitHub 푸시와 Sites 배포는 별도 작업이다. 배포용 인증 정보는 저장소에 기록하지 않는다.
