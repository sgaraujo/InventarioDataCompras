import { CORS, respuesta, clienteAdminSupabase, validarCodigo, buscarUsuarioPorEmail } from "../_shared/reset-password.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const { email, codigo, nueva_password } = await req.json();
    if (!email || !codigo || !nueva_password) return respuesta({ error: "Faltan datos" }, 400);
    if (String(nueva_password).length < 6) {
      return respuesta({ error: "La contraseña debe tener al menos 6 caracteres" }, 400);
    }
    const emailNormalizado = String(email).trim().toLowerCase();

    const clienteAdmin = clienteAdminSupabase();

    const resultado = await validarCodigo(clienteAdmin, emailNormalizado, codigo);
    if (!resultado.ok) return respuesta({ error: resultado.mensaje }, 400);

    const usuario = await buscarUsuarioPorEmail(clienteAdmin, emailNormalizado);
    if (!usuario) return respuesta({ error: "Código incorrecto o vencido" }, 400);

    const { error: errorCambio } = await clienteAdmin.auth.admin.updateUserById(usuario.id, {
      password: nueva_password,
    });
    if (errorCambio) return respuesta({ error: errorCambio.message }, 500);

    // El código ya cumplió su función, no se puede volver a usar.
    await clienteAdmin.from("password_reset_codes").update({ usado: true }).eq("id", resultado.filaId);

    return respuesta({ ok: true });
  } catch (err) {
    return respuesta({ error: err instanceof Error ? err.message : "Error desconocido" }, 500);
  }
});
