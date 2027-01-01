import { CalendarDays, CalendarPlus, Hand } from 'lucide-react'
import { Link } from 'react-router'
import { Panel, StatusBadge, Thumb } from '../../ui'
import { addDays, dayOf, showClock, showDay, showTime } from '../dates'
import { postUrl, thumbUrl } from '../posts/post'
import css from './Home.module.css'
import { gapUrl } from './Todo'
import type { HomeData } from './types'

/** Qué sale cada día: siete columnas o, si no caben, una lista. */
export function Week({ data }: { data: HomeData }) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(data.today, index))
  return (
    <Panel icon={CalendarDays} title="Próximos 7 días" action={<Link to="/calendario?vista=semana">Ver en el calendario</Link>}>
      <ol className={css.week}>
        {days.map((day, index) => {
          const posts = data.week.filter((post) => dayOf(post.publishedAt ?? post.scheduledAt!) === day)
          const gaps = data.gaps.filter((item) => item.day === day)
          const stories = data.stories.filter((item) => item.day === day)
          const holiday = data.holidays.find((item) => item.day === day)
          return (
            <li key={day} data-today={index === 0 || undefined}>
              <h4>
                {index === 0 ? 'Hoy' : index === 1 ? 'Mañana' : showDay(day)}
                {index < 2 && <span>{showDay(day)}</span>}
                {holiday && <span>{holiday.label}</span>}
              </h4>
              <ul>
                {posts.map((post) => (
                  <li key={post.id}>
                    <Thumb src={thumbUrl(post.thumb)} video={post.format === 'reel'} pieces={post.pieces} />
                    <div>
                      <span>{showTime(post.publishedAt ?? post.scheduledAt!)}</span>
                      <Link to={postUrl(post.id)}>{post.name}</Link>
                      <StatusBadge status={post.status} />
                    </div>
                  </li>
                ))}
                {gaps.map((item) => (
                  <li key={item.id}>
                    <CalendarPlus size={16} aria-hidden />
                    <div>
                      <span>
                        {item.at ? `${showClock(item.at)}, ` : ''}
                        {item.postId ? 'falta su fecha' : 'por crear'}
                      </span>
                      <Link to={gapUrl(item)}>{item.title}</Link>
                    </div>
                  </li>
                ))}
                {stories.map((item) => (
                  <li key={item.id}>
                    <Hand size={16} aria-hidden />
                    <div>
                      <span>{item.at ? `${showClock(item.at)}, ` : ''}historia, a mano</span>
                      <Link to={`/calendario?vista=semana&dia=${item.day}`}>{item.title}</Link>
                    </div>
                  </li>
                ))}
                {!posts.length && !gaps.length && !stories.length && <li className={css.nothing}>Nada previsto</li>}
              </ul>
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}
