// 기준 시간대
export const TIMEZONE = "Asia/Seoul";

// 1. 한국 시간 기준 날짜 추출
export function getKSTDate(timestamp = new Date()) {

    const date = new Date(timestamp);

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const year = parts.find(p => p.type === "year").value;
    const month = parts.find(p => p.type === "month").value;
    const day = parts.find(p => p.type === "day").value;

    return `${year}-${month}-${day}`;
}


// 2. Open-Meteo 출처 시각을 ISO 형식으로 변환
export function normalizeSourceTime(sourceTime) {

    if (sourceTime === null || sourceTime === undefined) {
        return null;
    }

    // Open-Meteo의 Asia/Seoul 시각에 UTC+9 적용
    return new Date(sourceTime + "+09:00").toISOString();
}


// 3. 화면 표시용 한국 시간 변환
export function formatKSTTime(timestamp) {

    if (!timestamp) {
        return "미제공";
    }

    return new Intl.DateTimeFormat("ko-KR", {
        timeZone: TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    }).format(new Date(timestamp));
}


// 4. 일별 기록 고유키 생성
export function createRecordId(signalId, recordDate) {

    return `${signalId}-${recordDate}`;
}


// 5. 날짜별 변화량 계산
export function calculateComparison(previous, current) {

    if (!previous || !current) {
        return {
            state: "insufficient",
            direction: null,
            magnitude: null,
            unit: null
        };
    }

    // 단위가 다르면 비교하지 않음
    if (previous.unit !== current.unit) {
        return {
            state: "unit_mismatch",
            direction: null,
            magnitude: null,
            unit: null
        };
    }

    const delta = Number(
        (current.normalized_value -
         previous.normalized_value).toFixed(10)
    );

    return {
        state: "comparable",
        direction:
            delta > 0 ? "increase" :
            delta < 0 ? "decrease" :
            "unchanged",
        magnitude: Math.abs(delta),
        unit: current.unit
    };
}