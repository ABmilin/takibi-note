// キャンプ：レベル・景色の解放・連続記録・バッジ・星座・道具の配置
import { useState } from 'react'
import { useStore } from '../../store/store'
import { Confirm, Modal } from '../../components/ui'
import { Icon } from '../../components/Icon'
import { progress, streak } from '../../lib/game'
import { BADGES } from '../../config/badges'
import { UNLOCKS, TOTAL_XP_FOR_ALL } from '../../config/unlocks'
import { XP, XP_PER_DAY_ESTIMATE, REST_TICKETS_PER_WEEK, TYPICAL_DAY } from '../../config/xp'
import { meteorShowerToday, moonAge, moonPhaseName, seasonOf, SEASON_LABEL } from '../../lib/sky'
import { deleteConstellation, deleteWish, resetPlacements, toggleWishDone } from '../../store/actions'
import { FINDS, FISH, friendshipOf, FRIENDSHIP, MARSHMALLOWS, MEALS, RARITY_LABEL, VISITORS } from '../../config/fun'
import { EVENT_LABEL, seasonEvent } from '../../lib/sky'
import { codeLabel, currentWeather } from '../../lib/realWeather'
import { OMIKUJI_RANKS } from '../../config/omikuji'
import { rankColor } from '../fun/Omikuji'
import { updateSettings } from '../../store/actions'
import { Seg } from '../../components/ui'
import { formatMD } from '../../lib/date'

export function CampPanel({ onPlaceItems, onConstellation }: { onPlaceItems: () => void; onConstellation: (id?: string) => void }) {
  const d = useStore((s) => s)
  const p = progress(d)
  const st = streak(d)
  const [table, setTable] = useState(false)
  const [delId, setDelId] = useState<string | null>(null)
  const [reset, setReset] = useState(false)
  const [tab, setTab] = useState<'badge' | 'visitor' | 'meal' | 'marsh' | 'wish' | 'find' | 'fish' | 'omikuji'>('badge')
  const now = new Date()
  const cw = currentWeather(d, now)
  const weather = cw.weather
  const shower = meteorShowerToday(now)
  const usedSlots = d.game.constellations.length
  const ev = seasonEvent(now, d.settings.birthday)

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>キャンプ</h2>
        <span className="small muted">
          Lv.{p.level} {p.title}
        </span>
        <div className="grow" />
        <button className="btn small" onClick={() => setTable(true)}>
          XPの表
        </button>
      </div>
      <div className="panel-body">
        <div className="row small" style={{ marginBottom: 4 }}>
          <span>{p.xp} XP</span>
          <div className="grow" />
          {p.next ? (
            <span className="muted">
              次：{p.next.name}（あと {p.next.xp - p.xp} XP）
            </span>
          ) : (
            <span style={{ color: 'var(--lantern)' }}>すべてそろいました</span>
          )}
        </div>
        <div className="progress">
          <div style={{ width: `${p.toNext * 100}%` }} />
        </div>
        <div className="small faint" style={{ marginTop: 4 }}>
          全部そろうまで：{Math.min(p.xp, TOTAL_XP_FOR_ALL)} / {TOTAL_XP_FOR_ALL} XP（{p.unlocked.length} / {UNLOCKS.length}）
        </div>

        <div className="cols" style={{ marginTop: 12 }}>
          <div className="item" style={{ flexDirection: 'column', alignItems: 'flex-start', borderLeftColor: 'var(--ember)' }}>
            <div className="small muted">連続記録</div>
            <div style={{ fontSize: '1.4em' }}>{st.days}日</div>
            <div className="small faint">
              今週のおやすみ券 のこり {st.ticketsLeftThisWeek}/{REST_TICKETS_PER_WEEK}
            </div>
          </div>
          <div className="item" style={{ flexDirection: 'column', alignItems: 'flex-start', borderLeftColor: 'var(--moon)' }}>
            <div className="small muted">今夜の空</div>
            <div>
              {moonPhaseName(now)}（月齢 {moonAge(now).toFixed(1)}）
            </div>
            <div className="small faint">
              {SEASON_LABEL[seasonOf(now)]}
              {shower ? ` ・ ${shower.name}` : ''}
              {ev ? ` ・ ${EVENT_LABEL[ev]}` : ''}
              {cw.real ? ` ・ ${codeLabel(cw.real.code)} ${Math.round(cw.real.temp)}℃` : weather === 'rain' ? ' ・ 雨' : weather === 'snow' ? ' ・ 雪' : ''}
            </div>
            <div style={{ marginTop: 6 }}>
              <Seg
                value={d.settings.weather}
                onChange={(v) => updateSettings((s) => (s.weather = v))}
                options={[
                  { value: 'auto', label: '天気まかせ' },
                  { value: 'clear', label: '晴れ' },
                  { value: 'rain', label: '雨' },
                  { value: 'snow', label: '雪' },
                  ...(d.settings.region ? [{ value: 'real' as const, label: '本物' }] : []),
                ]}
              />
            </div>
          </div>
        </div>

        <div className="row wrap" style={{ marginTop: 10 }}>
          <button className="btn small" onClick={onPlaceItems} disabled={p.items.length === 0}>
            <Icon name="move" size={15} />
            道具を並べかえる
          </button>
          <button className="btn small" onClick={() => setReset(true)} disabled={Object.keys(d.game.placements).length === 0}>
            配置を元に戻す
          </button>
          <button className="btn small" onClick={() => onConstellation()} disabled={usedSlots >= p.constellationSlots}>
            <Icon name="star" size={15} />
            星座をつくる（{usedSlots}/{p.constellationSlots}）
          </button>
        </div>
        {p.constellationSlots === 0 && <div className="small faint" style={{ marginTop: 4 }}>XPがたまると、星座が作れるようになります。</div>}

        {d.game.constellations.length > 0 && (
          <>
            <div className="section-title">星座</div>
            <div className="list">
              {d.game.constellations.map((c) => (
                <div key={c.id} className="item" style={{ borderLeftColor: 'var(--moon)' }}>
                  <span className="title">{c.name}</span>
                  <span className="small faint">{c.edges.length}本の線</span>
                  <button className="btn icon ghost" onClick={() => onConstellation(c.id)} aria-label="編集">
                    <Icon name="edit" size={16} />
                  </button>
                  <button className="btn icon ghost" onClick={() => setDelId(c.id)} aria-label="削除">
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="section-title">図鑑</div>
        <div className="row wrap" style={{ gap: 4 }}>
          {(
            [
              ['badge', 'バッジ'],
              ['visitor', 'お客さん'],
              ['find', '落とし物'],
              ['meal', 'ごはん'],
              ['fish', '釣り'],
              ['marsh', 'マシュマロ'],
              ['wish', 'お願い'],
              ['omikuji', 'おみくじ'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} className="chip" style={{ padding: '4px 10px', border: tab === k ? '1px solid var(--ember)' : '1px solid transparent', color: tab === k ? 'var(--text)' : undefined }} onClick={() => setTab(k)}>
              {l}
            </button>
          ))}
        </div>
        <div className="small muted" style={{ marginTop: 6 }}>
          {tab === 'badge' && `集めたバッジ ${Object.keys(d.game.badges).length} / ${BADGES.length}（？？？はひみつのバッジ）`}
          {tab === 'visitor' && `会ったお客さん ${Object.keys(d.game.visitors).length} / ${VISITORS.length} ・ かなえたおねがい ${d.game.counters.requests ?? 0}回`}
          {tab === 'omikuji' && `引いたおみくじ ${Object.keys(d.game.omikuji).length}回（朝5時〜10時だけ引ける）`}
          {tab === 'meal' && `食べたキャンプ飯 ${Object.keys(d.game.meals).length} / ${MEALS.length}`}
          {tab === 'marsh' && `焼いたマシュマロ ${Object.values(d.game.marshmallows).reduce((a, b) => a + b, 0)}本`}
          {tab === 'wish' && `お願いごと ${d.game.wishes.length}件 ・ 叶った ${d.game.wishes.filter((w) => w.doneAt).length}件`}
          {tab === 'find' && `拾った落とし物 ${Object.keys(d.game.finds).length} / ${FINDS.length}`}
          {tab === 'fish' && `釣ったもの ${Object.keys(d.game.fish).filter((k) => k !== 'nothing').length} / ${FISH.length - 1}（時間・天気・季節で釣れるものが変わる）`}
        </div>
        <div style={{ marginTop: 6 }}>
          {tab === 'badge' && (
            <div className="badges">
              {BADGES.map((b) => {
                const got = !!d.game.badges[b.id]
                const hide = b.secret && !got
                return (
                  <div key={b.id} className={`badge ${got ? 'got' : ''} ${b.secret ? 'secret' : ''}`}>
                    <b>{hide ? '？？？' : b.name}</b>
                    <div className="faint">{hide ? 'ひみつのバッジ' : b.desc}</div>
                  </div>
                )
              })}
            </div>
          )}
          {tab === 'visitor' && (
            <div className="badges">
              {VISITORS.map((v) => {
                const r = d.game.visitors[v.key]
                const fr = r ? friendshipOf(r.count) : null
                const next = r ? FRIENDSHIP.find((f) => f.visits > r.count) : null
                return (
                  <div key={v.key} className={`badge ${r ? 'got' : ''}`}>
                    <b>{r ? v.name : '？？？'}</b>
                    {fr && <span className="chip" style={{ marginLeft: 4, color: 'var(--lantern)' }}>{fr.name}</span>}
                    <div className="faint">{r ? `${v.desc}（${r.count}回）` : 'まだ会っていない'}</div>
                    {r && next && <div className="faint">あと{next.visits - r.count}回で「{next.name}」{next.level === 3 ? '（おみやげを持ってくるようになる）' : ''}</div>}
                  </div>
                )
              })}
            </div>
          )}
          {tab === 'meal' && (
            <>
              <div className="small faint" style={{ marginBottom: 6 }}>
                その日のToDoを全部終えると、キャンプ飯が1つ出ます。★が多いほどめずらしい。季節のものは、その季節だけ。
              </div>
              {[...new Set(MEALS.map((x) => x.group))].map((g) => (
                <div key={g} style={{ marginBottom: 8 }}>
                  <div className="small muted" style={{ marginBottom: 3 }}>
                    {g}
                  </div>
                  <div className="zukan">
                    {MEALS.filter((x) => x.group === g).map((x) => {
                      const r = d.game.meals[x.name]
                      return (
                        <div key={x.name} className={r ? 'got' : ''}>
                          {r ? x.name : '？？？'} <span style={{ color: 'var(--lantern)' }}>{RARITY_LABEL[x.rarity]}</span>
                          {r && r.count > 1 && <span className="faint"> ×{r.count}</span>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </>
          )}
          {tab === 'marsh' && (
            <>
              <div className="small faint" style={{ marginBottom: 6 }}>
                休憩のたびに、焚き火でマシュマロを焼いています。焼け具合は運しだい。
              </div>
              <div className="badges">
                {MARSHMALLOWS.map((x) => {
                  const n = d.game.marshmallows[x.key] ?? 0
                  return (
                    <div key={x.key} className={`badge ${n ? 'got' : ''}`}>
                      <span className="dot" style={{ background: x.color, marginRight: 5 }} />
                      <b>{n || x.key !== 'legend' ? x.name : '？？？'}</b>
                      <div className="faint">{n}回</div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
          {tab === 'find' && (
            <>
              <div className="small faint" style={{ marginBottom: 6 }}>
                お客さんが帰るとき、ときどき落とし物を置いていきます。光っているところをタップすると拾えます（その日のうちに）。
              </div>
              <div className="badges">
                {FINDS.map((f) => {
                  const r = d.game.finds[f.key]
                  const from = VISITORS.find((v) => v.key === f.from)?.name
                  return (
                    <div key={f.key} className={`badge ${r ? 'got' : ''}`}>
                      <span className="dot" style={{ background: r ? f.color : 'var(--line-strong)', marginRight: 5 }} />
                      <b>{r ? f.name : '？？？'}</b>
                      <div className="faint">{r ? `${from}${f.gift ? 'からのおみやげ' : 'の落とし物'}（${r.count}こ）` : f.gift ? `${from}と仲良しになると…` : `${from}が持っているかも`}</div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
          {tab === 'fish' && (
            <>
              <div className="small faint" style={{ marginBottom: 6 }}>
                休憩中に川をタップすると、釣りができます（川は右側にあるので、左のメニューの「景色」で全体を見るとやりやすいです）。何がかかるかはお楽しみ。
              </div>
              <div className="badges">
                {FISH.filter((f) => f.key !== 'nothing').map((f) => {
                  const r = d.game.fish[f.key]
                  return (
                    <div key={f.key} className={`badge ${r ? 'got' : ''}`}>
                      <b>{r ? f.name : '？？？'}</b> <span style={{ color: 'var(--lantern)' }}>{RARITY_LABEL[f.rarity]}</span>
                      <div className="faint">
                        {r ? `${r.count}回${r.max ? ` ・ 最大 ${r.max}cm` : ''}` : `ヒント：${f.hint}`}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
          {tab === 'omikuji' && (
            <>
              <div className="badges" style={{ marginBottom: 8 }}>
                {OMIKUJI_RANKS.map((r) => {
                  const n = Object.values(d.game.omikuji).filter((o) => o.rank === r.name).length
                  return (
                    <div key={r.key} className={`badge ${n ? 'got' : ''}`}>
                      <b style={{ color: n ? r.color : undefined }}>{r.name}</b>
                      <div className="faint">{n}回</div>
                    </div>
                  )
                })}
              </div>
              <div className="list">
                {Object.entries(d.game.omikuji)
                  .sort((a, b) => b[0].localeCompare(a[0]))
                  .slice(0, 14)
                  .map(([date, o]) => (
                    <div key={date} className="item" style={{ borderLeftColor: rankColor(o.rank) }}>
                      <span className="small muted" style={{ width: 52, flex: 'none' }}>
                        {formatMD(date)}
                      </span>
                      <b style={{ color: rankColor(o.rank), flex: 'none' }}>{o.rank}</b>
                      <span className="small" style={{ whiteSpace: 'normal' }}>
                        {o.message}
                      </span>
                    </div>
                  ))}
                {Object.keys(d.game.omikuji).length === 0 && <div className="empty">早起きした日に、朝のおみくじを引いてみよう</div>}
              </div>
            </>
          )}
          {tab === 'wish' && (
            <>
              <div className="small faint" style={{ marginBottom: 6 }}>
                流れ星が流れているあいだに、空の流れ星をタップするとお願いごとができます。
              </div>
              <div className="list">
                {[...d.game.wishes].reverse().map((w) => (
                  <div key={w.id} className="item" style={{ borderLeftColor: 'var(--lantern)' }}>
                    <span className="small muted" style={{ width: 70, flex: 'none' }}>
                      {formatMD(w.date)}
                    </span>
                    <span className="title" style={{ whiteSpace: 'normal', textDecoration: w.doneAt ? 'none' : undefined }}>
                      {w.text}
                    </span>
                    <button className="btn small" style={w.doneAt ? { background: 'rgba(231,194,122,0.2)', borderColor: 'var(--lantern)', color: 'var(--lantern)' } : undefined} onClick={() => toggleWishDone(w.id)}>
                      {w.doneAt ? '叶った！' : '叶った？'}
                    </button>
                    <button className="btn icon ghost" onClick={() => deleteWish(w.id)} aria-label="削除">
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                ))}
                {d.game.wishes.length === 0 && <div className="empty">まだお願いごとはありません</div>}
              </div>
            </>
          )}
        </div>

        <div className="section-title">これまでに増えたもの</div>
        <div className="row wrap" style={{ gap: 4 }}>
          {p.unlocked.length === 0 && <span className="small faint">まだありません。ポモドーロやタスクでXPをためよう。</span>}
          {p.unlocked.map((u) => (
            <span key={u.index} className="chip">
              {u.name}
            </span>
          ))}
        </div>
      </div>
      {table && <XpTable onClose={() => setTable(false)} current={p.xp} />}
      {delId && (
        <Confirm
          message="この星座を削除しますか？"
          onCancel={() => setDelId(null)}
          onOk={() => {
            deleteConstellation(delId)
            setDelId(null)
          }}
        />
      )}
      {reset && (
        <Confirm
          message="道具の配置を、最初の位置に戻しますか？"
          okLabel="元に戻す"
          onCancel={() => setReset(false)}
          onOk={() => {
            resetPlacements()
            setReset(false)
          }}
        />
      )}
    </div>
  )
}

/** XPの設定と、各段階に必要なXPの一覧（config/xp.ts と config/unlocks.ts から計算） */
function XpTable({ onClose, current }: { onClose: () => void; current: number }) {
  return (
    <Modal title="XPの表" onClose={onClose} wide>
      <div className="small muted" style={{ marginBottom: 8 }}>
        数字は <code>src/config/xp.ts</code> で変えられます。1日の目安：ポモドーロ{TYPICAL_DAY.pomodoros}回・軽いタスク{TYPICAL_DAY.lightTasks}つ・重いタスク{TYPICAL_DAY.heavyTasks}つ・メモ{TYPICAL_DAY.memos}つ ＝ {XP_PER_DAY_ESTIMATE} XP
      </div>
      <div className="row wrap small" style={{ gap: 4, marginBottom: 10 }}>
        <span className="chip">ポモドーロ（25分） +{XP.pomodoroPer25min}</span>
        <span className="chip">軽いタスク +{XP.taskLight}</span>
        <span className="chip">重いタスク +{XP.taskHeavy}</span>
        <span className="chip">メモ +{XP.memo}（1日{XP.memoDailyLimit}つまで）</span>
        <span className="chip">全部達成 +{XP.allDoneBonus}</span>
        <span className="chip">出かける +{XP.outing}</span>
        <span className="chip">外の場所（図書館など） ×{XP.libraryMultiplier}</span>
        <span className="chip">元気が低い日のタスク ×{XP.tiredMultiplier}</span>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82em' }}>
        <thead>
          <tr className="muted" style={{ textAlign: 'left' }}>
            <th>Lv</th>
            <th>増えるもの</th>
            <th style={{ textAlign: 'right' }}>必要XP</th>
            <th style={{ textAlign: 'right' }}>累計</th>
            <th style={{ textAlign: 'right' }}>目安</th>
          </tr>
        </thead>
        <tbody>
          {UNLOCKS.map((u) => (
            <tr key={u.index} style={{ borderTop: '1px solid var(--line)', color: current >= u.xp ? 'var(--lantern)' : undefined }}>
              <td>{u.index + 2}</td>
              <td>{u.name}</td>
              <td style={{ textAlign: 'right' }}>{u.step}</td>
              <td style={{ textAlign: 'right' }}>{u.xp}</td>
              <td style={{ textAlign: 'right' }}>{Math.round(u.xp / XP_PER_DAY_ESTIMATE)}日目</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  )
}
