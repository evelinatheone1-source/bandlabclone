export function AuthScreen({ children }: { children: React.ReactNode }) {
  return (
    <main className="app-theme flex min-h-dvh flex-col items-center justify-center bg-ink px-4 py-10 text-fg">
      <div className="w-full max-w-[420px]">{children}</div>
    </main>
  )
}
