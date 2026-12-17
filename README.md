
# Weather Watch

## 1. 프로젝트 소개

ALEPH T04 - 오늘의 진짜 정보판: 데이터가 안 올 때

Open-Meteo 공개 API를 활용하여 서울의 현재 기온을
조회하고 일별 기록을 관리하는 모니터링 대시보드입니다.

외부 데이터 조회에 실패하더라도 마지막 정상값을 유지하며,
오류 유형과 데이터 상태를 확인할 수 있도록 구현했습니다.

## 2. 주요 기능

- 서울 현재 기온 조회
- 데이터 출처 및 출처 시각 표시
- 실제 조회 시각 및 기준 시간대 표시
- IndexedDB 기반 일별 기록 저장
- 동일 날짜 중복 기록 방지
- 전일 대비 기온 변화량 계산
- 장애 발생 시 마지막 정상값 유지
- 오류 유형 및 stale 상태 표시
- 재시도 및 정상 상태 회복
- 실제 저장 기록 JSON 내보내기
- 제출용 실제 기록 공개
- 공식 합성 fixture 기반 장애 테스트

## 3. 사용 기술

- HTML5
- CSS3
- JavaScript (ES Modules)
- Fetch API
- IndexedDB
- JSON
- Open-Meteo API
- GitHub Pages (배포 예정)

## 4. 데이터 출처

- 출처: Open-Meteo
- 조회 대상: 서울 현재 기온
- 단위: °C
- 기준 시간대: Asia/Seoul
- API Key: 사용하지 않음

API URL:

https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m&timezone=Asia%2FSeoul

Open-Meteo의 현재 기온은 기상 모델 기반 데이터입니다.

## 5. 실행 방법

1. 프로젝트를 다운로드합니다.
2. VS Code의 Live Server로 index.html을 실행합니다.
3. 실제 데이터 조회 버튼을 클릭합니다.

## 6. 장애 대응

| 장애 유형 | 오류 코드 |
|---|---|
| 응답 지연 | timeout |
| 접근 거부 | auth |
| 호출 제한 | rate_limit |
| 오프라인 | offline |
| 응답 형식 변경 | schema_error |

장애 발생 시 마지막 정상값과 기존 일별 기록을 유지하며
데이터 상태를 stale로 표시합니다.

정상 응답이 들어오면 fresh 상태로 회복합니다.

## 7. 합성 데이터 테스트 방법

1. 테스트 초기화 버튼을 클릭합니다.
2. D1-A (100), D1-B (105)를 순서대로 실행합니다.
3. 장애 유형별 테스트 버튼을 클릭합니다.
4. 마지막 정상값 105 pt와 stale 상태를 확인합니다.
5. 다시 시도 / 회복 버튼을 클릭합니다.
6. 120 pt, fresh, 기록 2건을 확인합니다.

각 장애 유형은 초기화 후 독립적으로 검증합니다.

## 8. 일별 기록 관리

기록 날짜는 실제 조회 시각을 Asia/Seoul 기준으로
변환하여 결정합니다.

동일 날짜에 조회하면 기존 기록을 갱신하고,
다음 날짜에 조회하면 새로운 기록을 추가합니다.

실제 데이터와 합성 테스트 데이터는 별도로 저장합니다.

## 9. 제출용 실제 기록

data/daily-records.json 파일에는 실제 API에서
수집하고 저장한 기록을 내보내어 보관합니다.

방문자는 별도의 로그인 없이 제출용 실제 기록을
확인할 수 있습니다.

실제 기록과 합성 테스트 기록은 혼합하지 않습니다.

## 10. 프로젝트 구조

    weather-watch/
    ├── index.html
    ├── README.md
    ├── css/
    │   └── style.css
    ├── js/
    │   ├── api.js
    │   ├── app.js
    │   ├── monitor.js
    │   ├── public-records.js
    │   ├── replay-adapter.js
    │   ├── storage.js
    │   ├── utils.js
    │   └── validator.js
    ├── data/
    │   └── daily-records.json
    └── fixtures/
        └── aleph-t04/
            └── t04-real-information-board-public-v1/

## 11. 공식 테스트 자료

ALEPH T04 공개 합성 fixture, 원본 그대로

- Package ID: aleph-t04-real-information-board-public-contract-v2
- Contract Version: 2.0.0
- Fixture Contract Version: 1.1.0

공식 fixture 및 스키마 파일은 수정하지 않고 사용했습니다.

asset-manifest.json 기준 SHA-256 무결성 검증 결과:

- 전체 검증 대상: 17개
- PASS: 17개
- FAIL: 0개
- MISSING: 0개

## 12. 보안 및 개인정보 보호

- 비밀키가 필요 없는 공개 API 사용
- 브라우저 코드에 API Key 및 인증 토큰 미포함
- 개인 위치정보 대신 서울 기준 고정 좌표 사용
- 장애 재현 시 공식 합성 테스트 데이터 사용
