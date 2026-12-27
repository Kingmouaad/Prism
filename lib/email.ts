// Account emails through Resend. Without a key, accounts work without verification (local development).
export const emailOn = !!process.env.RESEND_API_KEY;

export async function sendEmail(to: string, subject: string, line: string, button: string, url: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "PRISM <prism@benmaltimouaad.com>",
      to,
      subject,
      text: `${line}\n\n${url}\n\nIf this was not you, ignore this email.`,
      html: `<div style="background:#08080a;color:#f3f0e8;padding:40px 24px;font-family:Arial,sans-serif">
<p style="font:32px Georgia,serif;margin:0 0 4px">Prism</p>
<div style="height:2px;width:160px;background:linear-gradient(90deg,#ff5c49,#ffc23d,#4fd8a4,#5b8cff,#b57bff)"></div>
<p style="font-size:16px;line-height:1.5;margin:28px 0">${line}</p>
<a href="${url.replace(/"/g, "&quot;")}" style="display:inline-block;background:#f3f0e8;color:#08080a;text-decoration:none;padding:14px 28px;border-radius:99px">${button}</a>
<p style="color:#8a8a94;font-size:13px;margin-top:32px">If this was not you, ignore this email.</p></div>`,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}
