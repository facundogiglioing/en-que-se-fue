import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { shiftIndex } from "../utils";
import AddPurchaseAction from "./AddPurchaseAction";
import DeleteLastStatementAction from "./DeleteLastStatementAction";
import UploadStatementAction from "./UploadStatementAction";

type HeaderProps = {
  totalForPeriod: number;
  selectedPeriodLabel: string;
  cardId: string;
  selectedIndex: number;
  consumptionPeriodLabel?: string;
};

export default function TransactionHeader({
  totalForPeriod,
  selectedPeriodLabel,
  cardId,
  selectedIndex,
  consumptionPeriodLabel,
}: HeaderProps) {
  const formattedTotal = totalForPeriod.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const Actions = () => {
    const basePath =
      cardId && cardId !== "0" ? `/admin/cards/${cardId}` : "/admin/cards";
    const prevIndex = shiftIndex(selectedIndex, -1);
    const nextIndex = shiftIndex(selectedIndex, 1);

    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Link
          aria-label="Mes anterior"
          className="rounded border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
          href={`${basePath}/${prevIndex}`}
        >
          <ChevronLeft size={14} />
        </Link>
        <span className="whitespace-nowrap rounded bg-slate-50 px-2 py-1.5 text-center text-xs font-medium text-slate-700">
          {selectedPeriodLabel}
        </span>
        <Link
          aria-label="Mes siguiente"
          className="rounded border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
          href={`${basePath}/${nextIndex}`}
        >
          <ChevronRight size={14} />
        </Link>
        <AddPurchaseAction cardId={cardId} selectedIndex={selectedIndex} />
        <UploadStatementAction
          cardId={cardId}
          selectedIndex={selectedIndex}
          selectedPeriodLabel={selectedPeriodLabel}
        />
        <DeleteLastStatementAction cardId={cardId} />
      </div>
    );
  };

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-3 py-2.5">
      <div>
        <h2 className="text-sm font-semibold text-slate-800">Movimientos</h2>
        <p className="mt-1 text-xs text-slate-500">
          Total:{" "}
          <span className="font-mono font-semibold text-slate-800">
            {formattedTotal}
          </span>
        </p>
        {consumptionPeriodLabel && (
          <p className="mt-1 text-xs text-amber-700">
            Mes vencido: consumos de {consumptionPeriodLabel}
          </p>
        )}
      </div>
      <Actions />
    </div>
  );
}
