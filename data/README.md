# 한자 학습 DB

저장소 루트에서 Python 3.10 이상으로 실행한다. 웹 테스트와 빌드도 같은 생성기를 실행한다.

```sh
git submodule update --init data/hanja_dataset
python3 data/build.py
```

생성기는 서브모듈의 CSV를 우선 읽는다. 서브모듈을 초기화하지 않은 경우 고정 버전의 CSV를 내려받는다. 학교 구분 자료도 처음 한 번 내려받는다. 두 파일의 SHA-256 체크섬을 검증하며 캐시와 출력은 Git에서 제외한다.

- `generated/hanja.sqlite3`의 `hanja` 테이블에는 5,978자의 정규화된 글자, 원문 자형, 대표 훈음, 어문회 급수, 학교 구분, 부수, 획수와 전체 훈음 쌍(JSON)이 있다. 학교 구분이 없는 한자는 school 값이 NULL이다.
- 웹은 `generated/cards.json`에 담긴 대표 훈음과 과정 정보를 사용한다. 기존 학습 기록과 연결하기 위해 samples.json의 한자 ID를 유지하고 나머지 24개 어휘 카드도 포함한다.

## 출처

- [Hanja의 서브모듈](https://github.com/Evarsy15/Hanja/tree/4aa10ab3ee44cf7dd413d7298ede27e3a6ca2a6f)과 같은 [한국어문회 급수 데이터](https://github.com/rycont/hanja-grade-dataset/tree/91a1f49c7f05492f76ce817096b3fb500830f7b9)를 사용한다. 원본 README는 데이터 저작권자를 한국어문회로 명시한다. 특급Ⅱ와 특급은 README 표와 CSV 건수가 뒤바뀌어 있어 CSV의 level을 따른다.
- [교육용 한자 자료](https://github.com/hanja1800/hanja1800.github.io/tree/0a6e5134da1079a9679777d56947a266877f9a3b)의 hanja와 edu_level만 사용한다. 중복을 제거하고 奬·姊·絕을 獎·姉·絶에 대응시켰다. Unicode 17 Unihan의 kKoreanEducationHanja와 비교한 결과 晚·𮕩을 晩·衰로 대응시키면 1,800자가 일치한다. 학교별 분류는 이 커뮤니티 자료 기준이다.

생성한 DB와 웹 번들은 개인 학습용이다. 공개 재배포 전에는 원자료의 이용 조건을 확인한다.
