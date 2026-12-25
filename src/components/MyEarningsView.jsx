import { useMemo, useState } from "react";
import { formatDateInput, formatHours } from "../lib/time.js";
import {
  DEFAULT_PAYROLL_SETTINGS,
  calculateEmployeePayroll,
  formatEuro,
  formatPeriodLabel,
  getCustomRange,
  getMonthRange,
  getQuickRange,
  normalizePayrollDefaults
} from "../lib/payroll.js";

export default function MyEarningsView({
  month,
  setMonth,
  employee,
  shifts,
  payrollDefaults = DEFAULT_PAYROLL_SETTINGS,
  employeePayConfig = {}
}) {
  const [periodMode, setPeriodMode] = useState("month");
  const initialRange = getMonthRange(month);
  const [customStart, setCustomStart] = useState(
    formatDateInput(initialRange.start)
  );
  const [customEnd, setCustomEnd] = useState(formatDateInput(initialRange.end));

  const normalizedDefaults = useMemo(
    () => normalizePayrollDefaults(payrollDefaults),
    [payrollDefaults]
  );

  const activeRange = useMemo(() => {
    if (periodMode === "month") {
      return getMonthRange(month);
    }
    return getCustomRange(customStart, customEnd);
  }, [periodMode, month, customStart, customEnd]);

  const periodLabel = useMemo(
    () => (activeRange ? formatPeriodLabel(activeRange, periodMode) : ""),
    [activeRange, periodMode]
  );

  const summary = useMemo(() => {
    if (!employee || !activeRange) {
      return null;
    }
    return calculateEmployeePayroll({
      employee,
      shifts,
      range: activeRange,
      employeeConfig: employeePayConfig,
      defaults: normalizedDefaults
    });
  }, [employee, shifts, activeRange, employeePayConfig, normalizedDefaults]);

  function applyQuickRange(preset) {
    const quick = getQuickRange(preset);
    setPeriodMode("custom");
    setCustomStart(formatDateInput(quick.start));
    setCustomEnd(formatDateInput(quick.end));
  }

  return (
    <main className="section-content">
      <div className="section-heading">
        <div>
          <h1>I miei guadagni</h1>
          <p>Riepilogo personale di ore lavorate, turni e compensi</p>
        </div>
      </div>

      {!employee ? (
        <div className="empty-panel">
          <div className="coming-icon">💶</div>
          <h3>Profilo orario non ancora collegato</h3>
          <p>
            Il tuo account non è ancora associato a un profilo dipendente
            nell’orario. Contatta il manager per collegare la tua email.
          </p>
        </div>
      ) : (
        <>
          {/* PERIOD SELECTOR */}
          <div className="payroll-period-bar">
            <div className="payroll-mode-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={periodMode === "month"}
                className={
                  periodMode === "month"
                    ? "payroll-mode-tab active"
                    : "payroll-mode-tab"
                }
                onClick={() => setPeriodMode("month")}
              >
                Mensile
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={periodMode === "custom"}
                className={
                  periodMode === "custom"
                    ? "payroll-mode-tab active"
                    : "payroll-mode-tab"
                }
                onClick={() => setPeriodMode("custom")}
              >
                Periodo personalizzato
              </button>
            </div>

            {periodMode === "month" ? (
              <div className="hours-navigation payroll-month-nav">
                <button
                  type="button"
                  onClick={() =>
                    setMonth(
                      new Date(month.getFullYear(), month.getMonth() - 1, 1)
                    )
                  }
                  aria-label="Mese precedente"
                >
                  ‹
                </button>
                <strong>{periodLabel}</strong>
                <button
                  type="button"
                  onClick={() =>
                    setMonth(
                      new Date(month.getFullYear(), month.getMonth() + 1, 1)
                    )
                  }
                  aria-label="Mese successivo"
                >
                  ›
                </button>
                <button
                  type="button"
                  className="today-button"
                  onClick={() => setMonth(new Date())}
                >
                  Oggi
                </button>
              </div>
            ) : (
              <div className="payroll-custom-controls">
                <div className="payroll-quick-chips">
                  <button
                    type="button"
                    className="payroll-chip"
                    onClick={() => applyQuickRange("this-week")}
                  >
                    Questa settimana
                  </button>
                  <button
                    type="button"
                    className="payroll-chip"
                    onClick={() => applyQuickRange("last-week")}
                  >
                    Settimana scorsa
                  </button>
                  <button
                    type="button"
                    className="payroll-chip"
                    onClick={() => applyQuickRange("last-14-days")}
                  >
                    Ultimi 14 giorni
                  </button>
                  <button
                    type="button"
                    className="payroll-chip"
                    onClick={() => applyQuickRange("last-month")}
                  >
                    Mese scorso
                  </button>
                </div>

                <div className="payroll-date-inputs">
                  <label>
                    Dal
                    <input
                      type="date"
                      value={customStart}
                      onChange={(event) => setCustomStart(event.target.value)}
                    />
                  </label>
                  <label>
                    Al
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(event) => setCustomEnd(event.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {!activeRange || !summary ? (
            <div className="error-message" role="alert">
              Seleziona un intervallo di date valido (la data iniziale deve
              essere precedente o uguale alla data finale).
            </div>
          ) : (
            <>
              {/* PERSONAL EARNINGS HERO & METRICS */}
              <div className="earnings-hero-card">
                <div className="earnings-hero-top">
                  <div>
                    <span className="earnings-hero-label">
                      Guadagno totale · {periodLabel}
                    </span>
                    <strong className="earnings-hero-amount">
                      {formatEuro(summary.subtotal)}
                    </strong>
                  </div>
                  <span className="earnings-scheme-pill">
                    {summary.paySchemeLabel}
                  </span>
                </div>

                <div className="earnings-stats-row">
                  <div className="earnings-stat">
                    <strong>{formatHours(summary.totalMinutes)}</strong>
                    <span>Ore lavorate</span>
                  </div>
                  <div className="earnings-stat">
                    <strong>{summary.workedDays}</strong>
                    <span>
                      {summary.workedDays === 1 ? "Giorno" : "Giorni"}
                    </span>
                  </div>
                  <div className="earnings-stat">
                    <strong>{summary.shiftCount}</strong>
                    <span>
                      {summary.config.payType === "shift"
                        ? `${summary.halfShiftCount} mezzi · ${summary.fullShiftCount} interi`
                        : summary.shiftCount === 1
                          ? "Turno"
                          : "Turni"}
                    </span>
                  </div>
                </div>
              </div>

              {/* WORK BREAKDOWN */}
              <section className="earnings-breakdown-card">
                <div className="earnings-breakdown-header">
                  <h2>Dettaglio turni svolti</h2>
                  <span>
                    {summary.shiftCount}{" "}
                    {summary.shiftCount === 1 ? "turno" : "turni"}
                  </span>
                </div>

                {summary.items.length === 0 ? (
                  <div className="payroll-empty-shifts">
                    Nessun turno registrato nel periodo selezionato.
                  </div>
                ) : (
                  <>
                    {/* Desktop table */}
                    <div className="earnings-desktop-table">
                      <table className="payroll-table">
                        <thead>
                          <tr>
                            <th>Data</th>
                            <th>Orario</th>
                            <th>Reparto</th>
                            <th>Durata</th>
                            <th>Tipo</th>
                            <th className="num">Compenso</th>
                          </tr>
                        </thead>
                        <tbody>
                          {summary.items.map((item) => (
                            <tr key={item.id}>
                              <td>{item.dateLabel}</td>
                              <td>{item.timeRange}</td>
                              <td>{item.department}</td>
                              <td>{item.durationLabel}</td>
                              <td>{item.tierLabel}</td>
                              <td className="num">{formatEuro(item.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Native mobile stacked shift cards */}
                    <div className="earnings-mobile-list">
                      {summary.items.map((item) => (
                        <div className="earnings-shift-item" key={item.id}>
                          <div className="earnings-shift-left">
                            <strong>{item.dateLabel}</strong>
                            <span>
                              {item.timeRange} · {item.durationLabel}
                            </span>
                            <small>{item.department}</small>
                          </div>
                          <div className="earnings-shift-right">
                            <strong>{formatEuro(item.amount)}</strong>
                            <span
                              className={
                                item.tier === "hourly"
                                  ? "payroll-badge hourly"
                                  : "payroll-badge shift"
                              }
                            >
                              {item.tierLabel}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="earnings-breakdown-footer">
                      <span>
                        Totale ({summary.totalHoursLabel})
                      </span>
                      <strong>{formatEuro(summary.subtotal)}</strong>
                    </div>
                  </>
                )}
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}
