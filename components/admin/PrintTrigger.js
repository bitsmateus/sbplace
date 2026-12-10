"use client";

import { useEffect } from "react";

// Barra da folha de impressão do pedido (some no papel). Abre a janela de
// impressão sozinha assim que a foto da bike termina de carregar.
export default function PrintTrigger({ backHref }) {
  useEffect(() => {
    let done = false;
    const print = () => {
      if (done) return;
      done = true;
      window.print();
    };
    const pending = [...document.images].filter((img) => !img.complete);
    if (pending.length === 0) {
      const t = setTimeout(print, 300);
      return () => clearTimeout(t);
    }
    let left = pending.length;
    const onDone = () => {
      left -= 1;
      if (left <= 0) print();
    };
    pending.forEach((img) => {
      img.addEventListener("load", onDone, { once: true });
      img.addEventListener("error", onDone, { once: true });
    });
    // Se a foto demorar demais, imprime mesmo assim.
    const t = setTimeout(print, 4000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-bone px-5 py-3 print:hidden">
      <a href={backHref} className="text-sm text-stone hover:text-ink">
        ← Voltar ao pedido
      </a>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex h-11 items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-paper transition hover:opacity-80"
      >
        Imprimir
      </button>
    </div>
  );
}
