const Login = () => {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-100 px-4">
      <section className="w-full max-w-sm rounded-lg bg-white p-6 shadow-sm outline outline-black/10">
        <h1 className="mb-6 text-2xl font-semibold text-zinc-900">Second Brain</h1>
        <form className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
            Usuario
            <input
              className="h-10 rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900"
              type="text"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
            Senha
            <input
              className="h-10 rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900"
              type="password"
            />
          </label>
          <button
            className="mt-2 h-10 rounded-md bg-zinc-900 text-sm font-medium text-white"
            type="submit"
          >
            Entrar
          </button>
        </form>
      </section>
    </main>
  )
}

export default Login
