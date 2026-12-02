// Demo data so the HUD works before Microsoft 365 is connected. All names are made up.
export const DEMO_CAL = [
  { time: '07:00', end: '07:45', title: 'Site walk: Faerie Glen residence (DEMO)', where: 'Faerie Glen', who: '' },
  { time: '09:30', end: '10:30', title: 'Client meeting: kitchen and patio quote (DEMO)', where: 'Waterkloof', who: 'J. Botha' },
  { time: '12:00', end: '12:30', title: 'Supplier call: tiles and adhesive (DEMO)', where: 'Phone', who: '' },
  { time: '15:00', end: '16:00', title: 'Centurion office fit-out progress meeting (DEMO)', where: 'Centurion', who: 'Site foreman' },
];

const h = (hrs) => new Date(Date.now() - hrs * 3600e3).toISOString();
export const DEMO_MAIL = [
  { id: 'd1', from: 'Faerie Glen foreman (DEMO)', subject: 'Short 2 pallets of face brick, bricklayers standing at 10', received: h(1), preview: 'We will run out of face brick by 10am. Supplier says delivery only tomorrow unless we collect.', important: true, unread: true },
  { id: 'd2', from: 'J. Botha (DEMO)', subject: 'Quote for kitchen + patio?', received: h(14), preview: 'Hi Rory, just following up on the quote you promised last week. We would like to start in January if possible.', important: false, unread: true },
  { id: 'd3', from: 'Tile supplier (DEMO)', subject: 'Order 4471 delayed', received: h(5), preview: 'Unfortunately the 600x600 porcelain for order 4471 will only arrive Thursday.', important: false, unread: true },
  { id: 'd4', from: 'Electrician (DEMO)', subject: 'Cannot make Centurion today', received: h(2), preview: 'Sorry boss, my bakkie broke down. Can do tomorrow first thing.', important: false, unread: true },
  { id: 'd5', from: 'Bank (DEMO)', subject: 'Your monthly statement is ready', received: h(20), preview: 'Your statement for November is available in online banking.', important: false, unread: false },
  { id: 'd6', from: 'Newsletter (DEMO)', subject: 'Building industry news this week', received: h(22), preview: 'Cement prices, new regulations and more.', important: false, unread: false },
];

export const DEMO_SITES = [
  { name: 'Faerie Glen residence (DEMO)', foreman: 'Foreman A', phone: '' },
  { name: 'Centurion office fit-out (DEMO)', foreman: 'Foreman B', phone: '' },
  { name: 'Waterkloof extension (DEMO)', foreman: 'Foreman C', phone: '' },
];
