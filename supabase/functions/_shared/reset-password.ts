// Utilidades compartidas entre solicitar-reset-password y
// confirmar-reset-password. Los archivos dentro de una carpeta que empieza
// con "_" no se despliegan como función propia -- solo se importan.
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

export function respuesta(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

export function clienteAdminSupabase(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

export function generarCodigo(): string {
  return String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0");
}

// SHA-256 vía Web Crypto (disponible nativo en Deno) -- el código nunca
// queda guardado en texto plano, igual que una contraseña.
export async function hashearCodigo(texto: string): Promise<string> {
  const datos = new TextEncoder().encode(texto);
  const hashBuffer = await crypto.subtle.digest("SHA-256", datos);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// No hay auth.users expuesto por PostgREST -- se busca con la Admin API,
// paginando (esta empresa tiene pocos usuarios, sobra con esto).
export async function buscarUsuarioPorEmail(clienteAdmin: SupabaseClient, email: string) {
  const objetivo = email.trim().toLowerCase();
  for (let pagina = 1; pagina <= 10; pagina++) {
    const { data, error } = await clienteAdmin.auth.admin.listUsers({ page: pagina, perPage: 1000 });
    if (error || !data) return null;
    const encontrado = data.users.find((u) => u.email?.toLowerCase() === objetivo);
    if (encontrado) return encontrado;
    if (data.users.length < 1000) return null;
  }
  return null;
}

const MAX_INTENTOS = 5;

// Comparte la validacion del codigo entre verificar-codigo-reset-password
// (solo confirma, no cambia nada) y confirmar-reset-password (confirma Y
// cambia la contraseña) -- asi las dos quedan con las mismas protecciones
// (vencimiento, limite de intentos) sin duplicar la logica.
export async function validarCodigo(
  clienteAdmin: SupabaseClient,
  email: string,
  codigo: string
): Promise<{ ok: true; filaId: number } | { ok: false; mensaje: string }> {
  const emailNormalizado = email.trim().toLowerCase();

  const { data: filas } = await clienteAdmin
    .from("password_reset_codes")
    .select("id, codigo_hash, expira_en, usado, intentos")
    .eq("email", emailNormalizado)
    .order("creado_en", { ascending: false })
    .limit(1);
  const fila = filas?.[0];

  if (!fila || fila.usado || new Date(fila.expira_en).getTime() < Date.now()) {
    return { ok: false, mensaje: "Código incorrecto o vencido" };
  }
  if (fila.intentos >= MAX_INTENTOS) {
    await clienteAdmin.from("password_reset_codes").update({ usado: true }).eq("id", fila.id);
    return { ok: false, mensaje: "Demasiados intentos. Pide un código nuevo." };
  }

  const codigoHash = await hashearCodigo(String(codigo).trim());
  if (codigoHash !== fila.codigo_hash) {
    await clienteAdmin
      .from("password_reset_codes")
      .update({ intentos: fila.intentos + 1 })
      .eq("id", fila.id);
    return { ok: false, mensaje: "Código incorrecto o vencido" };
  }

  return { ok: true, filaId: fila.id };
}

export async function enviarCorreoCodigo(destinatario: string, codigo: string) {
  const tenantId = Deno.env.get("MS_TENANT_ID")!;
  const clientId = Deno.env.get("MS_CLIENT_ID")!;
  const clientSecret = Deno.env.get("MS_CLIENT_SECRET")!;
  const remitente = Deno.env.get("MS_SENDER_EMAIL")!;

  const tokenResp = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      scope: "https://graph.microsoft.com/.default",
      grant_type: "client_credentials",
    }),
  });
  if (!tokenResp.ok) throw new Error("No se pudo autenticar con Microsoft Graph");
  const tokenData = await tokenResp.json();

  const envioResp = await fetch(`https://graph.microsoft.com/v1.0/users/${remitente}/sendMail`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: {
        subject: "Código para restablecer tu contraseña — InventarioDataCompras",
        body: {
          contentType: "HTML",
          // Tablas + estilos inline a proposito (no flexbox/grid) -- es lo
          // unico que Outlook/OWA renderiza bien en todos los casos.
          content: `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f1;padding:32px 16px;font-family:Segoe UI, Arial, sans-serif;">
  <tr>
    <td align="center">
      <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr>
          <td style="background:#14919b;padding:18px 28px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="vertical-align:middle;">
                  <table role="presentation" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="background:#ffffff;border-radius:8px;width:34px;height:34px;text-align:center;vertical-align:middle;">
                        <span style="color:#14919b;font-size:13px;font-weight:800;">IDC</span>
                      </td>
                      <td style="padding-left:10px;vertical-align:middle;">
                        <span style="color:#ffffff;font-size:15px;font-weight:700;">Inventario Compras</span>
                      </td>
                    </tr>
                  </table>
                </td>
                <td style="text-align:right;vertical-align:middle;">
                  <span style="color:rgba(255,255,255,.85);font-size:10.5px;font-weight:700;letter-spacing:.06em;">SEGURIDAD DE LA CUENTA</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;">
            <p style="margin:0 0 6px;color:#14919b;font-size:11px;font-weight:700;letter-spacing:.06em;">RESTABLECER CONTRASEÑA</p>
            <p style="margin:0 0 8px;color:#1a2e2e;font-size:19px;font-weight:700;">Tu código de verificación</p>
            <p style="margin:0 0 24px;color:#5b6b6b;font-size:14px;line-height:1.5;">
              Usa este código para completar el cambio de contraseña. Si tú no lo pediste, ignora este correo.
            </p>
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
              <tr>
                <td style="background:#e3f4f5;border-radius:10px;padding:16px 28px;">
                  <span style="font-family:'Courier New', monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0d6e76;">${codigo}</span>
                </td>
              </tr>
            </table>
            <p style="margin:0;color:#8a9696;font-size:12.5px;text-align:center;">Este código vence en 15 minutos.</p>
          </td>
        </tr>
        <tr>
          <td style="background:#f6f8f8;padding:16px 32px;">
            <p style="margin:0;color:#8a9696;font-size:11.5px;">Inteegra · Transformación Digital</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`,
        },
        toRecipients: [{ emailAddress: { address: destinatario } }],
      },
      saveToSentItems: false,
    }),
  });
  if (!envioResp.ok) throw new Error("No se pudo enviar el correo");
}
