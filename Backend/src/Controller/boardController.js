import prisma from "../Prisma/client.js";
import {getBoardForUser, getWorkspaceIfMember} from "../utils/access.js"
import { serverError } from "../utils/serverError.js";

export const createBoard = async(req,res) => {
    try{
        const {title, workspaceId} = req.body

        const workspace = await getWorkspaceIfMember(workspaceId, req.user.id)

        if(!workspace){
            return res.status(404).json({ message: "Workspace not found" })
        }


        const board = await prisma.board.create({
            data: {
                title,
                workspaceId,
                columns:{
                    create:[
                        {
                            title:"Todo",
                            position:1
                        },
                        {
                            title:"Doing",
                            position:2
                        },
                        {
                            title:"Done",
                            position:3
                        }
                    ]
                }
            },

            include:{
                columns:true
            }
        })

        res.status(201).json(board)
    }catch(err){
        serverError(res, err)
    }
}

export const getBoards = async(req,res) => {
    try{
        const {workspaceId} = req.params

        const workspace = await getWorkspaceIfMember(workspaceId, req.user.id)

        if(!workspace){
            return res.status(404).json({ message: "Workspace not found" })
        }

        const boards = await prisma.board.findMany({
            where:{
                workspaceId: Number(workspaceId)
            }, include:{
                columns:{
                    include:{
                        _count: {
                            select:{
                                tasks:true
                            }
                        }
                    }
                }
            }
        })
        const boardsWithTaskCount = boards.map((board) => ({
            ...board,
            taskCount: board.columns.reduce(
                (total, column) => total + column._count.tasks,
                0
            )
        }))
        
        res.status(200).json(boardsWithTaskCount)
        
    }catch(err){
        serverError(res, err)
    }
}

export const getSingleBoard = async(req,res) => {
    try{
            const {boardId} = req.params

            const access = await getBoardForUser(boardId, req.user.id)

            if(!access){
                return res.status(404).json({ message: "Board not found" })
            }

            res.status(200).json({ ...access.board, isOwner: access.isOwner })
        
        }catch(err){
            serverError(res, err)
        }
}


export const deleteBoard = async(req,res) => {
    try{
        const {boardId} = req.params

        const access = await getBoardForUser(boardId, req.user.id)

        if(!access){
            return res.status(404).json({ message: "Board not found" })
        }

        if(!access.isOwner){
            return res.status(403).json({ message: "Only the workspace owner can delete boards" })
        }

        await prisma.board.delete({
            where:{
                id: Number(boardId)
            }
        })

        res.status(200).json({
            message:"Board deleted successfully"
        })
    }catch(err){
        serverError(res, err)
    }
}