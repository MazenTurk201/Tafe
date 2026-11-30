export interface CustomerProfile {
  userId: string;
  userName: string;
  fullName: string;
  email: string;
  points: number;
  totalSpent: number;
  vip: boolean;
  birthDate: string;
  address?: string;
}

export interface CustomerCreateDTO {
  user: {
    firstName: string;
    lastName?: string;
    userName: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    address?: string;
  };
  points: number;
  vip: boolean;
  birthDate: string;
}

export interface CustomerUpdateDTO {
  userId: string;
  points?: number;
  totalSpent?: number;
  vip?: boolean;
  birthDate?: string;
  address?: string;
}
