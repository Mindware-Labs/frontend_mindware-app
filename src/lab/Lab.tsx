import { Check, X } from 'lucide-react'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import css from './Lab.module.css'
import { groups } from './pages'

const pages = groups.flatMap((group) => group.pages)

const subscribe = (notify: () => void) => {
  addEventListener('hashchange', notify)
  return () => removeEventListener('hashchange', notify)
}

export function Lab() {
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1))
  const page = pages.find((item) => item.id === hash) ?? pages[0]!
  const main = useRef<HTMLElement>(null)
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    document.title = `${page.name} | Laboratorio de Mindware`
    main.current?.scrollTo(0, 0)
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [page])

  return (
    <div className={css.shell}>
      <nav ref={nav} className={css.nav} aria-label="Laboratorio">
        <div className={css.brand}>
          <img src="/mindware.png" alt="" width={30} height={30} />
          <div>
            <strong>Mindware App</strong>
            <span>Laboratorio de diseño</span>
          </div>
        </div>
        {groups.map((group) => (
          <div key={group.name} className={css.group}>
            <h2>{group.name}</h2>
            <ul>
              {group.pages.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} aria-current={item === page ? 'page' : undefined}>
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <main ref={main} key={page.id} className={css.main}>
        <header className={css.intro}>
          <h1>{page.name}</h1>
          <p>{page.intro}</p>
        </header>
        <page.Demo />
      </main>

      <aside className={css.rules} aria-label={`Reglas de ${page.name}`}>
        <h2>Cómo se usa</h2>
        <ul>
          {page.rules.map((rule) => (
            <li key={rule}>
              <Check size={15} aria-hidden />
              {rule}
            </li>
          ))}
        </ul>
        <h2>Qué evitar</h2>
        <ul className={css.avoid}>
          {page.avoid.map((rule) => (
            <li key={rule}>
              <X size={15} aria-hidden />
              {rule}
            </li>
          ))}
        </ul>
        {page.code && (
          <>
            <h2>Código</h2>
            <pre tabIndex={0}>
              <code>{page.code}</code>
            </pre>
          </>
        )}
      </aside>
    </div>
  )
}
