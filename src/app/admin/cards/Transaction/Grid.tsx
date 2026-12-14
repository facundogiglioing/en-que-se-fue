import { deletePurchase } from "@/actions/creditCard";
import { DeleteButton } from "@/components/base/DeleteButton";
import { CategoryIcon } from "@/components/CategoryIcon";
import type { Transaction } from "@/types";
import { monthsBetween } from "../utils";
import EditPurchaseAction from "./EditPurchaseAction";

type Props = {
  transactions: Transaction[];
  activeCardId: string;
  index: number;
};

export default async function TransactionGrid({
  index,
  transactions,
  activeCardId,
}: Props) {
  return (
    <div className="overflow-x-auto lg:min-h-0 lg:flex-1 lg:overflow-auto">
      <table className="w-full min-w-[42rem] text-left text-xs">
        <caption className="sr-only">
          Movimientos de la tarjeta seleccionada
        </caption>
        <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500">
          <tr className="border-b border-slate-200">
            <th scope="col" className="px-3 py-2 font-medium">
              Descripción
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Categoría
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Inicio
            </th>
            <th scope="col" className="px-3 py-2 text-center font-medium">
              Cuotas
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-right whitespace-nowrap font-medium"
            >
              Monto cuota
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Acciones
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {transactions.length === 0 && (
            <tr>
              <td
                colSpan={6}
                className="px-3 py-12 text-center text-sm text-slate-500"
              >
                <p>Sin movimientos para este período.</p>
              </td>
            </tr>
          )}
          {transactions.map((p) => {
            const installments = Math.max(1, p.installments || 1);
            const startIndex = p.startYear * 100 + (p.startMonth + 1);
            const currentInstallment = monthsBetween(startIndex, index) + 1;
            const installmentAmount = p.totalAmount / installments;

            return (
              <tr
                key={p.id}
                className="h-12 text-slate-500 transition hover:bg-slate-50/60"
              >
                <td className="px-3 py-1.5">
                  <p className="font-semibold text-slate-800">
                    {p.description}
                  </p>
                  <p className="text-xxs text-slate-400 font-mono">
                    ${p.totalAmount.toLocaleString("es-AR")} total
                  </p>
                </td>
                <td className="px-3 py-1.5">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <CategoryIcon size={14} category={p.category} />
                    {p.category}
                  </span>
                </td>
                <td className="px-3 py-1.5 whitespace-nowrap">
                  {p.startMonth + 1}/{p.startYear}
                </td>
                <td className="px-3 py-1.5 text-center">
                  <span className="whitespace-nowrap rounded bg-slate-50 px-1.5 py-0.5 text-slate-600">
                    {installments === 1
                      ? "Mensual"
                      : `${currentInstallment} / ${installments}`}
                  </span>
                </td>
                <td className="px-3 py-1.5 text-right whitespace-nowrap font-mono font-semibold text-slate-800">
                  $
                  {installmentAmount.toLocaleString("es-AR", {
                    minimumFractionDigits: 2,
                  })}
                </td>
                <td className="px-3 py-1.5">
                  <div className="flex items-center justify-end gap-1">
                    <EditPurchaseAction
                      cardId={activeCardId}
                      selectedIndex={index}
                      transaction={p}
                    />
                    <DeleteButton
                      onClick={async () => {
                        "use server";
                        await deletePurchase(p.id);
                      }}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
