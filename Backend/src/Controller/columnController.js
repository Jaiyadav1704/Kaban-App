import prisma from "../Prisma/client.js";
import { getBoardForUser } from "../utils/access.js";
import { serverError } from "../utils/serverError.js";


export const getColumn = async(req,res) => {
    try{
        const id = Number(req.params.boardId)

        if(!Number.isInteger(id)){
            return res.status(400).json({ message: "Invalid board id" })
        }

        const access = await getBoardForUser(id, req.user.id)

        if(!access){
            return res.status(404).json({ message: "Board not found" })
        }

        const columns = await prisma.column.findMany({
            where : { boardId: id },
            orderBy:{ position:"asc" }
        })

        res.status(200).json(columns)
    }catch(err){
        serverError(res, err)
    }
}