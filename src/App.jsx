import Message from "./components/Message"

function App() {
  return (
    <div className="bg-white min-h-screen shadow-md">
      <div className="flex flex-col items-center justify-center min-h-screen">
        <header>
          <h1 className="text-4xl font-bold">CyberQuest</h1>
        </header>
        <main className="flex flex-col items-center justify-center">
          <section>
            <Message />
          </section>
          <section className="flex flex-col items-center justify-center mt-100">
            <button className="bg-indigo-500 text-white px-4 py-2 rounded-3xl min-w-100 mt-3">Get Started</button>
            <button className="bg-indigo-500 text-white px-4 py-2 rounded-3xl min-w-100 mt-3">Login</button>
          </section>
        </main>
      </div>
    </div>
  )
}

export default App