function Header(props) {
    return (
        <header className="bg-white w-lg sticky top-0 border-b border-gray-200">
            <h1 className="text-4xl font-bold mt-10 px-5">{props.title}</h1>
            <h2 className="text-2xl p-5">{props.subtitle}</h2>
        </header>
    )
}

export default Header