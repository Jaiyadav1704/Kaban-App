import prisma from "../Prisma/client.js";
import { getTaskForUser } from "../utils/access.js";
import { serverError } from "../utils/serverError.js";

export const createComment = async(req,res) => {
    try{
        const {message, taskId} = req.body

        if(!message || !message.trim()){
            return res.status(400).json({ message: "Comment cannot be empty" })
        }

        const id = Number(taskId)

        if(!Number.isInteger(id)){
            return res.status(400).json({ message: "Invalid task id" })
        }

        const access = await getTaskForUser(id, req.user.id)

        if(!access){
            return res.status(404).json({ message: "Task not found" })
        }

        const comment = await prisma.comment.create({
            data:{
                message,
                taskId: id,
                userId: req.user.id
            },
            include:{
                user: { select: { id: true, name: true } }
            }
        })

        res.status(201).json(comment)
    }catch(err){
        serverError(res, err)
    }
}

export const getComments = async(req,res) => {
    try{
        const id = Number(req.params.taskId)

        if(!Number.isInteger(id)){
            return res.status(400).json({ message: "Invalid task id" })
        }

        const access = await getTaskForUser(id, req.user.id)

        if(!access){
            return res.status(404).json({ message: "Task not found" })
        }

        const comments = await prisma.comment.findMany({
            where:{ taskId: id },
            include:{
                user: { select: { id: true, name: true } }
            },
            orderBy:{ createdAt:"desc" }
        })

        res.status(200).json(comments)
    }catch(err){
        serverError(res, err)
    }
}