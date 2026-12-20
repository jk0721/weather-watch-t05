
import { WeatherMonitor } from "./monitor.js";

import { WeatherStorage } from "./storage.js";

import { formatKSTTime } from "./utils.js";

import { ReplayAdapter } from "./replay-adapter.js";

import { PublicRecords } from "./public-records.js";

import { exportLiveCSV } from "./csv-export.js";

// HTML 요소 가져오기
const $ = (id) => document.getElementById(id);


// 1. 현재 데이터 화면 표시
function renderCurrent(snapshot) {

    const reading = snapshot.current_reading;

    $("freshness").textContent =
        snapshot.freshness ?? "--";

    $("error-code").textContent =
        snapshot.error_code;

    $("status-message").textContent =
        snapshot.message;

    if (!reading) {
        return;
    }

    $("temperature").textContent =
        reading.normalized_value;

    $("unit").textContent =
        reading.unit;

    $("source-name").textContent =
        reading.source_name;

    $("source-url").textContent =
        reading.source_url;

    $("source-url").href =
        reading.source_url;

    $("source-time").textContent =
        formatKSTTime(reading.source_time);

    $("fetched-at").textContent =
        formatKSTTime(reading.fetched_at);

    $("timezone").textContent =
        reading.record_timezone;

    $("record-date").textContent =
        reading.record_date;
}


// 2. 전일 대비 변화량 표시
function renderComparison(snapshot) {

    const comparison = snapshot.comparison;

    if (comparison.state !== "comparable") {

        $("delta").textContent = "--";

        $("comparison-message").textContent =
            comparison.state === "unit_mismatch"
                ? "단위가 달라 비교할 수 없습니다."
                : "비교할 이전 날짜의 기록이 없습니다.";

        return;
    }

    const delta = snapshot.delta;

    const sign = delta > 0 ? "+" : "";

    $("delta").textContent =
        `${sign}${delta} ${comparison.unit}`;

    const messages = {
        increase: "이전 기록보다 상승했습니다.",
        decrease: "이전 기록보다 하락했습니다.",
        unchanged: "이전 기록과 동일합니다."
    };

    $("comparison-message").textContent =
        messages[comparison.direction];
}


// 3. 일별 기록 화면 표시
function renderHistory(snapshot) {

    const tbody = $("history-body");

    tbody.replaceChildren();

    $("row-count").textContent =
        snapshot.row_count;

    for (const record of snapshot.daily_readings) {

        const reading = record.reading;

        const row = document.createElement("tr");

        const values = [

            reading.record_date,

            `${reading.normalized_value} ${reading.unit}`,

            reading.source_name,

            formatKSTTime(reading.source_time),

            formatKSTTime(reading.fetched_at)
        ];

        for (const value of values) {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);
        }

        tbody.appendChild(row);
    }
}


// 4. 원본 데이터 및 저장 데이터 표시
function renderVerification(snapshot) {

    const reading = snapshot.current_reading;

    if (!reading) {
        return;
    }

    const record = snapshot.daily_readings.find(
        item =>

            item.signal_id === reading.signal_id &&

            item.record_date === reading.record_date
    );

    if (!record) {
        return;
    }

    $("raw-json").textContent =
        JSON.stringify(record.raw_data, null, 2);

    $("stored-json").textContent =
        JSON.stringify(record.reading, null, 2);
}


// 5. 전체 화면 갱신
function render(snapshot) {

    renderCurrent(snapshot);

    renderComparison(snapshot);

    renderHistory(snapshot);

    renderVerification(snapshot);
}


// 6. 실제 데이터 조회 버튼
async function refreshLive() {

    const button = $("refresh-btn");

    button.disabled = true;

    $("export-btn").disabled = true;

    button.textContent = "조회 중...";

    $("status-message").textContent =
        "외부 API 데이터를 조회하고 있습니다.";

    try {

        const snapshot =
            await WeatherMonitor.refreshLive();

        render(snapshot);

        console.log("조회 결과:", snapshot);

    } catch (error) {

        console.error(error);

        $("status-message").textContent =
            `처리 오류: ${error.message}`;

    } finally {

        button.disabled = false;

        $("export-btn").disabled = false;

        button.textContent = "실제 데이터 조회";
    }
}


// 7. 실제 기록 JSON 다운로드
async function exportLiveRecords() {

    const records =
        await WeatherStorage.getAllReadings("live");

    if (records.length === 0) {

        alert("저장된 실제 기록이 없습니다.");

        return;
    }

    const blob = new Blob(

        [JSON.stringify(records, null, 2)],

        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "daily-records.json";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}


// 8. 버튼 이벤트 연결
$("refresh-btn").addEventListener(
    "click",
    refreshLive
);

$("export-btn").addEventListener(
    "click",
    async () => {

        try {
            await exportLiveRecords();
        } catch (error) {
            console.error(error);
            alert("기록 다운로드에 실패했습니다.");
        }
    }
);

// T05: 실제 기록 CSV 다운로드 버튼 이벤트
$("csv-export-btn").addEventListener(
    "click",
    async () => {
        try {
            await exportLiveCSV();
        } catch (error) {
            console.error(error);
            alert("CSV 다운로드에 실패했습니다.");
        }
    }
);

// 9. 페이지 실행 시 기존 기록 불러오기
async function initialize() {

    try {

        const snapshot =
            await WeatherMonitor.getSnapshot("live");

        render(snapshot);

        console.log("초기화 완료:", snapshot);

    } catch (error) {

        console.error(error);

        $("status-message").textContent =
            `초기화 오류: ${error.message}`;
    }
}

initialize();


// ========================================
// ALEPH 합성 테스트 UI
// ========================================

const replayButtons = document.querySelectorAll(
    "#replay-section button"
);


// 합성 테스트 텍스트 출력

function setReplayText(id, value) {

    document.getElementById(id).textContent =
        value ?? "--";

}


// 합성 테스트 화면 렌더링

function renderReplay(snapshot) {

    const reading = snapshot.current_reading;

    setReplayText(
        "replay-value",
        reading?.normalized_value
    );

    setReplayText(
        "replay-unit",
        reading?.unit
    );

    setReplayText(
        "replay-fixture-id",
        snapshot.fixture_id
    );

    setReplayText(
        "replay-virtual-now",
        snapshot.virtual_now
            ? formatKSTTime(snapshot.virtual_now)
            : "--"
    );

    setReplayText(
        "replay-freshness",
        snapshot.freshness
    );

    setReplayText(
        "replay-error-code",
        snapshot.error_code
    );

    setReplayText(
        "replay-source",
        reading?.source_name
    );

    setReplayText(
        "replay-source-time",
        reading
            ? formatKSTTime(reading.source_time)
            : "--"
    );

    setReplayText(
        "replay-fetched-at",
        reading
            ? formatKSTTime(reading.fetched_at)
            : "--"
    );

    setReplayText(
        "replay-record-date",
        reading?.record_date
    );

    setReplayText(
        "replay-timezone",
        reading?.record_timezone
    );

    setReplayText(
        "replay-row-count",
        snapshot.row_count
    );


    // 전일 대비 변화 표시

    const delta = snapshot.delta;

    const deltaText =
        delta == null
            ? "--"
            : `${delta > 0 ? "+" : ""}${delta} ${reading?.unit ?? ""}`;

    setReplayText(
        "replay-delta",
        deltaText
    );


    // 호출 제한 대기시간

    setReplayText(
        "replay-retry-after",
        snapshot.retry_after_seconds != null
            ? `${snapshot.retry_after_seconds}초`
            : "--"
    );


    // 상태 메시지

    const message = document.getElementById(
        "replay-status-message"
    );

    message.textContent =
        snapshot.freshness === "stale"
            ? `${snapshot.message} / 마지막 정상값 유지`
            : snapshot.freshness === "fresh"
                ? "정상 응답 및 저장 완료"
                : "테스트를 시작해 주세요.";

    message.dataset.status =
        snapshot.freshness ?? "idle";


    // 상태별 색상 적용

    document.getElementById(
        "replay-freshness"
    ).dataset.status =
        snapshot.freshness ?? "idle";

    document.getElementById(
        "replay-error-code"
    ).dataset.status =
        snapshot.error_code ?? "none";


    // 일별 기록 테이블 출력

    const tbody = document.getElementById(
        "replay-history-body"
    );

    tbody.replaceChildren();

    for (const record of snapshot.daily_readings ?? []) {

        const tr = document.createElement("tr");

        const values = [

            record.record_id,

            record.record_date,

            record.normalized_value,

            record.unit,

            formatKSTTime(record.first_fetched_at),

            formatKSTTime(record.last_fetched_at)

        ];

        for (const value of values) {

            const td = document.createElement("td");

            td.textContent = value ?? "--";

            tr.appendChild(td);

        }

        tbody.appendChild(tr);
    }


    // 테스트 결과 JSON 출력

    setReplayText(
        "replay-result-json",
        JSON.stringify(snapshot, null, 2)
    );

}


// 테스트 중 버튼 잠금

function setReplayBusy(busy) {

    replayButtons.forEach(button => {

        button.disabled = busy;

    });

}


// 합성 테스트 공통 실행

async function executeReplay(action) {

    setReplayBusy(true);

    const message = document.getElementById(
        "replay-status-message"
    );

    message.textContent = "합성 테스트 실행 중...";

    message.dataset.status = "loading";

    try {

        const snapshot = await action();

        renderReplay(snapshot);

        console.log(
            "ALEPH Replay Result:",
            snapshot
        );

    } catch (error) {

        console.error(
            "Replay 실행 실패:",
            error
        );

        message.textContent =
            `테스트 실행 오류: ${error.message}`;

        message.dataset.status = "error";

    } finally {

        setReplayBusy(false);

    }
}


// 각 fixture 실행 버튼

document.querySelectorAll(
    "#replay-section [data-fixture]"
).forEach(button => {

    button.addEventListener("click", () => {

        executeReplay(() =>

            ReplayAdapter.runFixture(
                button.dataset.fixture
            )

        );

    });

});


// 다시 시도 / 회복

document.getElementById(
    "replay-retry-btn"
).addEventListener("click", () => {

    executeReplay(() =>

        ReplayAdapter.retry()

    );

});


// 합성 테스트 초기화

document.getElementById(
    "replay-reset-btn"
).addEventListener("click", () => {

    executeReplay(() =>

        ReplayAdapter.reset()

    );

});


// 기존 합성 상태 불러오기

executeReplay(() =>

    ReplayAdapter.getSnapshot()

);


// ========================================
// 제출용 실제 공개 기록 표시
// ========================================

async function loadPublicRecords() {

    const status = document.getElementById(
        "public-records-status"
    );

    const rowCount = document.getElementById(
        "public-row-count"
    );

    const delta = document.getElementById(
        "public-delta"
    );

    const tbody = document.getElementById(
        "public-history-body"
    );

    try {

        const snapshot = await PublicRecords.load();

        // 1. 기록 수 표시
        rowCount.textContent =
            `${snapshot.row_count}건`;

        // 2. 전일 대비 변화 표시
        if (snapshot.delta === null) {

            delta.textContent = "비교 데이터 부족";

        } else {

            const sign =
                snapshot.delta > 0 ? "+" : "";

            delta.textContent =
                `${sign}${snapshot.delta} °C`;
        }

        // 3. 기존 테이블 내용 제거
        tbody.replaceChildren();

        // 4. 공개 기록 테이블 생성
        for (const record of snapshot.records) {

            const reading = record.reading;

            const tr = document.createElement("tr");

            const values = [
                reading.record_date,
                reading.normalized_value,
                reading.unit,
                reading.source_name,
                formatKSTTime(reading.source_time),
                formatKSTTime(reading.fetched_at)
            ];

            for (const value of values) {

                const td = document.createElement("td");

                td.textContent = value;

                tr.appendChild(td);
            }

            tbody.appendChild(tr);
        }

        // 5. 기록이 없는 경우
        if (snapshot.row_count === 0) {

            const tr = document.createElement("tr");
            const td = document.createElement("td");

            td.colSpan = 6;
            td.textContent = "저장된 공개 기록이 없습니다.";

            tr.appendChild(td);
            tbody.appendChild(tr);
        }

        // 6. 상태 메시지 표시
        status.textContent =
            `실제 공개 기록 ${snapshot.row_count}건 확인 완료`;

        status.dataset.status = "success";

        console.log(
            "Public Records:",
            snapshot
        );

    } catch (error) {

        status.textContent =
            `공개 기록 불러오기 실패: ${error.message}`;

        status.dataset.status = "error";

        rowCount.textContent = "--";
        delta.textContent = "--";

        tbody.replaceChildren();

        const tr = document.createElement("tr");
        const td = document.createElement("td");

        td.colSpan = 6;
        td.textContent = "공개 기록을 표시할 수 없습니다.";

        tr.appendChild(td);
        tbody.appendChild(tr);

        console.error(
            "Public Records Error:",
            error
        );
    }
}

// 페이지 접속 시 공개 기록 자동 불러오기
loadPublicRecords();
