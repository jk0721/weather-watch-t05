
import {
    getKSTDate,
    normalizeSourceTime
} from "./utils.js";


// 1. 날짜 및 시간 형식 검사
function isValidTimestamp(value) {

    return (
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
        Number.isFinite(Date.parse(value))
    );
}


// 2. HTTPS 주소 검사
function isValidHttpsUrl(value) {

    try {
        return (
            typeof value === "string" &&
            new URL(value).protocol === "https:"
        );
    } catch {
        return false;
    }
}


// 3. 실제 Open-Meteo 응답 검사
export function validateWeatherResponse(rawData) {

    if (!rawData || typeof rawData !== "object") {
        return false;
    }

    const current = rawData.current;
    const units = rawData.current_units;

    if (!current || !units) {
        return false;
    }

    return (
        typeof current.temperature_2m === "number" &&
        Number.isFinite(current.temperature_2m) &&
        units.temperature_2m === "°C" &&
        typeof current.time === "string" &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(current.time) &&
        Number.isFinite(Date.parse(current.time + "+09:00")) &&
        rawData.timezone === "Asia/Seoul" &&
        rawData.utc_offset_seconds === 32400
    );
}


// 4. 실제 API 데이터를 공통 형식으로 변환
export function normalizeWeatherReading(data) {

    if (!validateWeatherResponse(data.rawData)) {

        const error = new Error(
            "API 응답 형식이 올바르지 않습니다."
        );

        error.code = "schema_error";

        throw error;
    }

    const reading = {

        signal_id: "seoul-temperature",

        normalized_value:
            data.rawData.current.temperature_2m,

        unit:
            data.rawData.current_units.temperature_2m,

        source_name: data.sourceName,

        source_url: data.sourceUrl,

        source_time:
            normalizeSourceTime(data.rawData.current.time),

        fetched_at: data.fetchedAt,

        record_timezone: "Asia/Seoul",

        record_date:
            getKSTDate(data.fetchedAt)
    };

    if (!validateNormalizedReading(reading)) {

        const error = new Error(
            "정규화 데이터 검증에 실패했습니다."
        );

        error.code = "schema_error";

        throw error;
    }

    return reading;
}


// 5. 공통 데이터 형식 검사
export function validateNormalizedReading(reading) {

    if (
        !reading ||
        typeof reading !== "object" ||
        Array.isArray(reading)
    ) {
        return false;
    }

    const requiredFields = [
        "signal_id",
        "normalized_value",
        "unit",
        "source_name",
        "source_url",
        "source_time",
        "fetched_at",
        "record_timezone",
        "record_date"
    ];

    // 필수 항목 검사
    const hasRequiredFields = requiredFields.every(
        field => Object.hasOwn(reading, field)
    );

    if (!hasRequiredFields) {
        return false;
    }

    // 정의되지 않은 추가 항목 검사
    if (
        Object.keys(reading).length !==
        requiredFields.length
    ) {
        return false;
    }

    // 각 데이터의 타입 및 형식 검사
    if (
        typeof reading.signal_id !== "string" ||
        reading.signal_id.length > 100 ||
        !/^[a-z0-9][a-z0-9._-]*$/.test(
            reading.signal_id
        ) ||

        typeof reading.normalized_value !== "number" ||
        !Number.isFinite(reading.normalized_value) ||

        typeof reading.unit !== "string" ||
        reading.unit.trim().length === 0 ||
        reading.unit.length > 24 ||

        typeof reading.source_name !== "string" ||
        reading.source_name.trim().length === 0 ||
        reading.source_name.length > 120 ||

        !isValidHttpsUrl(reading.source_url) ||

        (
            reading.source_time !== null &&
            !isValidTimestamp(reading.source_time)
        ) ||

        !isValidTimestamp(reading.fetched_at) ||

        reading.record_timezone !== "Asia/Seoul" ||

        typeof reading.record_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(
            reading.record_date
        )
    ) {
        return false;
    }

    // 조회 시각과 KST 기록 날짜 일치 검사
    if (
        reading.record_date !==
        getKSTDate(reading.fetched_at)
    ) {
        return false;
    }

    return true;
}
