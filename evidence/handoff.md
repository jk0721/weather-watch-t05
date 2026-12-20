\# T05 AI A → AI B 인수인계



\## 1. 목표

Weather Watch 실제 일별 기록 CSV 다운로드 기능 완성.



\## 2. 현재 상태

\- 저장소: https://github.com/jk0721/weather-watch-t05

\- 소스 버전(V1): 0204aca5fcb81fe560c55886546da64d65046367

\- 버전 기록: AI A 종료 이후 저장소 복구 과정에서 생성한 커밋

\- 수정 파일: index.html, js/app.js

\- 신규 파일: js/csv-export.js

\- CSV 버튼, 실제 기록 조회, 날짜 정렬, 8개 헤더, 파일 다운로드 구현 완료.



\## 3. 실행 명령

\- VS Code Live Server 실행 (포트 5505)

\- http://127.0.0.1:5505/index.html 접속

\- F12 Console에서 다음 명령 실행:



```javascript

var test = await import("./tests/test-data.js");

await test.loadTestCase("T05-01");

```



F5 새로고침 후 CSV 다운로드 및 검사.

상세 검사 방법은 tests/README.md 참고.



\## 4. 통과 검사

\- PASS: T05-01, 02, 04, 05, 06, 09, 10

\- FAIL: T05-03, 07, 08

\- 통과율: 70%

\- 상세 결과: evidence/ai-a-results.md



\## 5. 남은 문제

\- 빈 기록에서도 CSV가 다운로드됨.

\- UTF-8 BOM 미적용.

\- 전일 대비 변화량이 빈 값으로 출력됨.



\## 6. 다음 작업

js/csv-export.js의 TODO 3개를 해결한다.

빈 기록 처리, UTF-8 BOM, 전일 대비 변화량을 구현한 후 고정 검사 10개를 다시 수행한다.



\## 7. 변경 금지 범위

\- evidence/fixed-tests.md 및 tests/ 원본

\- 기존 API 및 IndexedDB 저장 구조

\- 일별 중복 방지 및 장애 대응 기능

\- 기존 JSON 다운로드 기능

\- 공식 fixtures 및 data/daily-records.json

\- 제출용 공개 기록 조회 기능

\- 고정 검사 입력값, 기대 결과 및 판정 기준

