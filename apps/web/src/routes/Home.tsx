import { useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useBoards, useCreateBoard, useCreateWorkspace } from "../lib/board";
import { useLogout,useMe ,type Me } from "../lib/auth";




type Workspace = Me['workspaces'][number];
export function Home() {
    const me = useMe();
    const logout = useLogout();

    if(!me.data) return null;

    return(
        <main className="mx-auto max-w-5xl p-8">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold"> Hello, {me.data.user.name}</h1>
                <button onClick={() => logout.mutate()} disabled={logout.isPending} className="rounded border px-3 py-1.5 text-sm">Logout</button>
            </div>
            {me.data.workspaces.map((workspace) => (
                <WorkspaceSection key={workspace.id} workspace={workspace}/>
            ))}
            <NewWorkspace first={me.data.workspaces.length === 0}/>
        </main>

    );
}

function WorkspaceSection({workspace}: {workspace: Workspace}) {
    const boards = useBoards(workspace.id);

    return (
        <section className="mt-10">
            <h2 className="text-lg font-semibold">
            {workspace.name}
            <span className="ml-2 text-xs font-normal text-gray-500">{workspace.role}</span>
            </h2>
            {boards.isPending && <p className="mt-3 text-sm text-gray-500">Loading boards...</p>}
            {boards.isError && <p className="mt-3 text-sm text-red-600">Couldn't load the boards.</p>}

            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {boards.data?.boards.map((board) =>(
                    <Link
                    key={board.id}
                    to={`/boards/${board.id}`}
                    className="flex h-24 items-end rounded-lg bg-blue-600 p-3 font-medium text-white hover:bg-blue-700">
                    {board.name}</Link>
                ))}
                {workspace.role !== 'viewer' && <NewBoard workspaceId={workspace.id} />}

            </div>
        </section>
    );
}

function NewBoard({workspaceId}: {workspaceId: string}) {
    const createBoard = useCreateBoard(workspaceId);
    const navigate = useNavigate();
    const [name, setName] = useState('');

    function onSubmit(e: SubmitEvent<HTMLFormElement>)  {
        e.preventDefault();
        createBoard.mutate({name}, {onSuccess:({board}) => navigate(`/boards/${board.id}`)});
    }
    return (
        <form onSubmit={onSubmit} className="flex h-24 flex-col justify-center gap-1 rounded-lg border-2 border-dashed p-3">
           <input 
           value={name}
           onChange={(e) => setName(e.target.value)}
           placeholder="New board Name"
           className="rounded border px-2 py-1 text-sm"
           />
           {createBoard.isError && <p className="text-xs text-red-600">{createBoard.error.message}</p>}
        </form>
    )
}

function NewWorkspace({first}: {first: boolean}) {
    const createWorkspace = useCreateWorkspace();
    const [name, setName] = useState('');

    function onSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        createWorkspace.mutate({name}, {onSuccess: () => setName('')});
    }
    return (
        <form onSubmit={onSubmit} className="mt-12 max-w-sm space-y-2">
            <h2 className="font-semibold">{first ? 'create your first workspace ':'new workspace'}</h2>
            <div className="flex gap-2"> 
                <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="New workspace Name"
                className="flex-1 rounded border px-3 py-1.5 text-sm" 
                />
                <button
                type="submit"
                disabled={createWorkspace.isPending}
                className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
                >
                Create
                </button>
            </div>
            {createWorkspace.isError && <p className="text-sm text-red-600">{createWorkspace.error.message}</p>}

        </form>
    );

}