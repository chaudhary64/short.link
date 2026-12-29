import { createPortal } from "react-dom";
import Hint from "../ui/Hint";
import { useMemo, useRef, useState, useCallback, useEffect } from "react";
import { ResponsiveChoropleth } from "@nivo/geo";
import { scaleQuantize } from "d3-scale";
import { geoMercator } from "d3-geo";
import { feature } from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import { buildCountryNameToCode } from "../../utils/countryCodes";
import CountryFlag from "./CountryFlag";
import { LuExpand, LuMinus, LuPlus } from "react-icons/lu";

const RAMP = [1, 2, 3, 4, 5].map(i => "var(--map-" + i + ")");

function positionReading(event) {
  const frame = event.currentTarget;
  const bounds = frame.getBoundingClientRect();
  frame.style.setProperty("--map-x", `${event.clientX - bounds.left}px`);
  frame.style.setProperty("--map-y", `${event.clientY - bounds.top}px`);
}

function featureBounds(f) {
  const g = f.geometry;
  const rings = g.type === "Polygon" ? g.coordinates : g.coordinates.flat();
  let minLon = 180;
  let maxLon = -180;
  let minLat = 90;
  let maxLat = -90;
  for (const ring of rings) {
    let prev = null;
    for (const [lon0, lat] of ring) {
      let lon = lon0;
      if (prev !== null) {
        while (lon - prev > 180) lon -= 360;
        while (lon - prev < -180) lon += 360;
      }
      prev = lon;
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }
  return [minLon, minLat, maxLon, maxLat];
}

const WorldMapChart = ({ countries = [] }) => {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(100);
  const [baseScale, setBaseScale] = useState(100);
  const [translation, setTranslation] = useState([0.5, 0.5]);
  const [baseTranslation, setBaseTranslation] = useState([0.5, 0.5]);
  const interactedRef = useRef(false);

  const worldFeatures = useMemo(() => {
    const fc = feature(worldAtlas, worldAtlas.objects.countries);
    return fc.features
      .filter((f) => f.properties?.name !== "Antarctica")
      .map((f) => ({ ...f, id: f.properties.name }));
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const fit = () => {
      const w = wrap.clientWidth || 600;
      const h = wrap.clientHeight || 340;
      if (w <= 16 || h <= 16) return;
      const projection = geoMercator().fitExtent(
        [
          [8, 8],
          [w - 8, h - 8],
        ],
        { type: "FeatureCollection", features: worldFeatures },
      );
      const next = Math.max(30, Math.round(projection.scale()));
      const [px, py] = projection.translate();
      const nextTranslation = [px / w, py / h];
      setBaseScale((prev) => (prev === next ? prev : next));
      setBaseTranslation((prev) =>
        prev[0] === nextTranslation[0] && prev[1] === nextTranslation[1]
          ? prev
          : nextTranslation,
      );
      if (!interactedRef.current) {
        setScale((prev) => (prev === next ? prev : next));
        setTranslation((prev) =>
          prev[0] === nextTranslation[0] && prev[1] === nextTranslation[1]
            ? prev
            : nextTranslation,
        );
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [worldFeatures]);

  const data = useMemo(() => {
    const byCode = new Map();
    for (const c of countries) {
      const code = String(c?.country ?? "")
        .toUpperCase()
        .trim();
      if (!/^[A-Z]{2}$/.test(code) || !(c.clicks > 0)) continue;
      byCode.set(code, (byCode.get(code) ?? 0) + (c.clicks ?? 0));
    }
    return byCode;
  }, [countries]);

  const nameToCode = useMemo(
    () => buildCountryNameToCode(worldFeatures),
    [worldFeatures],
  );
  const codeToName = useMemo(() => {
    const m = new Map();
    for (const [name, code] of nameToCode) m.set(code, name);
    return m;
  }, [nameToCode]);

  const nameToBounds = useMemo(() => {
    const m = new Map();
    for (const f of worldFeatures) m.set(f.properties.name, featureBounds(f));
    return m;
  }, [worldFeatures]);


  const chartData = useMemo(
    () =>
      [...data.entries()]
        .filter(([code]) => codeToName.has(code))
        .map(([code, value]) => ({ id: codeToName.get(code), value })),
    [data, codeToName],
  );

  const maxClicks = Math.max(...chartData.map(row => row.value), 1);
  const colorScale = useMemo(() => {
    const colors = RAMP.slice(-Math.min(maxClicks, RAMP.length));
    return scaleQuantize().domain([1, maxClicks + 1]).range(colors);
  }, [maxClicks]);

  const legendRanges = colorScale.range().map(color => {
    const [low, high] = colorScale.invertExtent(color);
    const from = Math.ceil(low).toLocaleString();
    const to = (Math.ceil(high) - 1).toLocaleString();
    return { color, label: from === to ? from : from + "–" + to };
  });

  const onFeatureClick = useCallback(
    (feature) => {
      const name = feature?.properties?.name;
      const b = nameToBounds.get(name);
      const wrap = wrapRef.current;
      if (!b || !wrap) return;
      const w = wrap.clientWidth || 600;
      const h = wrap.clientHeight || 340;
      const [mx, my] = geoMercator().scale(1).translate([0, 0])([
        (b[0] + b[2]) / 2,
        (b[1] + b[3]) / 2,
      ]);
      const spanLon = Math.max(b[2] - b[0], 1);
      const nextScale = Math.max(
        baseScale,
        Math.min(baseScale * 24, (0.4 * w * 360) / (spanLon * 2 * Math.PI)),
      );
      interactedRef.current = true;
      setTranslation([0.5 - (nextScale * mx) / w, 0.5 - (nextScale * my) / h]);
      setScale(nextScale);
    },
    [nameToBounds, baseScale],
  );

  const zoomBy = (factor) => {
    const nextScale = Math.max(baseScale, Math.min(baseScale * 24, scale * factor));
    const ratio = nextScale / scale;
    interactedRef.current = nextScale !== baseScale;
    // Scale about the visible center, including after selecting a country.
    setTranslation(nextScale === baseScale
      ? baseTranslation
      : translation.map(value => 0.5 + (value - 0.5) * ratio));
    setScale(nextScale);
  };
  const resetView = useCallback(() => {
    interactedRef.current = false;
    setScale(baseScale);
    setTranslation(baseTranslation);
  }, [baseScale, baseTranslation]);

  const tooltip = useCallback(
    ({ feature }) => {
      const name = feature?.properties?.name;
      const code = nameToCode.get(name);
      const value = feature?.value;
      // Nivo centers its tooltip even at the edges of the clipped map panel.
      return createPortal(
        <div role="tooltip" className="map-reading g-hint flex flex-col gap-0.5">
          <span className="font-semibold flex items-center gap-1.5">
            <CountryFlag code={code} className="w-4 h-3" />
            {name}
          </span>
          {value != null ? (
            <span className="text-xs text-[var(--ink-inverse)]">
              {Number(value).toLocaleString()}{" "}
              {Number(value) === 1 ? "click" : "clicks"}
            </span>
          ) : (
            <span className="text-xs text-[var(--ink-inverse)]">Outside this list</span>
          )}
        </div>,
        wrapRef.current,
      );
    },
    [nameToCode],
  );

  return (
    <div className="w-full">
      <div
        className="relative map-frame"
        ref={wrapRef}
        onPointerDown={positionReading}
        onPointerMove={positionReading}
      >
        <div className="analytics-map">
          <ResponsiveChoropleth
            data={chartData}
            features={worldFeatures}
            match="id"
            domain={[1, maxClicks + 1]}
            colors={colorScale}
            unknownColor="var(--surface-3)"
            borderWidth={0.6}
            borderColor="var(--surface)"
            projection="mercator"
            projectionScale={scale}
            projectionTranslation={translation}
            enableGraticule={false}
            tooltip={tooltip}
            onClick={onFeatureClick}
          />
        </div>

        <div className="absolute right-2.5 top-2.5 z-10 flex flex-col overflow-hidden rounded-lg border border-[var(--line-2)] bg-[var(--surface)] shadow-lg">
          <Hint text="Zoom in">
            <button
              type="button"
              onClick={() => zoomBy(1.6)}
              className="flex h-8 w-8 items-center justify-center text-[var(--ink-3)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] cursor-pointer focus-visible:ring-[3px] focus-visible:ring-[var(--accent)]/25 focus-visible:outline-none"
              aria-label="Zoom in"
            >
              <LuPlus className="w-3.5 h-3.5" />
            </button>
          </Hint>
          <Hint text="Zoom out">
            <button
              type="button"
              onClick={() => zoomBy(1 / 1.6)}
              className="flex h-8 w-8 items-center justify-center border-t border-[var(--line)] text-[var(--ink-3)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] cursor-pointer focus-visible:ring-[3px] focus-visible:ring-[var(--accent)]/25 focus-visible:outline-none"
              aria-label="Zoom out"
            >
              <LuMinus className="w-3.5 h-3.5" />
            </button>
          </Hint>
          <Hint text="Reset map view">
            <button
              type="button"
              onClick={resetView}
              className="flex h-8 w-8 items-center justify-center border-t border-[var(--line)] text-[var(--ink-3)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)] cursor-pointer focus-visible:ring-[3px] focus-visible:ring-[var(--accent)]/25 focus-visible:outline-none"
              aria-label="Reset map view"
            >
              <LuExpand className="w-3 h-3" />
            </button>
          </Hint>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2" aria-label="Click ranges">
          {chartData.length > 0 && legendRanges.map((r, i) => (
            <div key={i} className="flex items-center gap-1">
              <div
                className="w-3 h-3 rounded-sm"
                style={{ backgroundColor: r.color }}
              />
              <span className="text-xs text-[var(--ink-3)]">{r.label}</span>
            </div>
          ))}
        </div>
        <span className="text-[11px] tabular-nums text-[var(--ink-3)]">
          {chartData.length > 0
            ? "Select a country to zoom. Unshaded areas have no data in this list."
            : "No mapped locations in this period."}
        </span>
      </div>
    </div>
  );
};

export default WorldMapChart;
