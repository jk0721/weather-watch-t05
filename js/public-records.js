
import { validateNormalizedReading } from "./validator.js";
import { calculateComparison } from "./utils.js";

const RECORDS_URL = new URL(
    "../data/daily-records.json",
    import.meta.url
);

export class PublicRecords {

    // 1. 공개 실제 기록 불러오기
    static async load() {

        const response = await fetch(RECORDS_URL, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(
                `공개 기록 조회 실패: HTTP ${response.status}`
            );
        }

        const records = await response.json();

        if (!Array.isArray(records)) {
            throw new Error(
                "공개 기록의 JSON 형식이 올바르지 않습니다."
            );
        }

        // 2. 실제 기록 유효성 검사
        const dates = new Set();

        for (const record of records) {

            const reading = record?.reading;

            if (!validateNormalizedReading(reading)) {
                throw new Error(
                    "유효하지 않은 저장 기록입니다."
                );
            }

            // 합성 데이터 혼입 방지
            if (
                reading.signal_id !== "seoul-temperature" ||
                reading.source_name !== "Open-Meteo" ||
                reading.unit !== "°C" ||
                reading.record_timezone !== "Asia/Seoul" ||
                !reading.source_time
            ) {
                throw new Error(
                    "실제 서울 기온 기록이 아닙니다."
                );
            }

            // 저장값과 정규화된 값 비교
            if (
                record.record_date !== reading.record_date ||
                record.normalized_value !== reading.normalized_value ||
                record.unit !== reading.unit ||
                record.signal_id !== reading.signal_id
            ) {
                throw new Error(
                    "저장 기록의 값이 일치하지 않습니다."
                );
            }

            // 동일 날짜 중복 검사
            if (dates.has(reading.record_date)) {
                throw new Error(
                    "중복된 날짜의 기록이 존재합니다."
                );
            }

            dates.add(reading.record_date);
        }

        // 3. 날짜 기준 오름차순 정렬
        const sortedRecords = [...records].sort(
            (a, b) => a.record_date.localeCompare(b.record_date)
        );

        // 4. 최근 두 기록 비교
        const current =
            sortedRecords.at(-1)?.reading ?? null;

        const previous =
            sortedRecords.at(-2)?.reading ?? null;

        const comparison = calculateComparison(
            previous,
            current
        );

        let delta = null;

        if (comparison.state === "comparable") {
            delta = Number(
                (
                    current.normalized_value -
                    previous.normalized_value
                ).toFixed(10)
            );
        }

        // 5. 화면에 표시할 결과 반환
        return {
            records: sortedRecords,
            row_count: sortedRecords.length,
            current_reading: current,
            comparison: comparison,
            delta: delta
        };
    }
}
