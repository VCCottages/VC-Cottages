export type AdminBooking = {
  id: string;
  confirmationCode: string;
  mode: string;
  roomType: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalAmount: number;
  paymentPlan: string;
  amountPaid: number;
  amountDue: number;
  upiRef: string | null;
  paymentStatus: string;
  status: string;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  specialRequests: string | null;
  reviewEmailSentAt?: string | null;
  createdAt: string;
};

export type BlockedDateRecord = {
  id: string;
  date: string;
  reason: string | null;
};
