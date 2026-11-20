import prisma from "../Prisma/client.js"

const memberFilter = (userId) => ({
    OR: [
        { ownerId: userId },
        { members: { some: { userId } } }
    ]
})

// Workspace the user owns or belongs to, else null.
export const getWorkspaceIfMember = (workspaceId, userId) =>
    prisma.workspace.findFirst({
        where: { id: Number(workspaceId), ...memberFilter(userId) }
    })

// { board, isOwner } if the user has access to the board's workspace, else null.
export const getBoardForUser = async (boardId, userId) => {
    const board = await prisma.board.findFirst({
        where: { id: Number(boardId), workspace: memberFilter(userId) },
        include: { workspace: { select: { ownerId: true } } }
    })

    if (!board) return null
    return { board, isOwner: board.workspace.ownerId === userId }
}

// { task, isOwner } if the user has access to the task's workspace, else null.
export const getTaskForUser = async (taskId, userId) => {
    const task = await prisma.task.findFirst({
        where: {
            id: Number(taskId),
            column: { board: { workspace: memberFilter(userId) } }
        },
        include: {
            column: {
                include: {
                    board: {
                        include: { workspace: { select: { ownerId: true } } }
                    }
                }
            }
        }
    })

    if (!task) return null
    return { task, isOwner: task.column.board.workspace.ownerId === userId }
}

// The board that owns this column, if the user has access to it, else null.
export const getBoardByColumnIfMember = (columnId, userId) =>
    prisma.board.findFirst({
        where: {
            columns: { some: { id: Number(columnId) } },
            workspace: memberFilter(userId)
        }
    })

// True if userId owns the workspace or is a member of it.
export const isWorkspaceMember = async (workspaceId, userId) =>
    Boolean(await getWorkspaceIfMember(workspaceId, userId))