export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const escapeCell = (value: string | number | boolean | null | undefined) => {
    const str = value === null || value === undefined ? '' : String(value);
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  // Add UTF-8 BOM so Thai text renders correctly in Google Sheets and Excel
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function pushToAppsScript(
  appsScriptUrl: string,
  type: 'quizAttempt' | 'submission' | 'subscriber' | 'ping',
  data: Record<string, unknown>
): Promise<{ ok: boolean; message: string }> {
  const trimmed = appsScriptUrl.trim();
  if (!trimmed) {
    return { ok: false, message: 'ยังไม่ได้ตั้งค่า Google Apps Script Web App URL' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { ok: false, message: 'URL ของ Apps Script ต้องขึ้นต้นด้วย https://' };
    }
  } catch {
    return { ok: false, message: 'รูปแบบ URL ไม่ถูกต้อง' };
  }

  try {
    // Google Apps Script Web Apps accept text/plain POST without CORS preflight in browsers
    await fetch(trimmed, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ type, data }),
    });
    return {
      ok: true,
      message: 'ส่งข้อมูลไปยัง Google Apps Script เรียบร้อยแล้ว กรุณาตรวจสอบแถวใหม่ใน Google Sheets',
    };
  } catch (err) {
    return {
      ok: false,
      message: `ไม่สามารถเชื่อมต่อ Google Apps Script ได้: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
