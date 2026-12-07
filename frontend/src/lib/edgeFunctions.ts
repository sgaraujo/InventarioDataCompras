import { FunctionsHttpError } from "@supabase/supabase-js";

// Cuando una Edge Function responde con un status distinto de 2xx,
// supabase-js la trata como error "crudo" (mensaje genérico "Edge Function
// returned a non-2xx status code") y el JSON real que mandó la función
// (ej. { error: "Código incorrecto o vencido" }) queda en error.context --
// hay que leerlo aparte para mostrar el mensaje real al usuario.
export async function mensajeErrorEdgeFunction(error: unknown, fallback: string): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const cuerpo = await error.context.json();
      if (typeof cuerpo?.error === "string") return cuerpo.error;
    } catch {
      // sigue al fallback
    }
  }
  return fallback;
}
