import prisma from "../Prisma/client.js";
import {getBoardForUser, getTaskForUser, getBoardByColumnIfMember, isWorkspaceMember} from "../utils/access.js"
import { serverError } from "../utils/serverError.js";

const normalizePriority = (p) => {
    const map = { high: "High", medium: "Medium", low: "Low" };
    return map[String(p).toLowerCase()] || "Medium";
};

export const createTask = async (req, res) => {
    try {
        const {
            title,
            description,
            priority,
            dueDate,
            columnId,
            assigneeId
        } = req.body;

        const targetColumnId = Number(columnId);

        if (!Number.isInteger(targetColumnId) || targetColumnId <= 0) {
            return res.status(400).json({ message: "A valid columnId is required" });
        }

        const board = await getBoardByColumnIfMember(targetColumnId, req.user.id)

        if (!board) {
            return res.status(404).json({ message: "Column not found" });
        }

        if (!title || !title.trim()) {
            return res.status(400).json({ message: "Title is required" });
        }

        const assignee = assigneeId === undefined ? undefined : (assigneeId ? Number(assigneeId) : null)

        if (assignee !== undefined && assignee !== null) {
            const valid = Number.isInteger(assignee) && await isWorkspaceMember(board.workspaceId, assignee)
            if (!valid) {
                return res.status(400).json({ message: "Assignee must be a member of this workspace" });
            }
        }

        // Auto-compute position: append to the end of the target column
        const lastTask = await prisma.task.findFirst({
            where: { columnId: targetColumnId },
            orderBy: { position: "desc" }
        });

        const newPosition = lastTask ? lastTask.position + 1 : 1;

        const task = await prisma.task.create({
            data: {
                title,
                description,
                priority: normalizePriority(priority),
                dueDate,
                position: newPosition,
                columnId: targetColumnId,
                assigneeId: assignee
            }
        });

        res.status(201).json(task);
    } catch(err){
        serverError(res, err)
    }
};

export const getTask = async (req, res) => {
    try {
        const { columnId: boardId } = req.params;

        const access = await getBoardForUser(boardId, req.user.id)

        if (!access) {
            return res.status(404).json({ message: "Board not found" });
        }

        const tasks = await prisma.task.findMany({
            where: {
                column: { boardId: Number(boardId) }
            },
            include: {
                assignee: { select: { id: true, name: true } },
                comments: true
            },
            orderBy: { position: "asc" }
        });

        res.status(200).json(tasks);
    }catch(err){
        serverError(res, err)
    }
};

export const updateTask = async (req, res) => {
    try {
        const { taskId } = req.params;
        const { title, description, priority, dueDate, assigneeId } = req.body;

        const access = await getTaskForUser(taskId, req.user.id)

        if (!access) {
            return res.status(404).json({ message: "Task not found" });
        }

        const assignee = assigneeId === undefined ? undefined : (assigneeId ? Number(assigneeId) : null)

        if (assignee !== undefined && assignee !== null) {
            const valid = Number.isInteger(assignee) &&
                await isWorkspaceMember(access.task.column.board.workspaceId, assignee)
            if (!valid) {
                return res.status(400).json({ message: "Assignee must be a member of this workspace" });
            }
        }

        const updatedTask = await prisma.task.update({
            where: { id: Number(taskId) },
            data: {
                title,
                description,
                priority: priority ? normalizePriority(priority) : undefined,
                dueDate,
                assigneeId:assignee
            }
        });

        res.status(200).json(updatedTask);
    } catch (err) {
        serverError(res, err);
    }
};

export const deleteTask = async (req, res) => {
    try {
        const { taskId } = req.params;

        const access = await getTaskForUser(taskId, req.user.id)

        if (!access) {
            return res.status(404).json({ message: "Task not found" });
        }

        if (!access.isOwner) {
            return res.status(403).json({ message: "Only the workspace owner can delete tasks" });
        }

        await prisma.task.delete({ where: { id: Number(taskId) } });

        res.status(200).json({ message: "Task deleted successfully" });
    }catch(err){
        serverError(res, err)
    }
};

export const moveTask = async (req, res) => {
    try {
        const { taskId } = req.params;
        const { columnId } = req.body;
        const newColumnId = Number(columnId);

        if (!Number.isInteger(newColumnId) || newColumnId <= 0) {
            return res.status(400).json({ message: "A valid columnId is required" });
        }

        const access = await getTaskForUser(taskId, req.user.id)

        if (!access) {
            return res.status(404).json({ message: "Task not found" });
        }

        const sameBoard = await prisma.board.findFirst({
            where: {
                id: access.task.column.boardId,
                columns: { 
                    some: { id: newColumnId } }
            }
        })

        if (!sameBoard) {
            return res.status(400).json({ message: "Column does not belong to this board" });
        }


        // Auto-compute position: append to the end of the target column
        const lastTask = await prisma.task.findFirst({
            where: { columnId: newColumnId },
            orderBy: { position: "desc" }
        });

        const newPosition = lastTask ? lastTask.position + 1 : 1;

        const movedTask = await prisma.task.update({
            where: { id: Number(taskId) },
            data: {
                columnId: newColumnId,
                position: newPosition
            }
        });

        res.status(200).json(movedTask);
    }catch(err){
        serverError(res, err)
    }
};