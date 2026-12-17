\# T05 공통 검사 실행 가이드



\## 1. 검사 목적



AI A와 AI B가 동일한 환경, 입력 데이터 및 판정 기준으로 CSV 다운로드 기능을 검사한다.



\## 2. 실행 환경



\- 브라우저: Chrome

\- 개발 환경: VS Code 및 Live Server

\- 테스트 전용 주소: http://127.0.0.1:5505/index.html

\- Live Server 포트: 5505

\- 고정 검사 기준: evidence/fixed-tests.md

\- 테스트 데이터 스크립트: tests/test-data.js



\## 3. 검사 환경 실행



1\. VS Code에서 프로젝트 폴더를 연다.

2\. Live Server 포트를 5505로 설정한다.

3\. index.html을 Open with Live Server로 실행한다.

4\. 브라우저에서 F12를 눌러 Console을 실행한다.

5\. location.origin을 입력하여 테스트 전용 주소를 확인한다.



기존 실제 기록이 저장된 환경에서는 테스트 데이터 초기화를 실행하지 않는다.



\## 4. 검사 데이터 입력



콘솔에서 다음 명령어를 실행한다.



```javascript

var test = await import("./tests/test-data.js");

await test.loadTestCase("T05-01");

```



검사 ID를 T05-01부터 T05-10까지 변경하여 각각 실행한다.



데이터 입력 후 F5를 눌러 화면을 갱신한다.



실제 데이터 조회 버튼은 누르지 않는다. 외부 API를 조회하면 고정 테스트 데이터가 변경될 수 있다.



\## 5. 검사 수행



1\. 지정된 검사 데이터를 입력한다.

2\. 화면을 새로고침한다.

3\. CSV 다운로드 기능을 실행한다.

4\. 다운로드 파일과 화면을 고정 검사 기준에 따라 확인한다.

5\. PASS 또는 FAIL 및 실패 원인을 기록한다.



CSV 기능이 없거나 실행되지 않으면 해당 검사를 FAIL로 기록한다.



각 검사 전에 이전 다운로드 파일을 별도 보관하거나 삭제하여 새 파일과 혼동하지 않도록 한다.



\## 6. 검사별 입력값



| 검사 ID | 입력 데이터 |

|---|---|

| T05-01 | 4.7°C, 기록 1건 |

| T05-02 | 4.7°C, 5.1°C |

| T05-03 | 기록 0건 |

| T05-04 | 날짜 순서가 뒤섞인 기록 3건 |

| T05-05 | -5°C |

| T05-06 | 4.2°C |

| T05-07 | 한글 헤더 및 UTF-8 BOM 확인용 기록 |

| T05-08 | 4.2°C, 3.5°C |

| T05-09 | 다운로드 반복 및 데이터 보존 확인용 기록 |

| T05-10 | 파일명 확인용 기록 |



세부 기대 결과는 evidence/fixed-tests.md를 따른다.



\## 7. 저장 데이터 보존 검사



T05-09 데이터를 입력하고 화면을 새로고침한 후 콘솔에서 실행한다.



```javascript

var test = await import("./tests/test-data.js");

var before = await test.getTestSnapshot();

```



CSV 다운로드 버튼을 3회 클릭한 후 다음 명령어를 실행한다.



```javascript

var after = await test.getTestSnapshot();

before === after

```



true이면 저장 데이터가 변경되지 않은 것이다.



비교 과정에서는 페이지를 새로고침하지 않는다.



\## 8. UTF-8 BOM 확인



T05-07에서 다운로드한 CSV 파일의 첫 3바이트가 EF BB BF인지 확인한다.



Windows PowerShell에서 다운로드 파일의 실제 경로를 지정하여 확인할 수 있다.



```powershell

Format-Hex -Path "$env:USERPROFILE\\Downloads\\weather-records.csv" | Select-Object -First 1

```



한글 헤더와 °C가 정상적으로 표시되는지도 확인한다.



\## 9. 주의사항



\- 테스트 데이터는 실제 관측 기록이 아닌 검사용 가상 데이터이다.

\- 실제 일별 기록 영역을 기준으로 검사한다.

\- 제출용 공개 기록의 변화량은 기존 JSON 데이터에 따라 별도로 표시된다.

\- 기존 공식 fixture와 실제 공개 기록 원본을 변경하지 않는다.

\- AI A와 AI B의 고정 검사 기준은 동일하게 유지한다.

\- 공식 작업 시작 이후 검사 기준과 테스트 데이터를 변경하지 않는다.

