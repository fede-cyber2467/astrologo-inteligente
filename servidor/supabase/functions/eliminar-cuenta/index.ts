// Elimina la cuenta de la persona que lo pide. Sus filas en "cuentas" y "uso" se borran en cascada.
// No toca la suscripción de la tienda: eso se cancela desde App Store o Google Play.
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function responder(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...CORS, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responder({ error: "Método no permitido" }, 405);

  // La clave privilegiada cambia de nombre según la versión del proyecto
  const clave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY") ?? (() => { try { return Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"))[0] as string; } catch { return undefined; } })();
  if (!clave) return responder({ error: "El servidor no encuentra su clave interna." }, 500);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, clave);
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data, error: errSesion } = await admin.auth.getUser(token);
  if (errSesion || !data.user) return responder({ error: "Inicia sesión para eliminar tu cuenta." }, 401);

  let c: { confirmar?: string } = {};
  try { c = await req.json(); } catch { /* sin cuerpo */ }
  if (c.confirmar !== "ELIMINAR") return responder({ error: "Falta la confirmación." }, 400);

  const { error } = await admin.auth.admin.deleteUser(data.user.id);
  if (error) return responder({ error: "No se pudo eliminar la cuenta. Prueba de nuevo en un rato." }, 500);
  return responder({ ok: true });
});
