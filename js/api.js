
export const API_URL =
    "https://api.open-meteo.com/v1/forecast" +
    "?latitude=37.5665" +
    "&longitude=126.9780" +
    "&current=temperature_2m" +
    "&timezone=Asia%2FSeoul";

export const SOURCE_NAME = "Open-Meteo";

export const SIGNAL_ID = "seoul-temperature";

export const RECORD_TIMEZONE = "Asia/Seoul";

export const TIMEOUT_MS = 10000;


// 1. 오류 객체 생성
export function createApiError(
    code,
    message,
    retryAfterSeconds = null
) {

    const error = new Error(message);

    error.code = code;

    error.retryAfterSeconds = retryAfterSeconds;

    return error;
}


// 2. 재시도 대기 시간 확인
function parseRetryAfter(value) {

    if (!value) {
        return null;
    }

    if (/^\d+$/.test(value)) {
        return Number(value);
    }

    const retryDate = Date.parse(value);

    if (Number.isFinite(retryDate)) {

        return Math.max(
            0,
            Math.ceil(
                (retryDate - Date.now()) / 1000
            )
        );
    }

    return null;
}


// 3. 실제 기온 데이터 조회
export async function fetchWeatherData() {

    // 브라우저 오프라인 상태 확인
    if (navigator.onLine === false) {

        throw createApiError(
            "offline",
            "네트워크 연결이 끊어졌습니다."
        );
    }

    // 요청 취소 기능
    const controller = new AbortController();

    // 응답 시간 제한
    const timer = setTimeout(() => {

        controller.abort();

    }, TIMEOUT_MS);

    try {

        const response = await fetch(API_URL, {

            cache: "no-store",

            signal: controller.signal
        });

        // 접근 권한 오류
        if (
            response.status === 401 ||
            response.status === 403
        ) {

            throw createApiError(
                "auth",
                `HTTP ${response.status}`
            );
        }

        // API 호출 제한
        if (response.status === 429) {

            const retryAfter = parseRetryAfter(
                response.headers.get("Retry-After")
            );

            throw createApiError(
                "rate_limit",
                "HTTP 429",
                retryAfter
            );
        }

        // 기타 비정상 HTTP 응답
        if (!response.ok) {

            throw createApiError(
                "schema_error",
                `HTTP ${response.status}`
            );
        }

        // JSON 응답 해석
        const rawData = await response.json();

        // 실제 조회 시각
        const fetchedAt = new Date().toISOString();

        // 원본 및 출처 정보 반환
        return {

            rawData: rawData,

            temperature:
                rawData?.current?.temperature_2m,

            unit:
                rawData?.current_units?.temperature_2m,

            sourceName: SOURCE_NAME,

            sourceUrl: API_URL,

            sourceTime:
                rawData?.current?.time,

            fetchedAt: fetchedAt,

            timezone: rawData?.timezone
        };

    } catch (error) {

        // 이미 분류된 오류는 그대로 전달
        if (typeof error.code === "string") {
            throw error;
        }

        // 시간 초과
        if (error.name === "AbortError") {

            throw createApiError(
                "timeout",
                "API 응답 시간 초과"
            );
        }

        // JSON 형식 오류
        if (error instanceof SyntaxError) {

            throw createApiError(
                "schema_error",
                "JSON 응답 해석 실패"
            );
        }

        // 네트워크 요청 실패
        if (
            error instanceof TypeError ||
            navigator.onLine === false
        ) {

            throw createApiError(
                "offline",
                "네트워크 요청 실패"
            );
        }

        throw error;

    } finally {

        // 타이머 정리
        clearTimeout(timer);
    }
}
