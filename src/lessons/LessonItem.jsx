import { Link } from "react-router-dom"

function LessonItem(props) {
    if (props.search && !props.title.toLowerCase().includes(props.search.toLowerCase()) && !props.description.toLowerCase().includes(props.search.toLowerCase())) {
        return null
    }

    return (
        <Link to={`/lessons/${props.title}`}>
            <div className="bg-white rounded-2xl p-5 mb-3 flex flex-col border border-gray-200">
                <h4 className="text-indigo-500 text-2xl font-bold">{props.title}</h4>
                <p className="text-gray-500">{props.description}</p>
            </div>
        </Link>
    )
}

export default LessonItem