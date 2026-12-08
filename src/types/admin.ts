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
  baseAmount?: number;
  extraGuestFee?: number;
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
  internalNotes?: string | null;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
  reviewEmailSentAt?: string | null;
  createdAt: string;
};

export type BlockedDateRecord = {
  id: string;
  propertyId?: string;
  date: string;
  reason: string | null;
  createdAt?: string;
};

export type AdminInquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  createdAt: string;
};

export type AdminUploadItem = {
  id: string;
  url: string;
  fileKey?: string;
  caption: string | null;
  guestName: string | null;
  size?: number | null;
  status?: string;
  createdAt: string;
};

export type AdminReview = {
  id: string;
  propertyId?: string | null;
  name: string;
  city?: string | null;
  rating: number;
  text: string;
  stayType?: string | null;
  stayDate?: string | null;
  avatarHue?: number;
  status: string;
  postedToGoogle: boolean;
  source: string;
  helpfulCount: number;
  isFeatured?: boolean;
  hostReply?: string | null;
  repliedAt?: string | null;
  createdAt: string;
};

export type AdminPushDevice = {
  id: string;
  userAgent: string | null;
  endpointPreview: string;
  createdAt: string;
  updatedAt: string;
};

export type EmailHealthStatus = {
  configured: boolean;
  smtpHost: string | null;
  smtpUserMasked: string | null;
  fromEmail: string;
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
