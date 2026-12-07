import { CORS, respuesta, clienteAdminSupabase, validarCodigo } from "../_shared/reset-password.ts";

// Solo confirma si el codigo es valido -- no lo marca como usado ni toca la
// contraseña. Sirve para habilitar los campos de contraseña nueva en el
// frontend sin dejar todo el formulario visible al tiempo. El cambio real
// de contraseña se vuelve a validar en confirmar-reset-password.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const { email, codigo } = await req.json();
    if (!email || !codigo) return respuesta({ error: "Faltan datos" }, 400);

    const clienteAdmin = clienteAdminSupabase();
    const resultado = await validarCodigo(clienteAdmin, email, codigo);
    if (!resultado.ok) return respuesta({ error: resultado.mensaje }, 400);

    return respuesta({ ok: true });
  } catch (err) {
    return respuesta({ error: err instanceof Error ? err.message : "Error desconocido" }, 500);
  }
});
