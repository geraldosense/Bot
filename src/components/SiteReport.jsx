import { Fragment, useMemo } from 'react';
import { formatNumber, formatPercent } from '../utils/format';
import { siteReport } from '../utils/siteReport';

export default function SiteReport({ users, tableConnections }) {
  const rows = useMemo(() => siteReport(users, tableConnections), [users, tableConnections]);
  return (
    <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/80">
      <div className="px-4 pb-3 pt-4">
        <h2 className="m-0 text-sm font-bold text-white">Estado do site em percentagens</h2>
        <p className="m-0 mt-1 text-xs text-zinc-400">Sobre {users.length} {users.length === 1 ? 'conta' : 'contas'}, sem contar o Proprietário.</p>
      </div>
      <table className="w-full border-collapse text-left text-sm text-zinc-300">
        <thead className="sr-only">
          <tr><th scope="col">Indicador</th><th scope="col">Contas</th><th scope="col">Percentagem</th></tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <Fragment key={row.id}>
              {row.group !== rows[i - 1]?.group && (
                <tr className="border-t border-zinc-800 bg-zinc-800/50">
                  <th scope="colgroup" colSpan={3} className="px-4 py-2 text-xs font-bold uppercase tracking-wide text-purple-300">{row.group}</th>
                </tr>
              )}
              <tr className="border-t border-zinc-800">
                <th scope="row" className="px-4 py-2.5 font-normal">
                  {row.label}
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-zinc-800" aria-hidden="true">
                    <span className="block h-full rounded-full bg-purple-500" style={{ width: `${Math.min(100, (row.share ?? 0) * 100)}%` }} />
                  </span>
                </th>
                <td className="px-2 text-right">{formatNumber(row.value)}</td>
                <td className="px-4 text-right text-base font-black text-white">{row.share === null ? '–' : formatPercent(row.share)}</td>
              </tr>
            </Fragment>
          ))}
        </tbody>
      </table>
    </section>
  );
}
