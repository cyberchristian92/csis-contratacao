import { DISPOSITIVOS, FONTE_LEI } from "@/lib/corpus";

export const metadata = { title: "Base legal" };

export default function BaseLegal() {
  return (
    <div className="max-w-4xl">
      <h1 className="text-[21px] font-bold">Base legal usada pela IA</h1>
      <p className="mt-2 text-sm text-mudo">
        {DISPOSITIVOS.length} dispositivos da{" "}
        <a className="text-rio-escuro underline" href={FONTE_LEI.url} target="_blank" rel="noreferrer">{FONTE_LEI.nome}</a>, coletados em {FONTE_LEI.coletadoEm}.
        A IA só pode citar o que está nesta lista.
      </p>
      <ul className="mt-6 space-y-3">
        {DISPOSITIVOS.map((d) => (
          <li key={d.id} id={d.id} className="rounded-xl border border-linha bg-white p-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium text-sm">{d.rotulo}</span>
              <a href={d.url} target="_blank" rel="noreferrer" className="text-xs text-rio-escuro underline">Planalto</a>
            </div>
            <p className="mt-1 text-sm text-tinta-2">{d.texto}</p>
            {d.observacao && <p className="mt-1 text-xs text-alerta-borda">{d.observacao}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
