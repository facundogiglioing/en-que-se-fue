"use client";
import { useRouter } from "next/navigation";
import type { KeyboardEvent, MouseEvent } from "react";
import { useState } from "react";
import { deleteCard } from "@/actions/creditCard";
import { BankLogo } from "@/components/BankLogo";
import { EntityListItem } from "@/components/EntityListItem";
import { Sheet } from "@/components/Sheet";
import type { CreditCard } from "@/types";
import { HeaderActions, ItemActions } from "./Actions";
import { CardForm } from "./Form";

type CreditCardListProps = {
  id?: string;
  cards: CreditCard[];
  selectedIndex: number;
};

export default function CreditCardList({
  id,
  cards,
  selectedIndex,
}: CreditCardListProps) {
  const router = useRouter();
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);

  const handleEditCard = (
    event: MouseEvent<HTMLButtonElement>,
    card: CreditCard,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    setEditingCard(card);
  };

  const handleDeleteCard = async (
    event: MouseEvent<HTMLButtonElement>,
    selectedCardId: string,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    const confirmed = window.confirm(
      "¿Estás seguro de que deseas eliminar esta tarjeta? Esta acción no se puede deshacer.",
    );
    if (!confirmed) {
      return;
    }
    try {
      ("use server");
      await deleteCard(selectedCardId);
    } catch (error) {
      console.error(error);
      alert(
        "Ocurrió un error al eliminar la tarjeta. Por favor, intenta nuevamente.",
      );
    }
  };

  return (
    <div className="flex min-h-0 flex-col lg:h-full">
      <div className="flex shrink-0 items-center justify-between gap-2 px-1 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">
            Tarjetas{" "}
            <span className="font-normal text-slate-400">({cards.length})</span>
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Seleccioná una tarjeta para ver sus movimientos.
          </p>
        </div>
        <HeaderActions />
      </div>
      <div className="flex min-h-0 flex-col gap-2 lg:overflow-y-auto">
        {!!cards && cards.length === 0 && (
          <p className="rounded-lg border border-slate-200 bg-white px-3 py-6 text-center text-sm text-slate-500">
            No hay tarjetas disponibles.
          </p>
        )}
        {cards?.map((card) => (
          <EntityListItem
            key={card.id}
            className="shrink-0 rounded-lg bg-white p-3 text-sm hover:shadow-none data-active:border-blue-300 data-active:bg-blue-50/50 data-active:shadow-none data-active:ring-0"
            title={`${card.name}`}
            subtitle={`Cierre: ${card.closingDay} -  Vto: ${card.dueDay}`}
            subtitleClassName={
              card.paysInArrears ? "text-amber-600 font-semibold" : undefined
            }
            icon={BankLogo(card.bank, 20)}
            value={card.last4Digits}
            isActive={id === card.id}
            onClick={() => {
              router.push(`/admin/cards/${card.id}/${selectedIndex}`);
            }}
            onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                router.push(`/admin/cards/${card.id}/${selectedIndex}`);
              }
            }}
            actions={
              <ItemActions
                onEdit={(event) => handleEditCard(event, card)}
                onDelete={(event) => handleDeleteCard(event, card.id)}
              />
            }
          />
        ))}
      </div>

      {editingCard && (
        <Sheet
          title="Editar tarjeta"
          description="Actualizá los datos de la tarjeta seleccionada."
          onClose={() => setEditingCard(null)}
        >
          <CardForm
            card={editingCard}
            cardId={id}
            selectedIndex={selectedIndex}
            onCancel={() => setEditingCard(null)}
            onSuccess={() => setEditingCard(null)}
          />
        </Sheet>
      )}
    </div>
  );
}
