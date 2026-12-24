import { db } from "@/lib/firebaseAdmin";
import type { Apartment } from "@/app/types";
import {
  type CheckinInfo,
  parseAddress,
  parseLocation,
  parseSections,
} from "@/lib/checkin";

const collection = () => db.collection("checkinInfo");

export async function getCheckinInfo(
  apartment: Apartment,
): Promise<CheckinInfo> {
  const data = (await collection().doc(apartment).get()).data();
  return {
    bg: parseSections(data?.bg) ?? [],
    en: parseSections(data?.en) ?? [],
    address: parseAddress(data?.address) ?? { bg: "", en: "" },
    location: parseLocation(data?.location) ?? "",
  };
}

export async function saveCheckinInfo(
  apartment: Apartment,
  info: CheckinInfo,
): Promise<void> {
  await collection()
    .doc(apartment)
    .set({ ...info, updatedAt: new Date().toISOString() });
}
