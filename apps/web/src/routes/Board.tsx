import { useState } from "react";
import { Link, useParams } from "react-router";
import {
    closestCorners,
    DndContext,
    DragOverlay,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
    type DragOverEvent,
    type DragStartEvent,
} from '@dnd-kit/core';

import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

import { ApiError } from "../lib/api";

import { useBoard, useMoveCard, type BoardData } from "../lib/board";

import { finalPlace, layoutFrom, movetoColumn, reorderInColumn, type Layout } from "../lib/order";

import { BoardColumn, Cardview } from "./BoardColumn";



export function Board() {
    const {id} = useParams()
    const board = useBoard(id!);

    if(board.isPending) return <p className="p-8 text-gray-500">Loading...</p>
    if(board.isError){
        const notFound = board.error instanceof ApiError && board.error.status === 404;
        return (
            <main>
                <p className="p-8">
                    {notFound ? 'This board does not exist, or your not in the workspace' : 'Could not load board'}
                </p>
                <Link to="/" className="mt-4 inline-block text-sm text-blue-600">Back to your boards</Link>
            </main>
        );
    }
    return <BoardView data={board.data}/>
}

type Drag = {cardID: string; dropped: boolean; layout: Layout; base:BoardData};

function BoardView({data}: {data:BoardData}) {
    const moveCard = useMoveCard(data.board.id);
    const [drag, setDrag] = useState<Drag | null>(null);
    const sensors = useSensors(
        useSensor(PointerSensor, {activationConstraint: {distance:5}}),
        useSensor(KeyboardSensor,{coordinateGetter:sortableKeyboardCoordinates}),
    );
    if(drag?.dropped && drag.base !== data) setDrag(null);

    const canEdit = data.role !== 'viewer';
    const cards = new Map(data.cards.map((card) => [card.id, card]));
    const layout = drag?.layout?? layoutFrom(data.columns, data.cards);
    const activateCard = drag && !drag.dropped ? cards.get(drag.cardID) : undefined;
    
    function onDragStart({active}: DragStartEvent){
        setDrag({cardID: String(active.id), dropped: false, layout: layoutFrom(data.columns, data.cards), base:data});
    }

    function onDragOver({active, over}: DragOverEvent){
        if(!over) return;

        const dragged = active.rect.current.translated;
        const below = dragged !== null && dragged.top > over.rect.top + over.rect.height;

        setDrag((d) =>{
            if(!d) return d;
            const next = movetoColumn(d.layout, d.cardID, String(over.id), below);
            return next === d.layout ? d: {...d, layout: next};
        });
    }
    function onDragEnd({over}:DragEndEvent){
        if(!drag || !over) {
            setDrag(null);
            return;
        }
        const finalLayout = reorderInColumn(drag.layout, drag.cardID, String(over.id));
        const place = finalPlace(finalLayout, drag.cardID, cards);
        if(!place){
            setDrag(null);
            return;

        }
        setDrag({...drag, dropped:true, layout:finalLayout, base:data});
        moveCard.mutate({cardId:drag.cardID, ...place});
    }
    return (
        <main className="flex h-screen flex-col">
            <header className="flex items-center gap-4 border-b px-6 py-3">
                <Link to="/" className="text-sm text-blue-600">&larr;</Link>
                <h1 className="text-lg font-semibold">{data.board.name}</h1>
                {!canEdit && <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">View</span>}
            </header>
            {moveCard.isError && (
                <p role="alert" className="bg-red-50 px-6 py-2 text-sm text-red-700">
                    Couldn't move that card: {moveCard.error.message}
                </p>
            )}
            <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDragEnd={onDragEnd}
            onDragCancel={() => setDrag(null)}
            >
        <div className="flex flex-1 items-start gap-4 overflow-x-auto bg-gray-50 p-6">
           {data.columns.map((column) => (
            <BoardColumn
              key={column.id}
              boardId={data.board.id}
              column={column}
              // flatMap skips any id that has no card (returns [] for it)
              cards={(layout[column.id] ?? []).flatMap((id) => cards.get(id) ?? [])}
              canEdit={canEdit}
            />
          ))}
        </div>
          {/* {The copy of the card that follow the PointerSensor} */}
            <DragOverlay>{activateCard ? <Cardview card={activateCard} lifted/> : null} </DragOverlay>
        </DndContext>   
        </main>
    );
}