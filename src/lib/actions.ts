"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { RO_STATUSES } from "@/lib/totals";

// ---------- helpers ----------

function str(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

function numOrNull(form: FormData, key: string): number | null {
  const raw = str(form, key);
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

async function getSettings() {
  return prisma.shopSettings.upsert({
    where: { id: 1 },
    create: { id: 1 },
    update: {},
  });
}

// ---------- customers ----------

export async function createCustomer(formData: FormData) {
  const customer = await prisma.customer.create({
    data: {
      firstName: str(formData, "firstName"),
      lastName: str(formData, "lastName"),
      phone: str(formData, "phone") || null,
      email: str(formData, "email") || null,
      notes: str(formData, "notes") || null,
    },
  });
  revalidatePath("/customers");
  redirect(`/customers/${customer.id}`);
}

export async function updateCustomer(id: string, formData: FormData) {
  await prisma.customer.update({
    where: { id },
    data: {
      firstName: str(formData, "firstName"),
      lastName: str(formData, "lastName"),
      phone: str(formData, "phone") || null,
      email: str(formData, "email") || null,
      notes: str(formData, "notes") || null,
    },
  });
  revalidatePath(`/customers/${id}`);
  revalidatePath("/customers");
}

export async function deleteCustomer(id: string) {
  const roCount = await prisma.repairOrder.count({ where: { customerId: id } });
  if (roCount > 0) {
    throw new Error("Cannot delete a customer with repair orders.");
  }
  await prisma.customer.delete({ where: { id } });
  revalidatePath("/customers");
  redirect("/customers");
}

// ---------- vehicles ----------

export async function createVehicle(customerId: string, formData: FormData) {
  await prisma.vehicle.create({
    data: {
      customerId,
      year: numOrNull(formData, "year"),
      make: str(formData, "make"),
      model: str(formData, "model"),
      vin: str(formData, "vin") || null,
      plate: str(formData, "plate") || null,
      color: str(formData, "color") || null,
      mileage: numOrNull(formData, "mileage"),
    },
  });
  revalidatePath(`/customers/${customerId}`);
}

export async function updateVehicle(id: string, formData: FormData) {
  const vehicle = await prisma.vehicle.update({
    where: { id },
    data: {
      year: numOrNull(formData, "year"),
      make: str(formData, "make"),
      model: str(formData, "model"),
      vin: str(formData, "vin") || null,
      plate: str(formData, "plate") || null,
      color: str(formData, "color") || null,
      mileage: numOrNull(formData, "mileage"),
    },
  });
  revalidatePath(`/customers/${vehicle.customerId}`);
}

export async function deleteVehicle(id: string) {
  const roCount = await prisma.repairOrder.count({ where: { vehicleId: id } });
  if (roCount > 0) {
    throw new Error("Cannot delete a vehicle with repair orders.");
  }
  const vehicle = await prisma.vehicle.delete({ where: { id } });
  revalidatePath(`/customers/${vehicle.customerId}`);
}

// ---------- repair orders ----------

export async function createRepairOrder(formData: FormData) {
  // Either explicit customerId/vehicleId fields, or a combined
  // "customerId|vehicleId" vehicleKey from the quick-create dropdown.
  let customerId = str(formData, "customerId");
  let vehicleId = str(formData, "vehicleId");
  const vehicleKey = str(formData, "vehicleKey");
  if (!customerId && vehicleKey.includes("|")) {
    [customerId, vehicleId] = vehicleKey.split("|");
  }
  const vehicle = await prisma.vehicle.findFirstOrThrow({
    where: { id: vehicleId, customerId },
  });
  await getSettings();

  const ro = await prisma.$transaction(async (tx) => {
    const s = await tx.shopSettings.update({
      where: { id: 1 },
      data: { nextRoNumber: { increment: 1 } },
    });
    return tx.repairOrder.create({
      data: {
        number: s.nextRoNumber - 1,
        customerId,
        vehicleId,
        concern: str(formData, "concern") || null,
        mileageIn: numOrNull(formData, "mileageIn") ?? vehicle.mileage,
        taxRate: s.taxRate,
        suppliesFee: s.suppliesFee,
      },
    });
  });

  revalidatePath("/repair-orders");
  revalidatePath("/");
  redirect(`/repair-orders/${ro.id}`);
}

export async function updateRepairOrderStatus(id: string, status: string) {
  if (!RO_STATUSES.some((validStatus) => validStatus === status)) {
    throw new Error("Invalid repair order status.");
  }
  await prisma.repairOrder.update({ where: { id }, data: { status } });
  revalidatePath(`/repair-orders/${id}`);
  revalidatePath("/repair-orders");
  revalidatePath("/");
}

export async function updateDispatch(id: string, formData: FormData) {
  const technician = str(formData, "technician");
  const promisedDate = str(formData, "promisedDate");
  if (technician.length > 80) throw new Error("Technician name is too long.");
  if (promisedDate) {
    const date = new Date(promisedDate + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(promisedDate) ||
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== promisedDate) {
      throw new Error("Invalid promised date.");
    }
  }

  await prisma.repairOrder.update({
    where: { id },
    data: { technician: technician || null, promisedDate: promisedDate || null },
  });
  revalidatePath(`/repair-orders/${id}`);
  revalidatePath("/repair-orders");
  revalidatePath("/");
}

export async function updateRepairOrderDetails(id: string, formData: FormData) {
  await prisma.repairOrder.update({
    where: { id },
    data: {
      concern: str(formData, "concern") || null,
      notes: str(formData, "notes") || null,
      mileageIn: numOrNull(formData, "mileageIn"),
      taxRate: numOrNull(formData, "taxRate") ?? 0,
      suppliesFee: numOrNull(formData, "suppliesFee") ?? 0,
    },
  });
  revalidatePath(`/repair-orders/${id}`);
}

export async function deleteRepairOrder(id: string) {
  await prisma.repairOrder.delete({ where: { id } });
  revalidatePath("/repair-orders");
  revalidatePath("/");
  redirect("/repair-orders");
}

// ---------- line items ----------

export async function addLineItem(repairOrderId: string, formData: FormData) {
  const type = str(formData, "type") === "PART" ? "PART" : "LABOR";
  const settings = await getSettings();
  const count = await prisma.lineItem.count({ where: { repairOrderId } });

  await prisma.lineItem.create({
    data: {
      repairOrderId,
      type,
      description: str(formData, "description"),
      hours: type === "LABOR" ? numOrNull(formData, "hours") ?? 1 : null,
      rate:
        type === "LABOR"
          ? numOrNull(formData, "rate") ?? settings.laborRate
          : null,
      quantity: type === "PART" ? numOrNull(formData, "quantity") ?? 1 : null,
      cost: type === "PART" ? numOrNull(formData, "cost") : null,
      price: type === "PART" ? numOrNull(formData, "price") ?? 0 : null,
      taxable: formData.get("taxable") !== null,
      sortOrder: count,
    },
  });
  revalidatePath(`/repair-orders/${repairOrderId}`);
  revalidatePath("/");
}

export async function updateLineItem(id: string, formData: FormData) {
  const existing = await prisma.lineItem.findUniqueOrThrow({ where: { id } });
  await prisma.lineItem.update({
    where: { id },
    data:
      existing.type === "LABOR"
        ? {
            description: str(formData, "description"),
            hours: numOrNull(formData, "hours") ?? 0,
            rate: numOrNull(formData, "rate") ?? 0,
            taxable: formData.get("taxable") !== null,
          }
        : {
            description: str(formData, "description"),
            quantity: numOrNull(formData, "quantity") ?? 0,
            cost: numOrNull(formData, "cost"),
            price: numOrNull(formData, "price") ?? 0,
            taxable: formData.get("taxable") !== null,
          },
  });
  revalidatePath(`/repair-orders/${existing.repairOrderId}`);
  revalidatePath("/");
}

export async function deleteLineItem(id: string) {
  const item = await prisma.lineItem.delete({ where: { id } });
  revalidatePath(`/repair-orders/${item.repairOrderId}`);
  revalidatePath("/");
}

// ---------- settings ----------

export async function updateSettings(formData: FormData) {
  await getSettings();
  await prisma.shopSettings.update({
    where: { id: 1 },
    data: {
      shopName: str(formData, "shopName") || "Driven Auto Repair",
      address: str(formData, "address"),
      phone: str(formData, "phone"),
      email: str(formData, "email"),
      laborRate: numOrNull(formData, "laborRate") ?? 120,
      taxRate: numOrNull(formData, "taxRate") ?? 0,
      suppliesFee: numOrNull(formData, "suppliesFee") ?? 0,
    },
  });
  revalidatePath("/settings");
}
