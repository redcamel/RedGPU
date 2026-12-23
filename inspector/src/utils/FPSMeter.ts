export interface FPSStats {
    fps: number;
    avgFps: number;
    low1Fps: number;
    low01Fps: number;
    frameTime: string;
}

/**
 * [KO] FPS 및 프레임 타임 통계를 계산하는 순수 클래스입니다.
 * [EN] Pure class that calculates FPS and frame time statistics.
 */
export class FPSMeter {
    #previousTimeStamp: number = 0;
    #frameCount: number = 0;
    #frameTimesRaw: number[] = [];
    #recentFrameTimes: number[] = [];

    readonly #maxFrameTimeBuffer = 1200;
    readonly #recentFrameTimeWindow = 10;
    readonly #initializationFrames = 60;

    /**
     * [KO] 새로운 타임스탬프를 기반으로 통계를 업데이트합니다.
     * [EN] Updates statistics based on a new timestamp.
     */
    update(currentTime: number): FPSStats | null {
        if (currentTime === 0) return null;

        if (this.#frameCount === 0) {
            this.#previousTimeStamp = currentTime;
            this.#frameCount++;
            return null;
        }

        const deltaTime = currentTime - this.#previousTimeStamp;
        this.#previousTimeStamp = currentTime;
        this.#frameCount++;

        const safeFrameTime = Math.min(Math.max(deltaTime, 0.1), 1000);

        if (this.#frameCount > this.#initializationFrames) {
            this.#frameTimesRaw.push(safeFrameTime);
            if (this.#frameTimesRaw.length > this.#maxFrameTimeBuffer) {
                this.#frameTimesRaw.shift();
            }
        }

        this.#recentFrameTimes.push(safeFrameTime);
        if (this.#recentFrameTimes.length > this.#recentFrameTimeWindow) {
            this.#recentFrameTimes.shift();
        }

        const avgRecent =
            this.#recentFrameTimes.reduce((a, b) => a + b, 0) / this.#recentFrameTimes.length;
        const fps = Math.round(1000 / avgRecent);

        const stats: FPSStats = {
            fps,
            avgFps: 0,
            low1Fps: 0,
            low01Fps: 0,
            frameTime: `${safeFrameTime.toFixed(2)}ms`
        };

        if (this.#frameTimesRaw.length >= 100) {
            const sorted = [...this.#frameTimesRaw].sort((a, b) => b - a);
            const total = sorted.length;

            const avgTotal = this.#frameTimesRaw.reduce((a, b) => a + b, 0) / total;
            stats.avgFps = Math.round(1000 / avgTotal);

            const low1Count = Math.max(1, Math.ceil(total * 0.01));
            const low1Avg = sorted.slice(0, low1Count).reduce((a, b) => a + b, 0) / low1Count;
            stats.low1Fps = Math.round(1000 / low1Avg);

            const low01Count = Math.max(1, Math.ceil(total * 0.001));
            const low01Avg = sorted.slice(0, low01Count).reduce((a, b) => a + b, 0) / low01Count;
            stats.low01Fps = Math.round(1000 / low01Avg);
        }

        return stats;
    }

    /**
     * [KO] 수집된 프레임 통계를 초기화합니다.
     * [EN] Resets collected frame statistics.
     */
    reset(): void {
        this.#previousTimeStamp = 0;
        this.#frameCount = 0;
        this.#frameTimesRaw.length = 0;
        this.#recentFrameTimes.length = 0;
    }
}
