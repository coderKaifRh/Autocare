import { prisma } from "./prisma";
import { calculateJobTotals, formatCurrency } from "./calculations";

export type NotificationChannel = "SMS" | "WHATSAPP";
export type NotificationTemplate =
  | "CAR_READY"
  | "ESTIMATE_APPROVAL"
  | "SERVICE_REMINDER"
  | "CHECK_IN";

interface SendNotificationParams {
  customerId: string;
  jobCardId?: string;
  vehicleLabel?: string;
  channel: NotificationChannel;
  templateType: NotificationTemplate;
  customMessage?: string;
}

export async function buildTemplateMessage(params: {
  customerName: string;
  shopName: string;
  currencySymbol: string;
  templateType: NotificationTemplate;
  jobNumber?: string;
  vehicleLabel?: string;
  grandTotal?: number;
  mechanicName?: string;
  nextServiceDate?: string;
}) {
  const {
    customerName,
    shopName,
    currencySymbol,
    templateType,
    jobNumber,
    vehicleLabel,
    grandTotal,
    mechanicName,
    nextServiceDate,
  } = params;

  const firstName = customerName.split(" ")[0];
  const car = vehicleLabel || "your vehicle";

  switch (templateType) {
    case "CAR_READY":
      return `Hi ${firstName}! Good news from ${shopName}: Your ${car} is READY for pickup!${
        jobNumber ? ` Job #${jobNumber}` : ""
      }${
        grandTotal !== undefined
          ? ` total: ${formatCurrency(grandTotal, currencySymbol)}.`
          : "."
      } See you soon!`;

    case "ESTIMATE_APPROVAL":
      return `Hi ${firstName}, your repair estimate for ${car}${
        jobNumber ? ` (Job #${jobNumber})` : ""
      } is ${
        grandTotal !== undefined
          ? formatCurrency(grandTotal, currencySymbol)
          : "ready"
      } (incl. tax). Reply YES to approve work.`;

    case "CHECK_IN":
      return `${shopName}: Your ${car} is checked in${
        jobNumber ? ` (${jobNumber})` : ""
      }.${mechanicName ? ` Technician ${mechanicName} is assigned.` : ""}`;

    case "SERVICE_REMINDER":
      return `Hi ${firstName}, friendly reminder from ${shopName}: Your ${car} is due for scheduled maintenance${
        nextServiceDate ? ` (${nextServiceDate})` : ""
      }. Reply or call us to book your bay!`;
  }
}

async function dispatchLiveTwilio(
  channel: NotificationChannel,
  toPhone: string,
  body: string
): Promise<{ ok: boolean; sid?: string; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from =
    channel === "WHATSAPP"
      ? process.env.TWILIO_WHATSAPP_FROM
      : process.env.TWILIO_SMS_FROM;

  if (!accountSid || !authToken || !from) {
    return { ok: false, error: "Twilio credentials not configured in .env" };
  }

  const to = channel === "WHATSAPP" && !toPhone.startsWith("whatsapp:") ? `whatsapp:${toPhone}` : toPhone;
  const fromFormatted =
    channel === "WHATSAPP" && !from.startsWith("whatsapp:") ? `whatsapp:${from}` : from;

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const form = new URLSearchParams({ To: to, From: fromFormatted, Body: body });

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${accountSid}:${authToken}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  const data = await res.json();
  if (!res.ok) {
    return { ok: false, error: data.message || `Twilio error ${res.status}` };
  }
  return { ok: true, sid: data.sid };
}

async function dispatchLiveMetaWhatsApp(
  toPhone: string,
  body: string
): Promise<{ ok: boolean; sid?: string; error?: string }> {
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    return { ok: false, error: "Meta WhatsApp Cloud API not configured in .env" };
  }

  const cleanPhone = toPhone.replace(/[^\d]/g, "");
  const res = await fetch(
    `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "text",
        text: { body },
      }),
    }
  );

  const data = await res.json();
  if (!res.ok) {
    return { ok: false, error: data.error?.message || `Meta API error ${res.status}` };
  }
  return { ok: true, sid: data.messages?.[0]?.id };
}

export async function sendCustomerNotification(params: SendNotificationParams) {
  const settings = await prisma.workshopSettings.findUnique({
    where: { id: "default" },
  });
  const customer = await prisma.customer.findUnique({
    where: { id: params.customerId },
  });

  if (!customer) {
    throw new Error("Customer not found");
  }

  let jobNumber: string | undefined;
  let vehicleLabel = params.vehicleLabel;
  let grandTotal: number | undefined;
  let mechanicName: string | undefined;

  if (params.jobCardId) {
    const job = await prisma.jobCard.findUnique({
      where: { id: params.jobCardId },
      include: {
        vehicle: true,
        mechanic: true,
        lineItems: true,
      },
    });
    if (job) {
      jobNumber = job.jobNumber;
      vehicleLabel = `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model} (${job.vehicle.plateNumber})`;
      mechanicName = job.mechanic?.name;
      const totals = calculateJobTotals(job.lineItems, job.taxRate, job.discountAmount);
      grandTotal = totals.grandTotal;
    }
  }

  const messageBody =
    params.customMessage?.trim() ||
    (await buildTemplateMessage({
      customerName: customer.name,
      shopName: settings?.shopName || "AutoCare Pro Service Center",
      currencySymbol: settings?.currencySymbol || "$",
      templateType: params.templateType,
      jobNumber,
      vehicleLabel,
      grandTotal,
      mechanicName,
    }));

  const mode = (process.env.NOTIFICATION_MODE || "demo").toLowerCase();
  let status: "SENT" | "FAILED" = "SENT";
  let providerMessageId: string | undefined = `wa_${params.channel.toLowerCase()}_${Date.now()}`;
  let errorMessage: string | undefined;

  if (mode === "live") {
    let result: { ok: boolean; sid?: string; error?: string };
    if (params.channel === "WHATSAPP" && process.env.WHATSAPP_CLOUD_TOKEN) {
      result = await dispatchLiveMetaWhatsApp(customer.phone, messageBody);
    } else {
      result = await dispatchLiveTwilio(params.channel, customer.phone, messageBody);
    }

    if (result.ok) {
      status = "SENT";
      providerMessageId = result.sid;
    } else {
      status = "FAILED";
      providerMessageId = undefined;
      errorMessage = result.error;
    }
  }

  const log = await prisma.notificationLog.create({
    data: {
      jobCardId: params.jobCardId || null,
      customerId: customer.id,
      channel: params.channel,
      recipientPhone: customer.phone,
      templateType: params.templateType,
      messageBody,
      status,
      providerMessageId,
      errorMessage,
    },
    include: {
      customer: { select: { id: true, name: true } },
      jobCard: { select: { id: true, jobNumber: true } },
    },
  });

  if (params.jobCardId && params.templateType === "CAR_READY" && status !== "FAILED") {
    await prisma.jobCard.update({
      where: { id: params.jobCardId },
      data: { readyNotifiedAt: new Date() },
    });
  }

  return log;
}
