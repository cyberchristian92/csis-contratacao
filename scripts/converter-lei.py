import json, sys, urllib.parse
URL = "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm"
src = json.load(open(sys.argv[1]))
out = []
for x in src:
    rot = x["rotulo"].replace("Lei 14.133, ", "Lei 14.133/2021, ", 1)
    d = {"id": "L14133." + x["id"], "rotulo": rot, "texto": x["texto"],
         "url": URL + ("#" + urllib.parse.quote(x["ancora"]) if x.get("ancora") else "")}
    if "R$" in x["texto"]:
        d["observacao"] = "Valor original da lei. Os valores são atualizados todo 1º de janeiro pelo IPCA-E e divulgados no PNCP (art. 182)."
    out.append(d)
json.dump({"fonte": "Lei nº 14.133, de 1º de abril de 2021 (texto compilado do Planalto)", "url": URL,
           "coletadoEm": "2026-12-15", "dispositivos": out}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(out))
