import { arrayMove } from "@dnd-kit/sortable";
import { generateKeyBetween } from "fractional-indexing";
import type { Card, Column } from "./board";

export type Layout = Record<string, string[]>;


export const byPosition = (a: { position: string}, b:{position: string}) => 
    a.position < b.position ? -1 : a.position > b.position ? 1 : 0;

export function layoutFrom(columns: Column[], cards: Card[]): Layout {
    const layout: Layout = Object.fromEntries(columns.map((columns) => [columns.id, []]));
    for ( const card of [...cards].sort(byPosition)) layout[card.columnId]?.push(card.id);
    return layout
}

export function columnOf(layout: Layout, id: string) {
    if(id in layout) return id;
    return Object.keys(layout).find((columnId) => layout[columnId]!.includes(id));
}

export function movetoColumn(layout: Layout, cardId: string, overId: string, below: boolean): Layout {
    const from = columnOf(layout, cardId);
    const to = columnOf(layout, overId);
    if(!from || !to || from === to) return layout;

    const target = layout[to]!;
    const overIndex = target.indexOf(overId);
    const index = overIndex === -1 ? target.length : overIndex + (below ? 1 : 0);
    return {
        ...layout,
        [from]: layout[from]!.filter((id) => id !== cardId),
        [to]: [...target.slice(0, index), cardId, ...target.slice(index)],
    };
}

export function reorderInColumn(layout: Layout, cardId: string, overId:string): Layout {
    const columnId = columnOf(layout, cardId);
    if(!columnId || columnOf(layout, overId) !== columnId) return layout;

    const ids = layout[columnId];
    const from = ids.indexOf(cardId);
    const to =  ids.indexOf(overId);
    if(to === -1 || from === to) return layout;
    return{...layout, [columnId]: arrayMove(ids, from, to)};

}

export function finalPlace(layout: Layout, cardId: string, cards: Map<string, Card>) {
    const columnId = columnOf(layout, cardId);
    const card = cards.get(cardId);
    if(!columnId || !card) return null;

    const ids = layout[columnId]!;
    const i = ids.indexOf(cardId);

    const before = cards.get(ids[i - 1]!)?.position ?? null;
    const after = cards.get(ids[i + 1]!)?.position ?? null;

    const unchanged = card.columnId === columnId && 
    (before === null || before <card.position) && 
    (after === null || card.position < after);

    if(unchanged) return null;

    return {columnId, position: generateKeyBetween(before, after)};
}
