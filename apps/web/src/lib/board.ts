import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateBoardInput, CreateCardInput, CreateWorkspaceInput, MoveCardInput } from "@relay/shared";
import { api } from "./api";
import { meKey } from "./auth";

export type Role = 'owner' | 'member' | 'viewer';
export type boardSummary = {id: string; name: string};
export type Column = {id: string; name: string; position: string};
export type Card = {
    id: string;
    columnId: string;
    title: string;
    description: string | null;
    assigneeId: string | null;
    dueDate: string | null;
    position: string;
    version: number;
};

export type BoardData = {
    board: {id: string; name: string; workspaceId: string};
    role: Role;
    columns: Column[];
    cards: Card[];
};

const boardsKey = (workspaceId: string) => ['workspaces', workspaceId, 'boards'];
const boardKey = (boardId: string) => ['boards', boardId];

export function useCreateWorkspace() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: CreateWorkspaceInput) => 
        api<{ workspace: {id: string}}>('/workspaces', {method: 'POST', body: input}),
        onSuccess:() => queryClient.invalidateQueries({queryKey: meKey}),
    });
}

export function useBoards(workspaceId: string) {
    return useQuery({
        queryKey: boardsKey(workspaceId),
        queryFn: () => api<{boards: boardSummary[]}>(`/workspaces/${workspaceId}/boards`),
    });
}

export function useCreateBoard(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: CreateBoardInput) => 
        api<{board: boardSummary}>(`/workspaces/${workspaceId}/boards`, {method: 'POST', body: input}),
        onSuccess: () => queryClient.invalidateQueries({queryKey: boardsKey(workspaceId)}),
    });
}

export function useBoard(boardId: string) {
    return useQuery({
        queryKey: boardKey(boardId),
        queryFn:() => api<BoardData>(`/boards/${boardId}`),
    });
}


export function useCreateCard(boardId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: CreateCardInput) => 
            api<{card: Card}>(`/boards/${boardId}/cards`, {method: 'POST', body: input}),
        onSuccess: ({card}) => 
            queryClient.setQueryData<BoardData>(boardKey(boardId), (old) => old && {...old, cards: [...old.cards, card]}),
     
    });
}

type MoveVars = MoveCardInput & {cardId: string};

export function useMoveCard(boardId: string) {
    const queryClient = useQueryClient();
    const key = boardKey(boardId);
    return useMutation({
        mutationFn: ({cardId, ...body}: MoveVars) => 
        api<{card: Card}>(`/cards/${cardId}/move`, {method: 'PATCH', body}),

        onMutate: async ({ cardId, columnId, position}) => {
            await queryClient.cancelQueries({queryKey: key});
            const previous = queryClient.getQueryData<BoardData>(key);
            queryClient.setQueryData<BoardData>(key, (old) => old && {
                ...old,
                cards: old.cards.map((c) => (c.id === cardId ? {...c, columnId, position}: c)),
            });
            return {previous};
        },
        onError: (_err, _vers, context) => {
            if(context?.previous) queryClient.setQueryData(key, context.previous);
        },
        onSettled: () => queryClient.invalidateQueries({queryKey: key}),
    });
}