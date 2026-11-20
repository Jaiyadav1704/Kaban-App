export const validateId = (req, res, next, value) => {
    if (!/^\d{1,9}$/.test(value)) {
        return res.status(400).json({ message: "Invalid id" })
    }
    next()
}