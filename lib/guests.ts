export type Guest = {
  id: string;
  fullName: string;
  egn?: string;
  idNumber?: string;
  birthDate: string;
  sex: string;
  citizenship: string;
  email?: string; // contact email given by the first guest of a booking
  apartment: string;
  createdAt: string;
  registered?: boolean; // entered in the national tourism register
};

export const GUEST_APARTMENTS = ["delux", "downtown"] as const;
export const GUEST_SEXES = ["male", "female"] as const;

// Stored citizenship of Bulgarian guests; they must also have an EGN
export const BULGARIAN = "Българин";
