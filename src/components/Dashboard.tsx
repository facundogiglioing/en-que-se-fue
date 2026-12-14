"use client";

import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Pencil,
  Plus,
} from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { confirmCardPayment } from "@/actions/cardPayment";
import { confirmExpensePayment } from "@/actions/payment";
import {
  type DashboardData,
  formatDashboardMoney,
  getMonthlyPayments,
  getMonthlyTotals,
  type MonthlyPayment,
} from "@/lib/dashboard";
import { shiftMonthYear } from "@/lib/utils";
import type { Expense } from "@/types";
import { CategoryIcon } from "./CategoryIcon";
import { ExpenseModal } from "./ExpenseModal";
import {
  type ModalData,
  PaymentConfirmModal,
  paymentModalData,
} from "./PaymentConfirmModal";
import { PaymentGrid } from "./PaymentGrid";
import { Tabs } from "./Tabs";

type Props = DashboardData & {
  currentYear: number;
  currentMonthIdx: number;
  currentDay: number;
};
type Filter = "all" | "pending" | "paid";

const filters: { id: Filter; label: string }[] = [
  { id: "pending", label: "Pendiente" },
  { id: "paid", label: "Confirmados" },
  { id: "all", label: "Todos" },
];

function periodLabel(month: number, year: number) {
  return new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month, 1));
}

function PaymentRow({
  row,
  month,
  year,
  today,
  isProjection,
  onManage,
  expense,
  onEditExpense,
}: {
  row: MonthlyPayment;
  month: number;
  year: number;
  today: number;
  isProjection: boolean;
  onManage: () => void;
  expense?: Expense;
  onEditExpense: (expense: Expense) => void;
}) {
  const [editing, setEditing] = useState(row.amount === null);
  const [amount, setAmount] = useState(row.amount?.toFixed(2) ?? "");
  const [error, setError] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<"copied" | "error" | null>(null);
  const [pending, startTransition] = useTransition();
  const confirming = useRef(false);
  const copyStatusTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const amountValue = editing ? Number(amount) : row.amount;
  const validAmount =
    amountValue !== null &&
    Number.isFinite(amountValue) &&
    amountValue >= 0 &&
    (!editing || amount.trim() !== "");
  const noDebt = row.type === "card" && row.amount !== null && row.amount <= 0;
  const dueLabel =
    row.isPaid || isProjection || noDebt
      ? `Día ${row.dueDay}`
      : row.dueDay < today
        ? `Venció el ${row.dueDay}`
        : row.dueDay === today
          ? "Vence hoy"
          : `Día ${row.dueDay}`;

  function confirm() {
    if (confirming.current) return;
    if (!validAmount || amountValue === null) {
      setError("Ingresá un monto válido, mayor o igual a cero.");
      return;
    }
    confirming.current = true;
    setError(null);
    startTransition(async () => {
      try {
        if (row.type === "expense") {
          await confirmExpensePayment(row.entityId, month, year, amountValue);
        } else {
          await confirmCardPayment(row.entityId, month, year, amountValue);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo confirmar el pago. Reintentá.",
        );
      } finally {
        confirming.current = false;
      }
    });
  }

  async function copyPaymentCode() {
    if (!row.paymentCode) return;
    try {
      await navigator.clipboard.writeText(row.paymentCode);
      if (copyStatusTimeout.current) clearTimeout(copyStatusTimeout.current);
      setCopyStatus("copied");
      copyStatusTimeout.current = setTimeout(() => {
        setCopyStatus(null);
        copyStatusTimeout.current = null;
      }, 5000);
    } catch {
      if (copyStatusTimeout.current) clearTimeout(copyStatusTimeout.current);
      copyStatusTimeout.current = null;
      setCopyStatus("error");
    }
  }

  useEffect(
    () => () => {
      if (copyStatusTimeout.current) clearTimeout(copyStatusTimeout.current);
    },
    [],
  );

  return (
    <tr className="grid grid-cols-[minmax(0,1fr)_auto] items-center border-b border-slate-100 text-sm hover:bg-slate-50/60 sm:table-row sm:h-8 sm:text-xs">
      <th
        scope="row"
        className="col-span-2 px-3 pt-3 pb-1 text-left font-normal sm:py-0.5"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-slate-400">
            {row.type === "card" ? (
              <CreditCard size={16} />
            ) : (
              <CategoryIcon category={row.detail} size={16} />
            )}
          </span>
          <div className="min-w-0">
            <span
              title={row.name}
              className="block truncate font-semibold text-slate-800 sm:max-w-52"
            >
              {row.name}
            </span>
            <p className="text-xs text-slate-400 sm:hidden">{row.detail}</p>
          </div>
        </div>
      </th>
      <td className="hidden px-3 py-0.5 text-slate-500 sm:table-cell">
        {row.detail}
      </td>
      <td className="col-span-2 px-3 pb-1 text-xs sm:py-0.5">
        <span className="mr-2 font-medium text-slate-400 sm:hidden">
          Código de pago
        </span>
        {row.paymentCode ? (
          <button
            type="button"
            aria-label={`Copiar código de pago de ${row.name}`}
            title={row.paymentCode}
            onClick={copyPaymentCode}
            className="max-w-40 truncate text-left align-middle font-mono text-slate-700 underline decoration-transparent underline-offset-2 transition hover:text-primary-text hover:decoration-current"
          >
            {row.paymentCode}
          </button>
        ) : (
          <span className="font-mono text-slate-700">—</span>
        )}
        {copyStatus === "copied" && (
          <span role="status" className="ml-2 text-xs text-success-text">
            Copiado
          </span>
        )}
        {copyStatus === "error" && (
          <span role="alert" className="ml-2 text-xs text-danger-text">
            No se pudo copiar el código.
          </span>
        )}
      </td>
      <td className="px-3 py-1 whitespace-nowrap text-xs sm:py-0.5">
        <span
          className={`inline-block rounded px-1.5 py-0.5 ${!row.isPaid && !isProjection && !noDebt && row.dueDay <= today ? "bg-red-50 font-medium text-danger-text" : "text-slate-500"}`}
        >
          {dueLabel}
        </span>
      </td>
      <td className="px-3 py-1 text-right whitespace-nowrap sm:py-0.5">
        {editing && !row.isPaid && !isProjection ? (
          <input
            aria-label={`Monto a pagar de ${row.name}`}
            type="number"
            min="0"
            step="0.01"
            value={amount}
            disabled={pending}
            onChange={(event) => {
              setAmount(event.target.value);
              setError(null);
            }}
            onBlur={confirm}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                confirm();
              }
            }}
            className="w-28 rounded border border-slate-200 px-2 py-1 text-right font-mono text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          />
        ) : (
          <span className="font-mono font-semibold text-slate-800">
            {row.amount === null
              ? "Sin monto"
              : formatDashboardMoney(row.amount)}
          </span>
        )}
        {!row.isPaid && !isProjection && !editing && !noDebt && (
          <button
            type="button"
            aria-label={`Editar monto de ${row.name}`}
            onClick={() => setEditing(true)}
            className="ml-2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
          >
            <Pencil size={13} />
          </button>
        )}
      </td>
      <td className="px-3 pt-1 pb-3 text-xs whitespace-nowrap sm:py-0.5">
        {row.isPaid ? (
          <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-success-text">
            <Check size={12} /> Pagado
          </span>
        ) : (
          <span className="rounded bg-slate-50 px-1.5 py-0.5 text-slate-500">
            {isProjection ? "Proyectado" : noDebt ? "Sin deuda" : "Pendiente"}
          </span>
        )}
      </td>
      <td className="px-3 pt-1 pb-3 text-right sm:py-0.5">
        <div className="flex items-center justify-end gap-1">
          {expense && (
            <button
              type="button"
              aria-label={`Editar gasto fijo ${expense.name}`}
              title="Editar gasto fijo"
              onClick={() => onEditExpense(expense)}
              className="rounded border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
            >
              <Pencil size={13} />
            </button>
          )}
          {row.isPaid ? (
            <button
              type="button"
              onClick={onManage}
              className="whitespace-nowrap rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Gestionar
            </button>
          ) : !isProjection && !noDebt ? (
            <button
              type="button"
              onClick={confirm}
              disabled={pending || !validAmount}
              aria-label={`Confirmar pago de ${row.name}`}
              className="whitespace-nowrap rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-success-text transition hover:bg-success disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? "Guardando..." : "Confirmar pago"}
            </button>
          ) : (
            <span className="text-slate-300">—</span>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-2 max-w-56 text-xs text-danger-text">
            {error}
          </p>
        )}
      </td>
    </tr>
  );
}

export function Dashboard(props: Props) {
  const [view, setView] = useState<"operational" | "annual">("operational");
  const [nextMonth, setNextMonth] = useState(false);
  const [filter, setFilter] = useState<Filter>("pending");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const tableContainer = useRef<HTMLDivElement>(null);
  const [modalData, setModalData] = useState<ModalData | null>(null);
  const [expenseModal, setExpenseModal] = useState<{
    expense?: Expense;
  } | null>(null);
  useEffect(() => {
    if (view !== "operational") return;
    const container = tableContainer.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      if (window.matchMedia("(min-width: 640px)").matches) {
        const header = container.querySelector("thead");
        if (!header) return;
        const availableHeight =
          container.clientHeight - header.getBoundingClientRect().height;
        // Match the compact sm:h-8 rows.
        setPageSize(Math.max(1, Math.floor(availableHeight / 32)));
      } else {
        setPageSize(12);
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [view]);
  const period = shiftMonthYear(
    props.currentMonthIdx,
    props.currentYear,
    nextMonth ? 1 : 0,
  );
  const rows = getMonthlyPayments(props, period.month, period.year);
  const totals = getMonthlyTotals(rows);
  const filtered = rows.filter(
    (row) => filter === "all" || (filter === "paid" ? row.isPaid : !row.isPaid),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const firstRow = (currentPage - 1) * pageSize;
  const visibleRows = filtered.slice(firstRow, firstRow + pageSize);
  return (
    <div className="flex h-full min-h-0 flex-col text-slate-800">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border-primary px-4 pt-3">
        <Tabs
          id="dashboard"
          label="Vistas del tablero"
          tabs={[
            { id: "operational", label: "Este mes" },
            { id: "annual", label: "Histórico / Proyección" },
          ]}
          value={view}
          onChange={setView}
        />
        <div className="flex flex-wrap items-center gap-3 pb-3">
          <span className="flex items-center gap-2 text-xs text-slate-500">
            <CalendarDays size={16} /> {props.currentDay} de{" "}
            {periodLabel(props.currentMonthIdx, props.currentYear)}
          </span>
          <button
            type="button"
            onClick={() => setExpenseModal({})}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus size={14} /> Nuevo gasto fijo
          </button>
        </div>
      </div>

      {view === "annual" ? (
        <section
          role="tabpanel"
          id="dashboard-panel-annual"
          aria-labelledby="dashboard-tab-annual"
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="px-5 py-4 sm:px-8">
            <h2 className="font-semibold">
              Proyección anual {props.currentYear}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Los 12 meses. Seleccioná un importe para gestionar su pago; los
              meses futuros son una proyección.
            </p>
          </div>
          <PaymentGrid {...props} />
        </section>
      ) : (
        <section
          role="tabpanel"
          id="dashboard-panel-operational"
          aria-labelledby="dashboard-tab-operational"
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-slate-50/50 p-3 sm:overflow-hidden"
        >
          <div className="grid shrink-0 gap-2 sm:grid-cols-3">
            {[
              {
                label: "Total del mes",
                amount: totals.total,
                detail: `${rows.length} conceptos`,
                color: "text-slate-900",
              },
              {
                label: "Pagado hasta hoy",
                amount: totals.paid,
                detail: `${totals.paidCount} confirmados`,
                color: "text-success-text",
              },
              {
                label: "Pendiente por pagar",
                amount: totals.pending,
                detail: `${totals.pendingCount} pendientes`,
                color: "text-primary-text",
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 sm:block"
              >
                <p className="text-xs font-medium text-slate-500">
                  {kpi.label}
                </p>
                <p
                  className={`col-start-2 row-span-2 row-start-1 font-mono text-lg font-bold tracking-tight sm:mt-1 lg:text-xl ${kpi.color}`}
                >
                  {formatDashboardMoney(kpi.amount)}
                </p>
                <p className="text-xs text-slate-400 sm:mt-1">{kpi.detail}</p>
              </div>
            ))}
          </div>
          {totals.unknownCount > 0 && (
            <p role="status" className="shrink-0 text-xs text-amber-700">
              {totals.unknownCount} concepto(s) sin monto. Los totales son
              parciales hasta completarlos.
            </p>
          )}
          <div className="flex min-h-80 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white sm:min-h-0">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">
              <h3 className="text-sm font-semibold">
                Gastos del mes{" "}
                <span className="font-normal text-slate-400">
                  ({rows.length})
                </span>
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="flex rounded-lg border border-slate-200 bg-white p-1"
                  role="group"
                  aria-label="Mes a consultar"
                >
                  {[
                    { next: false, label: "Mes actual" },
                    { next: true, label: "Próximo mes" },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.label}
                      aria-pressed={nextMonth === item.next}
                      onClick={() => {
                        setNextMonth(item.next);
                        setPage(1);
                        tableContainer.current?.scrollTo(0, 0);
                      }}
                      className={`rounded px-2 py-1 text-xs font-semibold ${nextMonth === item.next ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-50"}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div
                  className="flex gap-1 rounded-lg bg-slate-100 p-1"
                  role="group"
                  aria-label="Filtrar pagos"
                >
                  {filters.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      aria-pressed={filter === item.id}
                      onClick={() => {
                        setFilter(item.id);
                        setPage(1);
                        tableContainer.current?.scrollTo(0, 0);
                      }}
                      className={`rounded px-2 py-1 text-xs font-semibold ${filter === item.id ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div ref={tableContainer} className="min-h-0 flex-1 overflow-auto">
              <table className="block w-full text-left sm:table">
                <caption className="sr-only">
                  Gastos y tarjetas de {periodLabel(period.month, period.year)}
                </caption>
                <thead className="hidden h-8 bg-slate-50 text-xs text-slate-500 sm:sticky sm:top-0 sm:z-10 sm:table-header-group">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Concepto
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Categoría / Banco
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Código de pago
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Vencimiento
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2 text-right font-medium"
                    >
                      Monto
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Estado
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2 text-right font-medium"
                    >
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody className="block sm:table-row-group">
                  {visibleRows.map((row) => (
                    <PaymentRow
                      key={`${period.year}-${period.month}-${row.key}-${row.isPaid}-${row.amount}`}
                      row={row}
                      month={period.month}
                      year={period.year}
                      today={props.currentDay}
                      isProjection={nextMonth}
                      expense={
                        row.type === "expense"
                          ? props.expenses.find(
                              (expense) => expense.id === row.entityId,
                            )
                          : undefined
                      }
                      onEditExpense={(expense) => setExpenseModal({ expense })}
                      onManage={() =>
                        setModalData(
                          paymentModalData(row, period.month, period.year),
                        )
                      }
                    />
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="px-5 py-12 text-center text-sm text-slate-500">
                  {rows.length === 0
                    ? "Todavía no hay gastos ni consumos de tarjetas para este mes."
                    : filter === "pending"
                      ? "Todo al día. No quedan pagos pendientes."
                      : "No hay pagos para este filtro."}
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-200 px-3 py-1.5 text-xs text-slate-500">
              <span aria-live="polite">
                {filtered.length === 0
                  ? "0 conceptos"
                  : `${firstRow + 1}–${Math.min(firstRow + pageSize, filtered.length)} de ${filtered.length} conceptos`}
              </span>
              <nav
                aria-label="Páginas de gastos"
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  aria-label="Página anterior"
                  disabled={currentPage === 1}
                  onClick={() => {
                    setPage(currentPage - 1);
                    tableContainer.current?.scrollTo(0, 0);
                  }}
                  className="rounded border border-slate-200 p-1 hover:bg-slate-50 disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                <span>
                  {currentPage} / {pageCount}
                </span>
                <button
                  type="button"
                  aria-label="Página siguiente"
                  disabled={currentPage === pageCount}
                  onClick={() => {
                    setPage(currentPage + 1);
                    tableContainer.current?.scrollTo(0, 0);
                  }}
                  className="rounded border border-slate-200 p-1 hover:bg-slate-50 disabled:opacity-30"
                >
                  <ChevronRight size={14} />
                </button>
              </nav>
            </div>
          </div>
        </section>
      )}
      {modalData && (
        <PaymentConfirmModal
          data={modalData}
          onClose={() => setModalData(null)}
        />
      )}
      {expenseModal && (
        <ExpenseModal
          expense={expenseModal.expense}
          onClose={() => setExpenseModal(null)}
        />
      )}
    </div>
  );
}
