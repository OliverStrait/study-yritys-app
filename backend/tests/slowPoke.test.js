import { afterEach, describe, expect, it, vi } from "vitest";
import { SlowPoke } from "../data_fetchers/slowPoke.js";

describe("SlowPoke", () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("generates short pauses within the configured bounds", () => {
        const slowPoke = new SlowPoke(10, 20);

        expect(slowPoke.short_pause).toHaveLength(12);
        expect(slowPoke.short_pause.every((pause) => pause >= 10 && pause <= 20)).toBe(true);
        expect(slowPoke.timeouts.length).toBeGreaterThanOrEqual(8);
        expect(slowPoke.timeouts.length).toBeLessThanOrEqual(20);
        expect(slowPoke.timeouts.every((pause) => pause >= 10 && pause <= 20)).toBe(true);
    });

    it("runs queued callbacks one at a time with a delay between them", async () => {
        vi.useFakeTimers();
        const slowPoke = new SlowPoke(10, 20);
        const firstResolver = vi.fn();
        const secondResolver = vi.fn();
        const firstCallback = vi.fn().mockResolvedValue("first result");
        const secondCallback = vi.fn().mockResolvedValue("second result");

        slowPoke.timeouts = [10];
        slowPoke.push(firstCallback, firstResolver);
        slowPoke.push(secondCallback, secondResolver);

        const run = slowPoke.start();
        await vi.advanceTimersByTimeAsync(0);

        expect(firstCallback.mock.calls.length + secondCallback.mock.calls.length).toBe(1);
        expect(firstResolver.mock.calls.length + secondResolver.mock.calls.length).toBe(1);
        expect(slowPoke._lock).toBe(true);

        await vi.advanceTimersByTimeAsync(9);
        expect(firstCallback.mock.calls.length + secondCallback.mock.calls.length).toBe(1);

        await vi.advanceTimersByTimeAsync(1);
        await run;

        expect(firstCallback).toHaveBeenCalledOnce();
        expect(secondCallback).toHaveBeenCalledOnce();
        expect(firstResolver).toHaveBeenCalledWith("first result");
        expect(secondResolver).toHaveBeenCalledWith("second result");
        expect(slowPoke.fetch_quoe).toHaveLength(0);
        expect(slowPoke._lock).toBe(false);
    });

    it("does not start a second worker while a callback is pending", async () => {
        const slowPoke = new SlowPoke();
        let finishCallback;
        const callback = vi.fn(() => new Promise((resolve) => {
            finishCallback = resolve;
        }));
        const resolver = vi.fn();
        const log = vi.spyOn(console, "log").mockImplementation(() => { });

        slowPoke.push(callback, resolver);
        const run = slowPoke.start();

        expect(slowPoke.start()).toBeUndefined();
        expect(callback).toHaveBeenCalledOnce();
        expect(slowPoke._lock).toBe(true);

        finishCallback("done");
        await run;

        expect(resolver).toHaveBeenCalledWith("done");
        expect(slowPoke._lock).toBe(false);
        expect(log).toHaveBeenCalledWith("fetch not starting. lock: ", undefined);
    });
});