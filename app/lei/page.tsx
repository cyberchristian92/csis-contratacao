import { DISPOSITIVOS, FONTE_LEI } from "@/lib/corpus";

export const metadata = { title: "Base legal" };

export default function BaseLegal() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Base legal usada pela IA</h1>
      <p className="mt-2 text-sm text-slate-600">
        {DISPOSITIVOS.length} dispositivos da{" "}
        <a className="text-rio underline" href={FONTE_LEI.url} target="_blank" rel="noreferrer">{FONTE_LEI.nome}</a>, coletados em {FONTE_LEI.coletadoEm}.
        A IA só pode citar o que está nesta lista.
      </p>
      <ul className="mt-6 space-y-3">
        {DISPOSITIVOS.map((d) => (
          <li key={d.id} id={d.id} className="rounded-md border border-slate-200 bg-white p-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium text-sm">{d.rotulo}</span>
              <a href={d.url} target="_blank" rel="noreferrer" className="text-xs text-rio underline">Planalto</a>
            </div>
            <p className="mt-1 text-sm text-slate-700">{d.texto}</p>
            {d.observacao && <p className="mt-1 text-xs text-amber-700">{d.observacao}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
