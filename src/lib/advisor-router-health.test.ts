import {afterEach, describe, expect, it, vi} from "vitest";
import {AdvisorRouterHealth} from "./advisor-router-health";

afterEach(() => vi.useRealTimers());

describe("chat router cooldown", () => {
  it("allows only one recovery probe and reopens after a failed probe", () => {
    vi.useFakeTimers();
    const health = new AdvisorRouterHealth();
    health.acquire()!(false);
    health.acquire()!(false);
    expect(health.acquire()).toBeNull();
    vi.advanceTimersByTime(30_000);
    const probe = health.acquire()!;
    expect(health.acquire()).toBeNull();
    probe(false);
    expect(health.acquire()).toBeNull();
    vi.advanceTimersByTime(30_000);
    health.acquire()!(true);
    const first = health.acquire()!;
    const second = health.acquire()!;
    expect(health.acquire()).toBeNull();
    first(true);
    first(true);
    const third = health.acquire()!;
    expect(health.acquire()).toBeNull();
    second(true);
    third(true);
  });

  it("does not let an older in-flight success close a newly opened circuit", () => {
    const health = new AdvisorRouterHealth();
    const old = health.acquire()!;
    health.acquire()!(false);
    health.acquire()!(false);
    old(true);
    expect(health.acquire()).toBeNull();
  });
});
