import { WeatherStorage } from "./storage.js";
import { formatKSTTime } from "./utils.js";

// CSV 헤더 8개
const CSV_HEADERS = [
    "날짜",
    "기온",
    "단위",
    "출처",
    "출처 시각",
    "조회 시각",
    "기준 시간대",
    "전일 대비 변화"
];

// CSV 특수문자 처리
function escapeCSV(value) {
    const text = String(value ?? "");

    if (/[",\r\n]/.test(text)) {
        return `"${text.replace(/"/g, '""')}"`;
    }

    return text;
}

// 실제 기록을 CSV 문자열로 변환
function buildCSV(records) {
    const rows = [CSV_HEADERS];

    // 기존 배열을 변경하지 않고 날짜 오름차순 정렬
    const sortedRecords = [...records].sort(
        (a, b) => a.record_date.localeCompare(b.record_date)
    );

    let previousReading = null;

    for (const record of sortedRecords) {
        const reading = record.reading;
        let deltaValue = "";

        if (
            previousReading &&
            previousReading.unit === reading.unit &&
            Number.isFinite(Number(previousReading.normalized_value)) &&
            Number.isFinite(Number(reading.normalized_value))
        ) {
            deltaValue = Number(
                (
                    Number(reading.normalized_value) -
                    Number(previousReading.normalized_value)
                ).toFixed(10)
            );
        }

        rows.push([
            reading.record_date,
            reading.normalized_value,
            reading.unit,
            reading.source_name,
            formatKSTTime(reading.source_time),
            formatKSTTime(reading.fetched_at),
            reading.record_timezone,
            deltaValue
        ]);

        previousReading = reading;
    }

    return rows
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");
}

// 실제 기록 CSV 다운로드
export async function exportLiveCSV() {

    // 실제 기록만 읽기 전용으로 조회
    const records =
        await WeatherStorage.getAllReadings("live");

    // 기록이 없으면 안내 후 다운로드 중단
    if (!records || records.length === 0) {
        alert("저장된 실제 기록이 없습니다.");
        return;
    }

    const csv = buildCSV(records);

    // UTF-8 BOM 적용
    const BOM = "\uFEFF";
    const blob = new Blob(
        [BOM, csv],
        { type: "text/csv;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "weather-records.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}