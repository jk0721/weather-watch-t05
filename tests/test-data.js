import { WeatherStorage } from "../js/storage.js";

// 테스트 전용 접속 주소
const TEST_ORIGIN = "http://127.0.0.1:5505";

// 기존 실제 환경 보호
function checkTestEnvironment() {
    if (location.origin !== TEST_ORIGIN) {
        throw new Error(
            "테스트 전용 주소에서만 실행할 수 있습니다."
        );
    }
}

// 고정 검사별 입력 데이터
const TEST_CASES = {
    "T05-01": [
        ["2026-12-15", 4.7]
    ],

    "T05-02": [
        ["2026-12-15", 4.7],
        ["2026-12-16", 5.1]
    ],

    "T05-03": [],

    "T05-04": [
        ["2026-12-16", 5.1],
        ["2026-12-14", 3.0],
        ["2026-12-15", 4.7]
    ],

    "T05-05": [
        ["2026-12-15", -5]
    ],

    "T05-06": [
        ["2026-12-15", 4.2]
    ],

    "T05-07": [
        ["2026-12-15", 4.7]
    ],

    "T05-08": [
        ["2026-12-15", 4.2],
        ["2026-12-16", 3.5]
    ],

    "T05-09": [
        ["2026-12-15", 4.7],
        ["2026-12-16", 5.1]
    ],

    "T05-10": [
        ["2026-12-15", 4.7]
    ]
};

// 검사용 데이터 생성
function createTestReading(date, value) {
    return {
        signal_id: "seoul-temperature",
        normalized_value: value,
        unit: "°C",
        source_name: "Open-Meteo",
        source_url:
            "https://api.open-meteo.com/v1/forecast",
        source_time: `${date}T10:00:00+09:00`,
        fetched_at: `${date}T10:05:00+09:00`,
        record_timezone: "Asia/Seoul",
        record_date: date
    };
}

// 테스트 환경의 기록만 초기화
export async function resetTestData() {
    checkTestEnvironment();

    const db = await WeatherStorage.open();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            ["live_readings", "monitor_state"],
            "readwrite"
        );

        transaction
            .objectStore("live_readings")
            .clear();

        transaction
            .objectStore("monitor_state")
            .delete("live");

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () =>
            reject(transaction.error);
        transaction.onabort = () =>
            reject(transaction.error);
    });
}

// 지정한 검사 데이터 입력
export async function loadTestCase(testId) {
    checkTestEnvironment();

    if (!Object.hasOwn(TEST_CASES, testId)) {
        throw new Error("존재하지 않는 검사 ID입니다.");
    }

    await resetTestData();

    for (const [date, value] of TEST_CASES[testId]) {
        const reading = createTestReading(date, value);

        await WeatherStorage.saveReading(
            reading,
            null,
            "live"
        );
    }

    const records =
        await WeatherStorage.getAllReadings("live");

    console.log(`${testId} 데이터 준비 완료`);
    console.log(`저장된 기록: ${records.length}건`);
    console.table(records);

    return records;
}

// 다운로드 전후 저장 데이터 비교용
export async function getTestSnapshot() {
    checkTestEnvironment();

    const records =
        await WeatherStorage.getAllReadings("live");

    return JSON.stringify(records);
}