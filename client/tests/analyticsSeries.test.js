import test from "node:test";
import assert from "node:assert/strict";
import { clickChange, trafficSeries, linkGrowth, linkTrend } from "../src/utils/analyticsSeries.js";

test("daily counts include empty dates across daylight saving changes", () => {
  for (const [start, end] of [["2026-03-07", "2026-03-09"], ["2026-10-31", "2026-11-02"]]) {
    const points = trafficSeries([{ date: end, clicks: 9, visitors: 4 }], start, end);
    assert.deepEqual(points.map(p => p.clicks), [0, 0, 9]);
    assert.deepEqual(points.map(p => p.visitors), [0, 0, 4]);
    assert.equal(new Set(points.map(p => p.label)).size, 3);
  }
});

test("single-day and zero-traffic ranges keep the correct dates", () => {
  const [day] = trafficSeries([], "2026-04-01", "2026-04-01");
  assert.equal(day.period, "Apr 1, 2026");
  assert.equal(day.clicks, 0);
  assert.equal(day.visitors, 0);
  assert.equal(trafficSeries([], "2026-01-01", "2026-03-31").length, 90);
});

test("custom ranges average daily visitors and count partial weeks correctly", () => {
  const points = trafficSeries([
    { date: "2025-12-31", clicks: 500 },
    { date: "2026-01-01", clicks: 14, visitors: 7 },
    { date: "2026-04-03", clicks: 3, visitors: 1 },
    { date: "2026-04-04", clicks: 500 },
  ], "2026-01-01", "2026-04-03");
  assert.equal(points.length, 14);
  assert.equal(points[0].clicks, 2);
  assert.equal(points[0].visitors, 1);
  assert.equal(points.at(-1).days, 2);
  assert.equal(points.at(-1).clicks, 1.5);
  assert.equal(points.at(-1).visitors, 0.5);
});

test("long ranges stay bounded and include every calendar day", () => {
  const points = trafficSeries([], "2023-01-01", "2026-12-31");
  assert.ok(points.length <= 92);
  assert.equal(points.reduce((n, p) => n + p.days, 0), 1461);
});

test("click trends use adjacent calendar windows even on grouped charts", () => {
  const rows = [
    { date: "2026-12-17", clicks: 100 },
    { date: "2026-12-18", clicks: 4 },
    { date: "2026-12-25", clicks: 6 },
  ];
  assert.equal(clickChange(rows, "2026-12-31", 7), 50);
  assert.equal(clickChange([], "2026-12-31", 7), null);
  assert.equal(clickChange(rows, "2027-01-07", 7), -100);
});

test("link growth distinguishes new traffic, missing comparisons and losses", () => {
  assert.equal(linkGrowth(0, 0), null);
  assert.equal(linkGrowth(3, undefined), null);
  assert.equal(linkGrowth(3, 0), "New");
  assert.equal(linkGrowth(0, 3), -100);
  assert.equal(linkGrowth(9, 6), 50);
  assert.equal(linkGrowth(6, 6), 0);
});

test("link trends include inactive days and preserve totals across long ranges", () => {
  const daily = [{ date: "2026-03-08", clicks: 3 }, { date: "2026-03-09", clicks: 5 }];
  assert.deepEqual(linkTrend(daily, "2026-03-07", "2026-03-10"), [0, 3, 5, 0]);
  const year = linkTrend(daily, "2026-01-01", "2026-12-31");
  assert.equal(year.length, 60);
  assert.equal(year.reduce((a, b) => a + b), 8);
});
