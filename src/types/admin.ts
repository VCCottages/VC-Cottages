export type AdminBooking = {
  id: string;
  confirmationCode: string;
  propertyId?: string;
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
  source?: string;
  externalBookingId?: string | null;
  channelFeedId?: string | null;
  channelCommission?: number;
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

export type ChannelPlatform =
  | "AIRBNB"
  | "BOOKING_COM"
  | "AGODA"
  | "MAKEMYTRIP"
  | "VRBO"
  | "OTHER";

export type ChannelFeedRecord = {
  id: string;
  name: string;
  propertyId: string;
  platform: string;
  mode: string;
  roomType: string | null;
  icsUrl: string;
  color: string;
  autoBlock: boolean;
  commissionPercent: number;
  lastSyncAt: string | null;
  lastSyncStatus: string;
  lastSyncMessage: string | null;
  syncCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    bookings: number;
  };
};
