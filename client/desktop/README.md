# Hanja Studio · PyQt6

저장소 루트에서 Python 3.12 가상환경을 활성화하고 실행한다. 한글·한자 글꼴이 필요하다. Linux에서는 Noto CJK를 권장한다.

```sh
python -m pip install -r client/desktop/requirements.txt
python -m client.desktop.main
```

## 사용 방법

- **한자 쓰기**에서 훈음을 보고 마우스 또는 펜으로 쓴다. 한 획 취소(Ctrl+Z), 지우기, 정답 확인(Enter), 다음 한자를 사용할 수 있다. 정답은 제출한 뒤에만 나타난다. 인식 모델이 없어 자동 채점은 보류한다.
- **훈음 퀴즈**에서 보기 네 개 중 하나를 고른다. 점수는 실행 중에만 유지된다.
- **학습 자료**에서 분류, 한자, 뜻, 음을 검색한다. 단일 한자를 선택하고 쓰기 연습으로 이동할 수 있다. 웹과 공유하는 [예시 114개](../../data/samples.json)는 공식 배정표가 아니다. 한자 90개를 쓰기와 퀴즈에서 사용한다.

## 연결 방식

기본 모드는 백그라운드 작업에서 로컬 Python 함수를 호출한다. 서버를 자동 실행하거나 원본 필기를 저장하지 않는다. HTTP 연동 테스트를 할 때만 아래 명령으로 별도 터미널에서 서버를 실행한다.

```sh
python -m pip install -r core/server/requirements.txt
python -m uvicorn core.server.app:app --host 127.0.0.1 --port 8765
```

다른 터미널에서 같은 환경으로 `python -m client.desktop.main --api`를 실행한다. 연결 실패 시 입력을 유지하며 재시도할 수 있다. 종료 시 서버는 직접 Ctrl+C로 중단한다. 두 경로 모두 [진단 규격 v1](../../docs/INTERFACE.md)을 사용한다.

위 두 requirements를 설치한 뒤 `python -m unittest discover -s tests`로 서버 및 Qt 오프스크린 테스트를 실행한다. 실물 펜의 압력과 기울기는 수집하지 않는다.
