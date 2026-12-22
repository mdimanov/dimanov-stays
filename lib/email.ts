import nodemailer, { type Transporter } from "nodemailer";
import type { Lang } from "@/app/types";
import type { CheckinSection } from "@/lib/checkin";
import { propertyInfo } from "@/lib/propertyInfo";

let transporter: Transporter | null = null;

export const isEmailConfigured = () =>
  !!process.env.SMTP_HOST && !!process.env.SMTP_USER && !!process.env.SMTP_PASS;

function getTransporter(): Transporter {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const copy = {
  bg: {
    subject: (apartment: string) => `Информация за настаняване – ${apartment}`,
    heading: "Информация за настаняване",
    intro:
      "Благодарим Ви, че попълнихте данните! Ето всичко необходимо за Вашето настаняване:",
    questions: "Въпроси? Свържете се с нас:",
  },
  en: {
    subject: (apartment: string) => `Check-in information – ${apartment}`,
    heading: "Check-in information",
    intro:
      "Thank you for submitting your details! Here is everything you need for your check-in:",
    questions: "Questions? Contact us:",
  },
} as const;

export async function sendCheckinEmail({
  to,
  lang,
  apartmentName,
  sections,
}: {
  to: string;
  lang: Lang;
  apartmentName: string;
  sections: CheckinSection[];
}) {
  const c = copy[lang];
  const { phone, email } = propertyInfo.contacts;

  const text = [
    `${c.heading} – ${apartmentName}`,
    "",
    c.intro,
    "",
    ...sections.flatMap((s) => [...[s.title, s.text].filter(Boolean), ""]),
    "",
    `${c.questions} ${phone}, ${email}`,
  ].join("\n");

  const sectionsHtml = sections
    .map(
      (s) => `
        <div style="margin:0 0 12px;padding:14px 16px;border:1px solid #e5e7eb;border-radius:12px;background:#f9fafb;">
          ${s.title ? `<div style="font-weight:700;margin-bottom:4px;">${escapeHtml(s.title)}</div>` : ""}
          ${s.text ? `<div style="color:#374151;line-height:1.5;">${escapeHtml(s.text).replace(/\r?\n/g, "<br>")}</div>` : ""}
        </div>`,
    )
    .join("");

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#111827;">
      <h1 style="font-size:22px;margin:0 0 4px;">${escapeHtml(c.heading)}</h1>
      <div style="color:#6b7280;margin:0 0 16px;">${escapeHtml(apartmentName)}</div>
      <p style="line-height:1.5;">${escapeHtml(c.intro)}</p>
      ${sectionsHtml}
      <p style="color:#6b7280;font-size:14px;margin-top:20px;">${escapeHtml(c.questions)} ${escapeHtml(phone)}, ${escapeHtml(email)}</p>
    </div>`;

  await getTransporter().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject: c.subject(apartmentName),
    text,
    html,
  });
}