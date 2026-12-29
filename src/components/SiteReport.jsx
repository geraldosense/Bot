import { Fragment, useMemo } from 'react';
import { formatNumber, formatPercent } from '../utils/format';
import { siteReport } from '../utils/siteReport';

export default function SiteReport({ users, tableConnections }) {
  const rows = useMemo(() => siteReport(users, tableConnections), [users, tableConnections]);
  return (
    <section>
      <h2 className="section-title">Estado do site</h2>
      <p className="mb-3 mt-1 text-sm text-zinc-400">
        {users.length} {users.length === 1 ? 'conta registada' : 'contas registadas'}, sem contar o Proprietário. As percentagens são sobre esse total.
      </p>
      <div className="sheet overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-card-line text-ink-soft">
              <th scope="col" className="px-4 py-3 font-semibold sm:px-6">Indicador</th>
              <th scope="col" className="px-2 py-3 text-right font-semibold">Contas</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold sm:px-6">Percentagem</th>
              <th scope="col" className="hidden w-[34%] py-3 pr-6 sm:table-cell"><span className="sr-only">Barra</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <Fragment key={row.id}>
                {row.group !== rows[i - 1]?.group && (
                  <tr className="border-b border-card-line bg-card-soft">
                    <th scope="colgroup" colSpan={4} className="px-4 py-2 font-bold sm:px-6">{row.group}</th>
                  </tr>
                )}
                <tr className="border-b border-card-line last:border-b-0">
                  <th scope="row" className="px-4 py-2.5 font-normal sm:px-6">{row.label}</th>
                  <td className="px-2 text-right">{formatNumber(row.value)}</td>
                  <td className="px-4 text-right text-base font-bold sm:px-6">{row.share === null ? '–' : formatPercent(row.share)}</td>
                  <td className="hidden pr-6 sm:table-cell">
                    <div className="h-2.5 bg-card-soft" aria-hidden="true">
                      <div className="h-full rounded-r bg-player" style={{ width: `${Math.min(100, (row.share ?? 0) * 100)}%` }} />
                    </div>
                  </td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
