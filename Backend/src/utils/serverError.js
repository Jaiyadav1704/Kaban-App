export const serverError = (res, err) => {
    console.error(err)  
    return res.status(500).json({ message: "Something went wrong. Please try again." }) 
}