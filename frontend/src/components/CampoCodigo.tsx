import { useRef, type ChangeEvent, type ClipboardEvent, type KeyboardEvent } from "react";

interface CampoCodigoProps {
  value: string;
  onChange: (valor: string) => void;
  length?: number;
  autoFocus?: boolean;
}

// Una casilla por dígito (como el código de verificación de la CLI de
// Supabase), en vez de un solo input largo. El valor que se expone hacia
// afuera sigue siendo un string -- las casillas vacías se rellenan con " "
// internamente para no perder la posición si escriben fuera de orden.
export function CampoCodigo({ value, onChange, length = 6, autoFocus }: CampoCodigoProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  function valorEn(indice: number): string {
    const c = value[indice];
    return c && c !== " " ? c : "";
  }

  function actualizar(indice: number, caracter: string) {
    const casillas = Array.from({ length }, (_, i) => valorEn(i) || " ");
    casillas[indice] = caracter || " ";
    onChange(casillas.join(""));
  }

  function manejarCambio(indice: number, e: ChangeEvent<HTMLInputElement>) {
    const digito = e.target.value.replace(/\D/g, "").slice(-1);
    actualizar(indice, digito);
    if (digito && indice < length - 1) inputsRef.current[indice + 1]?.focus();
  }

  function manejarTecla(indice: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      if (valorEn(indice)) {
        actualizar(indice, "");
      } else if (indice > 0) {
        actualizar(indice - 1, "");
        inputsRef.current[indice - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && indice > 0) {
      inputsRef.current[indice - 1]?.focus();
    } else if (e.key === "ArrowRight" && indice < length - 1) {
      inputsRef.current[indice + 1]?.focus();
    }
  }

  function manejarPegado(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pegado = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    const casillas = Array.from({ length }, (_, i) => pegado[i] ?? " ");
    onChange(casillas.join(""));
    inputsRef.current[Math.min(pegado.length, length - 1)]?.focus();
  }

  return (
    <div className="campo-codigo">
      {Array.from({ length }).map((_, indice) => (
        <input
          key={indice}
          ref={(el) => {
            inputsRef.current[indice] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          autoFocus={autoFocus && indice === 0}
          value={valorEn(indice)}
          onChange={(e) => manejarCambio(indice, e)}
          onKeyDown={(e) => manejarTecla(indice, e)}
          onPaste={manejarPegado}
        />
      ))}
    </div>
  );
}
