import { NextResponse } from 'next/server';
export const json = (data, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
// Reads a JSON body with a size cap. Returns null if it is missing, too big, or not JSON.
export async function readJson(req, max = 20000) {
  try { const t = await req.text(); if (t.length > max) return null; return JSON.parse(t); } catch { return null; }
}
