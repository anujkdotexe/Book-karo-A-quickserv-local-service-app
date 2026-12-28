import React from 'react';
import { BellIcon, CalendarIcon, CheckIcon, CircleAlertIcon, CircleXIcon, DollarSignIcon, InfoIcon } from 'lucide-react';

export const getNotificationIcon = (type, size) => {
  switch (type) {
    case 'BOOKING_CREATED':
    case 'BOOKING_CONFIRMED':
    case 'BOOKING_COMPLETED':
      return (
        <CalendarIcon size={20} />
      );
    case 'BOOKING_CANCELLED':
      return (
        <CircleXIcon size={20} />
      );
    case 'ANNOUNCEMENT':
      return (
        <BellIcon size={20} />
      );
    case 'PAYMENT_SUCCESS':
      return (
        <CheckIcon size={20} />
      );
    case 'PAYMENT_FAILED':
      return (
        <CircleAlertIcon size={20} />
      );
    case 'REFUND_INITIATED':
    case 'REFUND_COMPLETED':
      return (
        <DollarSignIcon size={20} />
      );
    case 'VENDOR_APPROVED':
    case 'SERVICE_APPROVED':
      return (
        <CheckIcon size={20} />
      );
    case 'VENDOR_REJECTED':
    case 'SERVICE_REJECTED':
      return (
        <CircleXIcon size={20} />
      );
    case 'SYSTEM':
    default:
      return (
        <InfoIcon size={20} />
      );
  }
};

export const formatTimeAgo = (dateString) => {
  const date = new Date(dateString);
  const minutes = Math.floor((new Date() - date) / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
};
