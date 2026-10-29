function Header(props) {
    // [Daniel] If `search` is true, then display a searchbox, otherwise show the subtitle (if one is specified)
    function Search(cond) {
        if (cond === true) {
            return (
                <input
                    type="text"
                    value={props.searchLessons}
                    maxLength="100"
                    onChange={(e) => props.setSearchLessons(e.target.value)}
                    placeholder="Search Lessons"
                    className="bg-gray-200 rounded-lg p-3 m-5"
                />
            )
        } else {
            return (
                <h2 className="text-2xl p-5">{props.subtitle}</h2>
            )
        }
    }

    return (
        <header className="bg-white w-lg flex flex-col sticky top-0 border-b border-gray-200">
            <h1 className="text-4xl font-bold mt-10 px-5">{props.title}</h1>
            {Search(props.search)}
        </header>
    )
}

export default Header