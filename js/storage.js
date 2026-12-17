
import { createRecordId } from "./utils.js";
import { validateNormalizedReading } from "./validator.js";

export class WeatherStorage {

    static DB_NAME = "WeatherWatchDB";
    static DB_VERSION = 1;

    static LIVE_STORE = "live_readings";
    static REPLAY_STORE = "replay_readings";
    static STATE_STORE = "monitor_state";

    static dbPromise = null;


    // 1. 데이터베이스 생성 및 연결
    static open() {

        if (this.dbPromise) {
            return this.dbPromise;
        }

        this.dbPromise = new Promise((resolve, reject) => {

            const request = indexedDB.open(
                this.DB_NAME,
                this.DB_VERSION
            );

            request.onupgradeneeded = () => {

                const db = request.result;

                const stores = [
                    this.LIVE_STORE,
                    this.REPLAY_STORE
                ];

                for (const name of stores) {

                    if (!db.objectStoreNames.contains(name)) {

                        const store = db.createObjectStore(
                            name,
                            { keyPath: "record_id" }
                        );

                        store.createIndex(
                            "record_date",
                            "record_date",
                            { unique: false }
                        );

                        store.createIndex(
                            "signal_id",
                            "signal_id",
                            { unique: false }
                        );
                    }
                }

                if (
                    !db.objectStoreNames.contains(
                        this.STATE_STORE
                    )
                ) {

                    db.createObjectStore(
                        this.STATE_STORE,
                        { keyPath: "mode" }
                    );
                }
            };

            request.onsuccess = () => {

                const db = request.result;

                db.onversionchange = () => {
                    db.close();
                    this.dbPromise = null;
                };

                resolve(db);
            };

            request.onerror = () => {
                this.dbPromise = null;
                reject(request.error);
            };
        });

        return this.dbPromise;
    }


    // 2. 실제 데이터와 합성 데이터 저장소 구분
    static getStoreName(mode) {

        if (mode === "live") {
            return this.LIVE_STORE;
        }

        if (mode === "replay") {
            return this.REPLAY_STORE;
        }

        throw new Error("지원하지 않는 실행 모드입니다.");
    }


    // 3. 일별 정상 데이터 저장 및 갱신
    static async saveReading(
        reading,
        rawData = null,
        mode = "live"
    ) {

        if (!validateNormalizedReading(reading)) {
            throw new Error("유효하지 않은 데이터입니다.");
        }

        const db = await this.open();
        const storeName = this.getStoreName(mode);

        const recordId = createRecordId(
            reading.signal_id,
            reading.record_date
        );

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [storeName, this.STATE_STORE],
                "readwrite"
            );

            const store = transaction.objectStore(
                storeName
            );

            const stateStore = transaction.objectStore(
                this.STATE_STORE
            );

            let savedRecord;

            const request = store.get(recordId);

            request.onsuccess = () => {

                const existing = request.result;

                savedRecord = {

                    record_id: recordId,

                    signal_id: reading.signal_id,

                    record_date: reading.record_date,

                    normalized_value:
                        reading.normalized_value,

                    unit: reading.unit,

                    first_fetched_at:
                        existing?.first_fetched_at
                        ?? reading.fetched_at,

                    last_fetched_at:
                        reading.fetched_at,

                    reading: reading,

                    raw_data: rawData
                };

                // 동일한 고유키는 갱신
                // 새로운 고유키는 신규 저장
                store.put(savedRecord);

                // 마지막 정상값 및 상태 저장
                stateStore.put({

                    mode: mode,

                    current_reading: reading,

                    freshness: "fresh",

                    error_code: "none"
                });
            };

            transaction.oncomplete = () => {
                resolve(savedRecord);
            };

            transaction.onerror = () => {
                reject(transaction.error);
            };

            transaction.onabort = () => {
                reject(transaction.error);
            };
        });
    }


    // 4. 전체 일별 기록 조회
    static async getAllReadings(mode = "live") {

        const db = await this.open();
        const storeName = this.getStoreName(mode);

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                storeName,
                "readonly"
            );

            const store = transaction.objectStore(
                storeName
            );

            const request = store.getAll();

            request.onsuccess = () => {

                const records = request.result;

                records.sort((a, b) =>
                    a.record_date.localeCompare(
                        b.record_date
                    )
                );

                resolve(records);
            };

            request.onerror = () => {
                reject(request.error);
            };
        });
    }


    // 5. 특정 날짜의 기록 조회
    static async getReading(
        signalId,
        recordDate,
        mode = "live"
    ) {

        const db = await this.open();
        const storeName = this.getStoreName(mode);

        const recordId = createRecordId(
            signalId,
            recordDate
        );

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                storeName,
                "readonly"
            );

            const request = transaction
                .objectStore(storeName)
                .get(recordId);

            request.onsuccess = () => {
                resolve(request.result ?? null);
            };

            request.onerror = () => {
                reject(request.error);
            };
        });
    }


    // 6. 마지막 정상값 및 상태 조회
    static async getState(mode = "live") {

        this.getStoreName(mode);

        const db = await this.open();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                this.STATE_STORE,
                "readonly"
            );

            const request = transaction
                .objectStore(this.STATE_STORE)
                .get(mode);

            request.onsuccess = () => {
                resolve(request.result ?? null);
            };

            request.onerror = () => {
                reject(request.error);
            };
        });
    }


    // 7. 장애 발생 시 상태만 변경
    static async saveError(
        errorCode,
        mode = "live"
    ) {

        this.getStoreName(mode);

        const allowedErrors = [
            "timeout",
            "auth",
            "rate_limit",
            "offline",
            "schema_error"
        ];

        if (!allowedErrors.includes(errorCode)) {
            throw new Error("지원하지 않는 오류 유형입니다.");
        }

        const db = await this.open();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                this.STATE_STORE,
                "readwrite"
            );

            const store = transaction.objectStore(
                this.STATE_STORE
            );

            let updatedState;

            const request = store.get(mode);

            request.onsuccess = () => {

                const previous = request.result;

                updatedState = {

                    mode: mode,

                    current_reading:
                        previous?.current_reading ?? null,

                    freshness: "stale",

                    error_code: errorCode
                };

                store.put(updatedState);
            };

            transaction.oncomplete = () => {
                resolve(updatedState);
            };

            transaction.onerror = () => {
                reject(transaction.error);
            };

            transaction.onabort = () => {
                reject(transaction.error);
            };
        });
    }


    // 8. 합성 테스트 기록만 초기화
    static async resetReplay() {

        const db = await this.open();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [this.REPLAY_STORE, this.STATE_STORE],
                "readwrite"
            );

            transaction
                .objectStore(this.REPLAY_STORE)
                .clear();

            transaction
                .objectStore(this.STATE_STORE)
                .delete("replay");

            transaction.oncomplete = () => {
                resolve(true);
            };

            transaction.onerror = () => {
                reject(transaction.error);
            };

            transaction.onabort = () => {
                reject(transaction.error);
            };
        });
    }
}
