import express from "express"
import { getComments, createComment } from "../Controller/commentController.js"
import protect from "../Middleware/authMiddleware.js"
import {validateId} from "../Middleware/validateId.js"

const commentroute = express.Router()

commentroute.param("taskId", validateId)

commentroute.post("/create-comment", protect, createComment)
commentroute.get("/get-comments/:taskId", protect, getComments)

export default commentroute;