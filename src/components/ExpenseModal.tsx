"use client";

import { type FormEvent, useState, useTransition } from "react";
import { createExpense, deleteExpense, updateExpense } from "@/actions/expense";
import type { Expense } from "@/types";
import { Input } from "./base/Input";
import { Categories } from "./Categories";
import { DayPicker } from "./DayPicker";
import { Sheet } from "./Sheet";

type Props = {
  expense?: Expense;
  onClose: () => void;
};

export function ExpenseModal({ expense, onClose }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [operation, setOperation] = useState<"save" | "delete">("save");

  function close() {
    if (!pending) onClose();
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    setError(null);
    setOperation("save");
    startTransition(async () => {
      try {
        if (expense) {
          await updateExpense(expense.id, formData);
        } else {
          await createExpense(formData);
        }
        onClose();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo guardar el gasto fijo. Reintentá.",
        );
      }
    });
  }

  function remove() {
    if (!expense || pending) return;
    if (
      !window.confirm(
        `¿Eliminar "${expense.name}"? También se eliminarán sus pagos registrados. Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }
    setError(null);
    setOperation("delete");
    startTransition(async () => {
      try {
        await deleteExpense(expense.id);
        onClose();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudo eliminar el gasto fijo. Reintentá.",
        );
      }
    });
  }

  return (
    <Sheet
      side="center"
      title={expense ? "Editar gasto fijo" : "Nuevo gasto fijo"}
      description={
        expense
          ? "Editá los datos del gasto recurrente. Los importes de pagos confirmados no se modifican."
          : "Completá los datos del nuevo gasto recurrente."
      }
      onClose={close}
    >
      <form onSubmit={save} className="py-5">
        <fieldset disabled={pending} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-4">
              <Input
                id="name"
                name="name"
                label="Nombre"
                defaultValue={expense?.name}
                required
              />
              <Categories value={expense?.category} />
              <Input
                id="electronicPaymentCode"
                name="electronicPaymentCode"
                label="Código de pago electrónico"
                defaultValue={expense?.electronicPaymentCode}
              />
            </div>
            <div className="space-y-4">
              <DayPicker defaultValue={expense?.dueDate} />
              <Input
                id="amount"
                name="amount"
                label="Monto estimado"
                type="number"
                step="0.01"
                defaultValue={expense?.estimatedAmount}
                required
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="text-xs text-danger-text">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-4">
            {expense && (
              <button
                type="button"
                onClick={remove}
                className="mr-auto rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-danger-text hover:bg-red-50 disabled:opacity-50"
              >
                {pending && operation === "delete"
                  ? "Eliminando..."
                  : "Eliminar gasto"}
              </button>
            )}
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {pending && operation === "save"
                ? "Guardando..."
                : expense
                  ? "Guardar cambios"
                  : "Crear gasto"}
            </button>
          </div>
        </fieldset>
      </form>
    </Sheet>
  );
}
