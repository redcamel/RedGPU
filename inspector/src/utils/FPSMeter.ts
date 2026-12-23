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
    #lastSafeFrameTime: number = 0;

    readonly #maxFrameTimeBuffer = 1200;
    readonly #recentFrameTimeWindow = 10;
    readonly #initializationFrames = 60;

    readonly #frameTimesRaw: Float64Array = new Float64Array(1200);
    #rawHead: number = 0;
    #rawCount: number = 0;
    #rawSum: number = 0;

    readonly #recentFrameTimes: Float64Array = new Float64Array(10);
    #recentHead: number = 0;
    #recentCount: number = 0;
    #recentSum: number = 0;

    readonly #sortScratch: Float64Array = new Float64Array(1200);

    /**
     * [KO] 매 프레임 O(1) 비용·Zero-GC로 프레임 델타만 링 버퍼에 기록합니다.
     * [EN] Records a single frame delta into fixed ring buffers in O(1) with zero heap allocation.
     */
    recordFrame(currentTime: number): boolean {
        if (currentTime === 0) return false;

        if (this.#frameCount === 0) {
            this.#previousTimeStamp = currentTime;
            this.#frameCount++;
            return false;
        }

        const deltaTime = currentTime - this.#previousTimeStamp;
        this.#previousTimeStamp = currentTime;
        this.#frameCount++;

        const safeFrameTime = Math.min(Math.max(deltaTime, 0.1), 1000);
        this.#lastSafeFrameTime = safeFrameTime;

        if (this.#frameCount > this.#initializationFrames) {
            if (this.#rawCount === this.#maxFrameTimeBuffer) {
                this.#rawSum -= this.#frameTimesRaw[this.#rawHead];
            } else {
                this.#rawCount++;
            }
            this.#frameTimesRaw[this.#rawHead] = safeFrameTime;
            this.#rawSum += safeFrameTime;
            this.#rawHead = (this.#rawHead + 1) % this.#maxFrameTimeBuffer;
        }

        if (this.#recentCount === this.#recentFrameTimeWindow) {
            this.#recentSum -= this.#recentFrameTimes[this.#recentHead];
        } else {
            this.#recentCount++;
        }
        this.#recentFrameTimes[this.#recentHead] = safeFrameTime;
        this.#recentSum += safeFrameTime;
        this.#recentHead = (this.#recentHead + 1) % this.#recentFrameTimeWindow;

        return true;
    }

    /**
     * [KO] 누적된 링 버퍼 샘플로부터 현재 FPS 및 1%/0.1% Low 통계를 계산합니다.
     * [EN] Computes current FPS and 1%/0.1% low statistics from accumulated ring-buffer samples.
     */
    getStats(): FPSStats | null {
        if (this.#recentCount === 0) return null;

        const avgRecent = this.#recentSum / this.#recentCount;
        const fps = Math.round(1000 / avgRecent);

        const stats: FPSStats = {
            fps,
            avgFps: 0,
            low1Fps: 0,
            low01Fps: 0,
            frameTime: `${this.#lastSafeFrameTime.toFixed(2)}ms`
        };

        const total = this.#rawCount;
        if (total >= 100) {
            const view = this.#sortScratch.subarray(0, total);
            view.set(this.#frameTimesRaw.subarray(0, total));
            view.sort();

            const avgTotal = this.#rawSum / total;
            stats.avgFps = Math.round(1000 / avgTotal);

            // Ascending sort: largest frame times (worst FPS) are at the tail
            const low1Count = Math.max(1, Math.ceil(total * 0.01));
            let low1Sum = 0;
            for (let i = total - low1Count; i < total; i++) {
                low1Sum += view[i];
            }
            stats.low1Fps = Math.round(1000 / (low1Sum / low1Count));

            const low01Count = Math.max(1, Math.ceil(total * 0.001));
            let low01Sum = 0;
            for (let i = total - low01Count; i < total; i++) {
                low01Sum += view[i];
            }
            stats.low01Fps = Math.round(1000 / (low01Sum / low01Count));
        }

        return stats;
    }

    /**
     * [KO] 새로운 타임스탬프를 기록하고 즉시 통계를 계산하여 반환합니다.
     * [EN] Records a new timestamp and immediately returns computed statistics.
     */
    update(currentTime: number): FPSStats | null {
        if (!this.recordFrame(currentTime)) return null;
        return this.getStats();
    }

    /**
     * [KO] 수집된 프레임 통계를 초기화합니다.
     * [EN] Resets collected frame statistics.
     */
    reset(): void {
        this.#previousTimeStamp = 0;
        this.#frameCount = 0;
        this.#lastSafeFrameTime = 0;
        this.#rawHead = 0;
        this.#rawCount = 0;
        this.#rawSum = 0;
        this.#recentHead = 0;
        this.#recentCount = 0;
        this.#recentSum = 0;
    }
}
