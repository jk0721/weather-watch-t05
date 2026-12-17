
import { fetchWeatherData } from "./api.js";

import {
    normalizeWeatherReading,
    validateNormalizedReading
} from "./validator.js";

import { WeatherStorage } from "./storage.js";

import { calculateComparison } from "./utils.js";


// 오류 유형별 메시지
export const ERROR_MESSAGES = {

    none: "정상적으로 데이터를 조회했습니다.",

    timeout: "응답 시간이 초과되었습니다.",

    auth: "데이터 소스의 접근 권한이 거부되었습니다.",

    rate_limit: "API 호출 제한에 도달했습니다.",

    offline: "네트워크에 연결할 수 없습니다.",

    schema_error: "데이터 응답 형식이 올바르지 않습니다."
};


export class WeatherMonitor {

    // 1. 실제 API 조회
    static async refreshLive() {

        let data;
        let reading;

        try {

            // 실제 API 호출
            data = await fetchWeatherData();

            // 검증 및 정규화
            reading = normalizeWeatherReading(data);

        } catch (error) {

            // 조회 및 검증 오류 처리
            return await this.handleError(
                error,
                "live"
            );
        }

        // 검증 성공 시 저장
        return await this.handleSuccess(
            reading,
            data.rawData,
            "live"
        );
    }


    // 2. 정상 데이터 처리
    static async handleSuccess(
        reading,
        rawData = null,
        mode = "live"
    ) {

        if (!validateNormalizedReading(reading)) {

            const error = new Error(
                "데이터 검증 실패"
            );

            error.code = "schema_error";

            return await this.handleError(
                error,
                mode
            );
        }

        // 정상 데이터 저장
        await WeatherStorage.saveReading(
            reading,
            rawData,
            mode
        );

        return await this.getSnapshot(mode);
    }


    // 3. 장애 데이터 처리
    static async handleError(
        error,
        mode = "live"
    ) {

        const allowedErrors = [
            "timeout",
            "auth",
            "rate_limit",
            "offline",
            "schema_error"
        ];

        const errorCode = allowedErrors.includes(
            error.code
        )
            ? error.code
            : "schema_error";

        // 마지막 정상값은 유지하고 상태만 변경
        await WeatherStorage.saveError(
            errorCode,
            mode
        );

        const snapshot = await this.getSnapshot(mode);

        return {
            ...snapshot,

            retry_after_seconds:
                error.retryAfterSeconds ?? null
        };
    }


    // 4. 현재 상태 및 전체 기록 조회
    static async getSnapshot(mode = "live") {

        const state = await WeatherStorage.getState(
            mode
        );

        const records =
            await WeatherStorage.getAllReadings(
                mode
            );

        const currentReading =
            state?.current_reading ?? null;

        let comparison = calculateComparison(
            null,
            null
        );

        let delta = null;

        // 현재 기록보다 이전 날짜의 데이터 조회
        if (currentReading) {

            const previousRecords = records.filter(
                record =>

                    record.signal_id ===
                    currentReading.signal_id &&

                    record.record_date <
                    currentReading.record_date
            );

            const previousRecord =
                previousRecords.at(-1);

            comparison = calculateComparison(

                previousRecord?.reading ?? null,

                currentReading
            );

            if (comparison.state === "comparable") {

                delta = Number(

                    (
                        currentReading.normalized_value -

                        previousRecord.normalized_value
                    ).toFixed(10)
                );
            }
        }

        const errorCode =
            state?.error_code ?? "none";

        return {

            mode: mode,

            current_reading: currentReading,

            freshness:
                state?.freshness ?? null,

            error_code: errorCode,

            message: state
                ? ERROR_MESSAGES[errorCode]
                : "아직 조회된 데이터가 없습니다.",

            daily_readings: records,

            row_count: records.length,

            comparison: comparison,

            delta: delta,

            retry_after_seconds: null
        };
    }


    // 5. 합성 테스트 데이터 초기화
    static async resetReplay() {

        await WeatherStorage.resetReplay();

        return await this.getSnapshot("replay");
    }
}
