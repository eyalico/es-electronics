"use client";

import { useState } from "react";
import type { DayTotal } from "./data";

const money = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const shortDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("he-IL", { day: "numeric", month: "numeric" });
const longDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" });

// One series, so one hue and no legend. Bars run oldest to newest from left to right, like a time axis.
export default function SalesChart({ days }: { days: DayTotal[] }) {
  const [active, setActive] = useState<number | null>(null);
  const width = 640;
  const height = 220;
  const pad = { top: 12, right: 8, bottom: 26, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const max = Math.max(...days.map((day) => day.total), 1);
  const step = niceStep(max / 3);
  const top = Math.ceil(max / step) * step;
  const ticks = [0, step, step * 2, step * 3].filter((tick) => tick <= top);
  const slot = plotW / days.length;
  const barW = Math.min(22, slot - 2);
  const y = (value: number) => pad.top + plotH - (value / top) * plotH;
  const hovered = active === null ? null : days[active];

  return <div className="adm-chart" dir="ltr">
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="מכירות לפי יום בשבועיים האחרונים" onMouseLeave={() => setActive(null)}>
      {ticks.map((tick) => <g key={tick}>
        <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} className={tick === 0 ? "adm-axis" : "adm-gridline"} />
        <text x={pad.left - 8} y={y(tick) + 4} textAnchor="end" className="adm-tick">{money.format(tick)}</text>
      </g>)}
      {days.map((day, index) => {
        const x = pad.left + index * slot + (slot - barW) / 2;
        const h = Math.max(0, y(0) - y(day.total));
        const r = Math.min(4, h, barW / 2);
        return <g key={day.date}>
          {h > 0 && <path className={`adm-bar${active === index ? " is-active" : ""}`} d={`M${x},${y(0)} V${y(0) - h + r} Q${x},${y(0) - h} ${x + r},${y(0) - h} H${x + barW - r} Q${x + barW},${y(0) - h} ${x + barW},${y(0) - h + r} V${y(0)} Z`} />}
          {(index % 2 === days.length % 2 || index === days.length - 1) && <text x={x + barW / 2} y={height - 8} textAnchor="middle" className="adm-tick">{shortDate(day.date)}</text>}
          <rect x={pad.left + index * slot} y={pad.top} width={slot} height={plotH} fill="transparent" onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)} tabIndex={0} aria-label={`${longDate(day.date)}: ${money.format(day.total)}`} />
        </g>;
      })}
    </svg>
    {hovered && active !== null && <div className="adm-tooltip" dir="rtl" style={{ left: `${((pad.left + (active + 0.5) * slot) / width) * 100}%` }}>
      <span>{longDate(hovered.date)}</span><b>{money.format(hovered.total)}</b>
    </div>}
    <table className="adm-sr-only"><caption>מכירות לפי יום</caption><tbody>{days.map((day) => <tr key={day.date}><th>{longDate(day.date)}</th><td>{money.format(day.total)}</td></tr>)}</tbody></table>
  </div>;
}

function niceStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  const scaled = raw / power;
  return (scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10) * power;
}
