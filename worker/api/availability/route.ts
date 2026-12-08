import { db, settings, json, error } from '@worker/lib/server';
import { todayInGeorgia } from '@worker/lib/dates';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const s = await settings();
    const r = await db()
      .prepare('SELECT date FROM nights WHERE date>=? ORDER BY date')
      .bind(todayInGeorgia())
      .all();
    return json({
      settings: s,
      dates: r.results.map((r: any) => r.date),
      today: todayInGeorgia(),
    });
  } catch (e) {
    return error(e);
  }
}
