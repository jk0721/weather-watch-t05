
// ========================================
// Weather Watch - ALEPH Replay Adapter
// ========================================

import { WeatherMonitor } from "./monitor.js";
import { validateNormalizedReading } from "./validator.js";


// ALEPH 공식 합성 fixture 경로

const FIXTURE_BASE = new URL(
    "../fixtures/aleph-t04/t04-real-information-board-public-v1/fixtures/",
    import.meta.url
);


// 공식 fixture 목록

export const FIXTURES = Object.freeze({

    "T04-NORMAL-D1-A": "normal-d1-a.json",

    "T04-NORMAL-D1-B": "normal-d1-b.json",

    "T04-NORMAL-D2": "normal-d2.json",

    "T04-TIMEOUT": "timeout.json",

    "T04-AUTH-401": "auth-401.json",

    "T04-RATE-429": "rate-429.json",

    "T04-OFFLINE": "offline.json",

    "T04-SCHEMA-BREAK": "schema-break.json",

    "T04-RECOVER-D2": "recover-d2.json"

});


// 오류 객체 생성

function createReplayError(
    code,
    message,
    retryAfterSeconds = null
) {

    const error = new Error(message);

    error.code = code;

    error.retryAfterSeconds = retryAfterSeconds;

    return error;
}


// 합성 응답 지연

function delay(ms) {

    return new Promise(resolve => {

        setTimeout(resolve, ms);

    });
}


// Replay Adapter

export class ReplayAdapter {


    // 1. 공식 fixture 불러오기

    static async loadFixture(fixtureId) {

        if (!Object.hasOwn(FIXTURES, fixtureId)) {

            throw new Error(
                `지원하지 않는 fixture: ${fixtureId}`
            );
        }

        const url = new URL(
            FIXTURES[fixtureId],
            FIXTURE_BASE
        );

        const response = await fetch(url, {
            cache: "no-store"
        });

        if (!response.ok) {

            throw new Error(
                `Fixture 로드 실패: ${response.status}`
            );
        }

        const fixture = await response.json();

        if (
            fixture.fixture_id !== fixtureId ||
            fixture.contract_version !== "1.1.0" ||
            !fixture.transport
        ) {

            throw new Error(
                "공식 fixture 형식이 올바르지 않습니다."
            );
        }

        return fixture;
    }


    // 2. 합성 응답 처리

    static async processFixture(fixture) {

        const transport = fixture.transport;

        const status = transport.status;

        const delayMs = transport.delay_ms;

        const deadlineMs = transport.deadline_ms;


        // 응답 지연 / Timeout

        if (
            transport.mode === "timeout" ||
            delayMs > deadlineMs
        ) {

            await delay(deadlineMs);

            throw createReplayError(
                "timeout",
                "응답 제한시간을 초과했습니다."
            );
        }


        // 오프라인

        if (transport.mode === "offline") {

            throw createReplayError(
                "offline",
                "외부 데이터 소스에 연결할 수 없습니다."
            );
        }


        // 정상적인 응답 지연 재현

        await delay(delayMs);


        // 인증 또는 접근 거부

        if (status === 401 || status === 403) {

            throw createReplayError(
                "auth",
                `외부 데이터 소스 접근 거부: ${status}`
            );
        }


        // API 호출 제한

        if (status === 429) {

            const retryHeader =
                transport.headers?.["retry-after"];

            const parsedRetry =
                Number(retryHeader);

            const retryAfterSeconds =
                retryHeader != null &&
                Number.isFinite(parsedRetry) &&
                parsedRetry >= 0
                    ? parsedRetry
                    : null;

            throw createReplayError(
                "rate_limit",
                "API 호출 제한에 도달했습니다.",
                retryAfterSeconds
            );
        }


        // 기타 HTTP 오류

        if (
            transport.mode !== "http" ||
            status < 200 ||
            status >= 300 ||
            !Number.isInteger(status)
        ) {

            throw createReplayError(
                "schema_error",
                "지원하지 않는 응답입니다."
            );
        }


        // 응답 데이터 형식 검증

        if (
            !validateNormalizedReading(
                fixture.payload
            )
        ) {

            throw createReplayError(
                "schema_error",
                "응답 데이터 형식이 변경되었습니다."
            );
        }


        // 정상 데이터 반환

        return structuredClone(fixture.payload);
    }


    // 3. fixture 실행

    static async runFixture(fixtureId) {

        const fixture =
            await this.loadFixture(fixtureId);

        let reading;

        let snapshot;

        try {

            reading =
                await this.processFixture(fixture);

        } catch (error) {

            snapshot =
                await WeatherMonitor.handleError(
                    error,
                    "replay"
                );

            return {

                ...snapshot,

                fixture_id: fixture.fixture_id,

                virtual_now: fixture.virtual_now,

                outcome: "error"

            };
        }


        // 정상값 저장

        snapshot =
            await WeatherMonitor.handleSuccess(
                reading,
                fixture.payload,
                "replay"
            );

        return {

            ...snapshot,

            fixture_id: fixture.fixture_id,

            virtual_now: fixture.virtual_now,

            outcome: "success"

        };
    }


    // 4. 회복 fixture 실행

    static async retry() {

        return this.runFixture(
            "T04-RECOVER-D2"
        );
    }


    // 5. 합성 테스트 상태 초기화

    static async reset() {

        return WeatherMonitor.resetReplay();
    }


    // 6. 현재 합성 테스트 상태 조회

    static async getSnapshot() {

        return WeatherMonitor.getSnapshot(
            "replay"
        );
    }

}
