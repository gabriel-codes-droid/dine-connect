const SITE = process.env.SITE_URL || 'https://dineconnect-36bc7.web.app';

const escape = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const oneLine = (value, max = 80) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const money = (value) => `$${(Number(value) || 0).toFixed(2)}`;

/** `rows` are [label, value] pairs. Everything is escaped here, so callers pass plain text. */
function email({ subject, title, text, rows = [], button, path }) {
  const link = SITE + path;
  const shown = rows.filter(([, value]) => value !== undefined && value !== null && value !== '');
  return {
    subject: oneLine(subject, 140),
    text: [title, '', text, '', ...shown.map(([label, value]) => `${label}: ${value}`), '', `${button}: ${link}`, '', 'DineConnect'].join('\n'),
    html: `<!doctype html><html><body style="margin:0;background:#f6f2ee;padding:24px 12px;font-family:'Hanken Grotesk',Segoe UI,Arial,sans-serif;color:#1f1a1d">
<table role="presentation" align="center" width="100%" style="max-width:520px;background:#fff;border-radius:14px;border-collapse:separate">
<tr><td style="background:#8A2F61;color:#fff;padding:18px 28px;border-radius:14px 14px 0 0;font-weight:700;font-size:18px">DineConnect</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 10px;font-size:22px;line-height:1.3">${escape(title)}</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.6">${escape(text)}</p>
<table role="presentation" width="100%" style="font-size:14px;border-collapse:collapse;margin-bottom:24px">${shown
      .map(
        ([label, value]) =>
          `<tr><td style="padding:9px 12px 9px 0;border-top:1px solid #eee4e9;color:#74656d;vertical-align:top">${escape(label)}</td><td style="padding:9px 0;border-top:1px solid #eee4e9;text-align:right;font-weight:600">${escape(value)}</td></tr>`,
      )
      .join('')}</table>
<a href="${escape(link)}" style="display:inline-block;background:#8A2F61;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:9px">${escape(button)}</a>
</td></tr></table></body></html>`,
  };
}

export const passwordChanged = () =>
  email({
    subject: 'Your DineConnect password was changed',
    title: 'Your password was changed',
    text: 'If this was you, there is nothing to do. If it was not, reset your password now to lock the other person out.',
    button: 'Reset my password',
    path: '/forgot-password',
  });

const orderRows = (order) => [
  ...(Array.isArray(order.items) ? order.items : [])
    .slice(0, 50)
    .map((item) => [oneLine(item?.name), `${Number(item?.quantity) || 0} × ${money(item?.price)}`]),
  ['Total', money(order.total)],
  ['Deliver to', oneLine(order.deliveryAddress, 200)],
  ['Note', oneLine(order.specialInstructions, 300)],
];

const orderSteps = {
  placed: ['We have your order', 'has been sent your order. We will email you when they confirm it.'],
  confirmed: ['Your order is confirmed', 'has confirmed your order.'],
  out_for_delivery: ['Your order is on its way', 'has sent your order out for delivery.'],
  delivered: ['Your order was delivered', 'has marked your order as delivered. Enjoy your meal.'],
  cancelled: ['Your order was cancelled', 'will not be preparing this order.'],
};

export function orderForCustomer(order, place) {
  const step = Object.hasOwn(orderSteps, order.status) && orderSteps[order.status];
  if (!step) return null;
  return email({
    subject: `${step[0]} – ${place}`,
    title: step[0],
    text: `${place} ${step[1]}`,
    rows: orderRows(order),
    button: 'See my orders',
    path: '/orders',
  });
}

export const orderForOwner = (order, place, customer, cancelled) =>
  email({
    subject: `${cancelled ? 'Order cancelled' : 'New order'} – ${place}`,
    title: cancelled ? 'An order was cancelled' : 'You have a new order',
    text: cancelled ? `The order from ${customer} is cancelled.` : `${customer} just ordered from ${place}.`,
    rows: orderRows(order),
    button: 'Open orders',
    path: '/orders',
  });

const bookingRows = (booking) => [
  ['Date', oneLine(booking.date, 20)],
  ['Time', oneLine(booking.time, 20)],
  ['Guests', Number(booking.partySize) || ''],
];

const bookingSteps = {
  pending: ['We have your booking request', 'has been sent your request. We will email you when they answer.'],
  confirmed: ['Your table is booked', 'has confirmed your table. See you there.'],
  cancelled: ['Your booking was cancelled', 'will not be holding this table.'],
};

export function bookingForCustomer(booking, place) {
  const step = Object.hasOwn(bookingSteps, booking.status) && bookingSteps[booking.status];
  if (!step) return null;
  return email({
    subject: `${step[0]} – ${place}`,
    title: step[0],
    text: `${place} ${step[1]}`,
    rows: bookingRows(booking),
    button: 'See my bookings',
    path: '/reservations',
  });
}

export const bookingForOwner = (booking, place, customer, cancelled) =>
  email({
    subject: `${cancelled ? 'Booking cancelled' : 'New booking request'} – ${place}`,
    title: cancelled ? 'A booking was cancelled' : 'You have a new booking request',
    text: cancelled ? `The booking from ${customer} is cancelled.` : `${customer} would like a table at ${place}.`,
    rows: bookingRows(booking),
    button: 'Open bookings',
    path: '/reservations',
  });

export { oneLine };
