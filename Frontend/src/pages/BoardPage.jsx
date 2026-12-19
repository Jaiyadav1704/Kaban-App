import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../api/axios.js";
import Column from "../component/Column.jsx";
import CreateTask from "../component/CreatePage.jsx";

function BoardPage(){
    const {boardId} = useParams()
    const navigate = useNavigate()
    
    const [board, setBoard] = useState(null)
    const [columns, setColumns] = useState([])
    const [tasks, setTasks] = useState([])

    const [search, setSearch] = useState("")
    const [priorityFilter, setPriorityFilter] = useState("All")
    const [showCreate, setShowCreate] = useState(false)
    const [members, setMembers] = useState([])
    const [loading, setLoading] = useState(true)
    const [slow, setSlow] = useState(false)
    // Phones show one column at a time. null means "the first column".
    const [activeColumnId, setActiveColumnId] = useState(null)

    const fetchMembers = async(workspaceId) => {
        try{
            const response = await api.get(`/workspaces/get-members/${workspaceId}`)
            setMembers(response.data.map((member) => member.user))
        }catch(error){
            console.log(error)
        }
    }

    const fetchBoard = async() => {
        try{
            const response = await api.get(`/boards/get-single-board/${boardId}`)
            setBoard(response.data)
            await fetchMembers(response.data.workspaceId)
        }catch(error){
            console.log(error)
        }
    }
    
    const fetchColumns = async() => {
        try{
            const response = await api.get(
                `/columns/get-columns/${boardId}`
            )
            setColumns(response.data)
        }catch(error){
            console.log(error)
        }
    }

    const fetchTasks = async() => {
        try{
            const response = await api.get(
                `/tasks/get-tasks/${boardId}`
            )
            setTasks(response.data)
        }catch(error){
            console.log(error)
        }
    }

    const moveTask = async(taskId, columnId) => {
        try {
            const response = await api.put(`/tasks/move-task/${taskId}`, 
                {
                    columnId: Number(columnId),
                
                }
            )

            setTasks((prev) => 
                prev.map((task)=>
                    task.id == taskId ? response.data : task
                )
            )

        }catch(error){
            console.log(error)
        }
    }

    // Load everything at once and show the loader until all of it finishes
    useEffect(() => {
        const loadAll = async() => {
            setLoading(true)
            await Promise.all([
                fetchBoard(),
                fetchColumns(),
                fetchTasks()
            ])
            setLoading(false)
        }
        loadAll()
    },[boardId])

    // Show a "waking up" message if loading takes longer than 3 seconds
    useEffect(() => {
        if(!loading){
            setSlow(false)
            return
        }
        const timer = setTimeout(() => setSlow(true), 3000)
        return () => clearTimeout(timer)
    },[loading])

    const addTask = (newTask) => {
    setTasks((prev) => [...prev,newTask]);
    }

    // Same as addTask, but also closes the create modal once done.
    const handleTaskCreated = (newTask) => {
        addTask(newTask)
        setShowCreate(false)
    }

    const deleteTask = (taskId) => {
        setTasks((prev) => prev.filter((task) => task.id !== taskId));
    }

    const updateTask = (updatedTask) => {
        setTasks((prev) => prev.map((task) => task.id === updatedTask.id ? updatedTask : task));
    }

    const filterTasks = tasks.filter((task) => {
        const searchText = search.toLowerCase()

        const matchesSearch = task.title.toLowerCase().includes(searchText) || (task.description || "").toLowerCase().includes(searchText) 
        const matchesPriority = priorityFilter === "All" || String(task.priority).toLowerCase() === priorityFilter.toLowerCase() 
        
        return matchesSearch && matchesPriority
    })

    const currentColumnId = activeColumnId ?? columns[0]?.id
    const taskCountFor = (columnId) =>
        filterTasks.filter((task) => task.columnId === columnId).length

    if(loading){
        return(
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 px-6 text-center">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600"></div>
                <p className="text-sm text-gray-500">
                    {slow
                        ? "Waking up the server, this can take a few seconds..."
                        : "Loading board..."}
                </p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-50">

            <div className="px-5 py-6 sm:px-10 sm:py-8 border-b border-gray-200 bg-white">
                <button
                    onClick={() => navigate(-1)}
                    className="text-sm text-gray-500 hover:text-blue-600 transition mb-2"
                >
                    ‹ Back to boards
                </button>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight break-words">
                    {board?.title}
                </h1>
                <p className="text-sm text-gray-500 mt-1">
                    {tasks.length} tasks across {columns.length} columns
                </p>
            </div>

            <div className="p-5 sm:p-10">

                <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
                    <div className="flex w-full gap-3 sm:w-auto">
                        <input 
                        type="text" 
                        placeholder="Search tasks..." 
                        value={search} onChange={(e) => setSearch(e.target.value)} 
                        className="border border-gray-300 p-2 rounded min-w-0 flex-1 sm:w-64 sm:flex-none focus:outline-none focus:border-blue-400" /> 
                        
                        <select 
                        value={priorityFilter} 
                        onChange={(e) => setPriorityFilter(e.target.value)} 
                        className="border border-gray-300 p-2 rounded focus:outline-none focus:border-blue-400" > 
                            <option value="All">All Priorities</option> 
                            <option value="High">High</option> 
                            <option value="Medium">Medium</option> 
                            <option value="Low">Low</option> 
                        </select> 
                    </div>

                    <button
                        onClick={() => setShowCreate(true)}
                        className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2 rounded-lg transition"
                    >
                        + Add Task
                    </button>
                </div>

                {/* Phones only: pick which column to look at */}
                <div role="group" aria-label="Columns" className="mb-5 flex gap-1 rounded-xl bg-gray-100 p-1 md:hidden">
                    {columns.map((column) => {
                        const isActive = column.id === currentColumnId
                        return (
                            <button
                                key={column.id}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() => setActiveColumnId(column.id)}
                                className={`flex-1 rounded-lg px-2 py-2 text-sm font-medium transition ${
                                    isActive ? "bg-white text-blue-700 shadow-sm" : "text-gray-600"
                                }`}
                            >
                                {column.title}
                                <span className="ml-1.5 text-xs text-gray-400">{taskCountFor(column.id)}</span>
                            </button>
                        )
                    })}
                </div>

                <div className="flex flex-col md:flex-row">
                    {columns.map((column, index) => {
                        const isActive = column.id === currentColumnId
                        const isLast = index === columns.length - 1
                        return (
                            <div
                                key={column.id}
                                className={`min-w-0 md:flex-1 md:px-6 ${isActive ? "block" : "hidden md:block"} ${index === 0 ? "md:pl-0" : ""} ${isLast ? "md:pr-0" : "md:border-r md:border-gray-200"}`}
                            >
                                <Column 
                                column={column}
                                columns={columns}
                                users={members}
                                canDelete= {board?.isOwner?? false}
                                tasks={filterTasks
                                    .filter((task) => task.columnId === column.id)
                                        .sort((a, b) => {
                                            const priorityOrder = {
                                                high: 1,
                                                medium: 2,
                                                low: 3
                                            }

                                            const pa = priorityOrder[String(a.priority).toLowerCase()] ?? 2
                                            const pb = priorityOrder[String(b.priority).toLowerCase()] ?? 2

                                            const priorityDifference = pa - pb

                                            if (priorityDifference !== 0) {
                                                return priorityDifference
                                            }

                                            return a.position - b.position
                                        })
                                }
                                onTaskDeleted={deleteTask}
                                onTaskUpdated={updateTask}
                                onTaskMoved={moveTask}
                                />
                            </div>
                        )
                    })}
                </div>
            </div>

            {showCreate && (
                <div
                    onClick={() => setShowCreate(false)}
                    className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative w-full max-w-md rounded-2xl bg-white shadow-xl"
                    >
                        <button
                            onClick={() => setShowCreate(false)}
                            className="absolute top-4 right-4 z-10 text-gray-400 hover:text-gray-800 text-xl leading-none"
                            aria-label="Close"
                        >
                            ×
                        </button>

                        <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-7">
                            <h3 className="text-lg font-semibold mb-1 pr-8">New task</h3>
                            <p className="text-sm text-gray-500 mb-5">
                                Fill in the details and assign it to a column.
                            </p>

                            <CreateTask
                                columns={columns}
                                users={members}
                                onTaskCreated={handleTaskCreated}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default BoardPage;