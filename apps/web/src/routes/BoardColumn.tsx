import { useState, type SubmitEvent } from "react";
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useCreateCard, type Card, type Column } from "../lib/board";


type Props = { boardId: string; column: Column;  cards: Card[]; canEdit: boolean};

export function BoardColumn ({ boardId, column, cards, canEdit}: Props) {
    const { setNodeRef } = useDroppable({id: column.id});
    return (
        <section className="flex w-72 shrink-0 flex-col rounded-lg bg-gray-100 p-3">
            <h2 className="mb-3 flex items-center justify-between text-sm font-semibold text-gray-700">
                {column.name}
            </h2>
            <SortableContext items={cards.map((cards) => cards.id)} strategy={verticalListSortingStrategy}>
                <div ref={setNodeRef} className="flex min-h-12 flex-col gap-2">
                {cards.map((card) => (
                    <SortableCard key={card.id} card={card} disabled={!canEdit} />
                ))}
                </div>

            </SortableContext>
            {canEdit && <AddCard boardId ={boardId} columnId={column.id}/>}
        </section>
    )
}

function SortableCard ({card, disabled}: {card: Card; disabled: boolean}) {
    const {attributes, listeners, setNodeRef, transform, transition, isDragging} = useSortable ({
        id: card.id,
        disabled,
    });

    return (
        <div
        ref={setNodeRef}
        style={{
            transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` :undefined,
            transition,
        }} 
        className={isDragging ? 'opacity-40': disabled ? '': 'cursor-grab'}
        {...attributes}
        {...listeners}
        >
            <Cardview card={card}/>

        </div>
    )
}

export function Cardview({card, lifted = false}: {card: Card; lifted?:boolean})
{
    return (
        <div className={`rounded-md border bg-white p-3 text-sm ${lifted ? 'cursor-grabbing shadow-lg' : 'shadow-sm'}`}>
            {card.title}
        </div>
    )
}

function AddCard({ boardId, columnId }: { boardId: string; columnId: string }) {
    const createCard = useCreateCard(boardId);
    const [title, setTitle] = useState('');

    function onSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        if(!title.trim() || createCard.isPending) return;
        createCard.mutate({ columnId, title}, {onSuccess: () => setTitle('')});
    }

    return(
        <form onSubmit={onSubmit} className="mt-3">
            <input 
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="+ Add a card"
            maxLength={200}
            className="w-full rounded border bg-white px-2 py-1.5 text-sm"
            />
            {createCard.isError && <p className="mt-1 text-xs text-red-600">{createCard.error.message}</p>}
        </form>
    );
}
